import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Counter } from '../src/models/Counter.js';
import { Product } from '../src/models/Product.js';
import { StockLedger } from '../src/models/StockLedger.js';
import { User } from '../src/models/User.js';
import { seedUsers } from '../src/seed/seedUsers.js';
import {
  consumeStock,
  releaseReservation,
  reserveAvailableStock,
} from '../src/services/inventory.service.js';

const LOCAL_MONGOD = 'C:/Program Files/MongoDB/Server/8.0/bin/mongod.exe';

describe('Module 2: Products, MTS/MTO Setup & Stock Ledger', () => {
  let mongod;
  let app;
  let adminToken;
  let salesUserToken;

  beforeAll(async () => {
    const options = fs.existsSync(LOCAL_MONGOD)
      ? { binary: { systemBinary: LOCAL_MONGOD } }
      : {};
    mongod = await MongoMemoryServer.create(options);
    await mongoose.connect(mongod.getUri());
    app = createApp();
  }, 60000);

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      StockLedger.deleteMany({}),
      Counter.deleteMany({}),
    ]);
    await seedUsers();

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      loginId: 'sysadmin',
      password: 'Admin@1234',
    });
    adminToken = adminLogin.body.token;

    const salesLogin = await request(app).post('/api/v1/auth/login').send({
      loginId: 'mahesh01',
      password: 'Sales@1234',
    });
    salesUserToken = salesLogin.body.token;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('auto-generates sequential PROD references and logs OPENING_STOCK in StockLedger', async () => {
    const res1 = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Office Chair',
        salesPrice: 4200,
        costPrice: 2400,
        onHandQty: 100,
        procureOnDemand: false,
      });

    expect(res1.status).toBe(201);
    expect(res1.body.product.reference).toBe('PROD-000001');
    expect(res1.body.product.freeToUseQty).toBe(100);
    expect(res1.body.product.procurementStrategy).toBe('MTS');

    const res2 = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Wooden Table',
        salesPrice: 6500,
        costPrice: 3800,
        onHandQty: 2,
        procureOnDemand: true,
        procurementMethod: 'Manufacturing',
        bomReference: 'BOM-000001',
      });

    expect(res2.status).toBe(201);
    expect(res2.body.product.reference).toBe('PROD-000002');
    expect(res2.body.product.procurementStrategy).toBe('MTO');

    const ledgerRes = await request(app)
      .get(`/api/v1/products/${res1.body.product._id}/ledger`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(ledgerRes.status).toBe(200);
    expect(ledgerRes.body.ledger).toHaveLength(1);
    expect(ledgerRes.body.ledger[0].movementType).toBe('OPENING_STOCK');
    expect(ledgerRes.body.ledger[0].quantityDelta).toBe(100);
  });

  it('enforces Procure on Demand conditional rules (Purchase needs Vendor, Manufacturing needs BoM)', async () => {
    const missingMethod = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dining Table',
        salesPrice: 12000,
        costPrice: 7000,
        onHandQty: 5,
        procureOnDemand: true,
      });
    expect(missingMethod.status).toBe(400);

    const missingVendor = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Wooden Legs',
        salesPrice: 450,
        costPrice: 280,
        onHandQty: 10,
        procureOnDemand: true,
        procurementMethod: 'Purchase',
      });
    expect(missingVendor.status).toBe(400);

    const missingBom = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dining Table',
        salesPrice: 12000,
        costPrice: 7000,
        onHandQty: 5,
        procureOnDemand: true,
        procurementMethod: 'Manufacturing',
      });
    expect(missingBom.status).toBe(400);
  });

  it('maintains Free To Use = On Hand - Reserved across reserve, consume, and release', async () => {
    const created = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dining Table',
        salesPrice: 12500,
        costPrice: 7800,
        onHandQty: 10,
        procureOnDemand: false,
      });
    const productId = created.body.product._id;

    // Reserve 6 units
    const resv = await reserveAvailableStock({
      productId,
      requestedQty: 6,
      referenceType: 'SalesOrder',
      referenceCode: 'SO-000001',
    });
    expect(resv.reservedNow).toBe(6);
    expect(resv.shortage).toBe(0);
    expect(resv.product.freeToUseQty).toBe(4);

    // Try reducing On Hand below Reserved (6) via API -> rejected
    const badPatch = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ onHandQty: 3 });
    expect(badPatch.status).toBe(400);

    // Consume 4 reserved units (delivery)
    const cons = await consumeStock({
      productId,
      consumeQty: 4,
      releaseReservedQty: 4,
      movementType: 'SALES_DELIVER',
      referenceType: 'SalesOrder',
      referenceCode: 'SO-000001',
    });
    expect(cons.product.onHandQty).toBe(6);
    expect(cons.product.reservedQty).toBe(2);
    expect(cons.product.freeToUseQty).toBe(4);

    // Release remaining 2 reserved units (cancel)
    const rel = await releaseReservation({
      productId,
      qty: 2,
      referenceType: 'SalesOrder',
      referenceCode: 'SO-000001',
    });
    expect(rel.product.reservedQty).toBe(0);
    expect(rel.product.freeToUseQty).toBe(6);
  });

  it('prevents concurrent over-reservation on last available units', async () => {
    const created = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Limited Chair',
        salesPrice: 3000,
        costPrice: 1800,
        onHandQty: 5,
        procureOnDemand: false,
      });
    const productId = created.body.product._id;

    const results = await Promise.allSettled([
      reserveAvailableStock({ productId, requestedQty: 5, allowPartial: false }),
      reserveAvailableStock({ productId, requestedQty: 5, allowPartial: false }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const refreshed = await Product.findById(productId);
    expect(refreshed.reservedQty).toBe(5);
    expect(refreshed.freeToUseQty).toBe(0);
  });

  it('enforces RBAC on Product delete and manual stock adjustment', async () => {
    const created = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Wooden Top',
        salesPrice: 2200,
        costPrice: 1450,
        onHandQty: 15,
        procureOnDemand: false,
      });
    const productId = created.body.product._id;

    // Sales Manager (User level on product) cannot delete (delete: false)
    const deniedDelete = await request(app)
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${salesUserToken}`);
    expect(deniedDelete.status).toBe(403);

    // Admin can adjust stock & delete when reservedQty === 0
    const adjustRes = await request(app)
      .post(`/api/v1/products/${productId}/adjust-stock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deltaQty: 5, note: 'Physical cycle count' });
    expect(adjustRes.status).toBe(200);
    expect(adjustRes.body.product.onHandQty).toBe(20);

    const allowedDelete = await request(app)
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowedDelete.status).toBe(200);
  });
});
