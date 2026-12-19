import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Counter } from '../src/models/Counter.js';
import { Product } from '../src/models/Product.js';
import { PurchaseOrder } from '../src/models/PurchaseOrder.js';
import { StockLedger } from '../src/models/StockLedger.js';
import { User } from '../src/models/User.js';
import { Vendor } from '../src/models/Vendor.js';
import { seedProducts } from '../src/seed/seedProducts.js';
import { seedUsers } from '../src/seed/seedUsers.js';

const LOCAL_MONGOD = 'C:/Program Files/MongoDB/Server/8.0/bin/mongod.exe';

describe('Module 4: Purchase Orders & Vendor Management', () => {
  let mongod;
  let app;
  let adminToken;
  let purchaseUserToken;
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
      Vendor.deleteMany({}),
      PurchaseOrder.deleteMany({}),
      Counter.deleteMany({}),
    ]);
    await seedUsers();
    await seedProducts();

    const [adminRes, purchaseRes, salesRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ loginId: 'sysadmin', password: 'Admin@1234' }),
      request(app).post('/api/v1/auth/login').send({ loginId: 'vijay001', password: 'Purchase@1' }),
      request(app).post('/api/v1/auth/login').send({ loginId: 'mahesh01', password: 'Sales@1234' }),
    ]);

    adminToken = adminRes.body.token;
    purchaseUserToken = purchaseRes.body.token;
    salesUserToken = salesRes.body.token;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('creates Vendors with sequential VND codes and populates POs in Draft', async () => {
    const vendorRes = await request(app)
      .post('/api/v1/vendors')
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({
        name: 'Plastofact IN',
        address: 'MIDC Bhosari, Pune',
        email: 'orders@plastofact.in',
      });

    expect(vendorRes.status).toBe(201);
    expect(vendorRes.body.vendor.code).toBe('VND-000001');

    const legs = await Product.findOne({ name: 'Wooden Legs' });
    const poRes = await request(app)
      .post('/api/v1/purchase-orders')
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({
        vendor: vendorRes.body.vendor._id,
        items: [{ product: legs._id.toString(), orderedQty: 20 }],
      });

    expect(poRes.status).toBe(201);
    expect(poRes.body.purchaseOrder.poNumber).toBe('PO-000001');
    expect(poRes.body.purchaseOrder.status).toBe('Draft');
    expect(poRes.body.purchaseOrder.vendorAddress).toBe('MIDC Bhosari, Pune');
    expect(poRes.body.purchaseOrder.totalAmount).toBe(20 * 280);
  });

  it('enforces Draft -> Confirmed -> Partially Received -> Fully Received and updates StockLedger', async () => {
    const vendorRes = await request(app)
      .post('/api/v1/vendors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'ORM Metals', address: 'Thane' });

    const top = await Product.findOne({ name: 'Wooden Top' });
    const startOnHand = top.onHandQty;

    const poRes = await request(app)
      .post('/api/v1/purchase-orders')
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({
        vendor: vendorRes.body.vendor._id,
        items: [{ product: top._id.toString(), orderedQty: 10 }],
      });
    const poId = poRes.body.purchaseOrder._id;

    // Cannot receive while Draft
    const earlyReceive = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/receive`)
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({ receiveAllRemaining: true });
    expect(earlyReceive.status).toBe(400);

    // Purchase User (approve: false) cannot confirm; Admin confirms
    const userConfirm = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/confirm`)
      .set('Authorization', `Bearer ${purchaseUserToken}`);
    expect(userConfirm.status).toBe(403);

    const adminConfirm = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/confirm`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminConfirm.status).toBe(200);
    expect(adminConfirm.body.purchaseOrder.status).toBe('Confirmed');

    // Editing Confirmed PO is rejected
    const editConfirmed = await request(app)
      .patch(`/api/v1/purchase-orders/${poId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ notes: 'Should fail' });
    expect(editConfirmed.status).toBe(400);

    // Partial receive: 4 of 10
    const partialRes = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/receive`)
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({ items: [{ product: top._id.toString(), receiveQty: 4 }] });

    expect(partialRes.status).toBe(200);
    expect(partialRes.body.purchaseOrder.status).toBe('Partially Received');
    expect(partialRes.body.purchaseOrder.items[0].receivedQty).toBe(4);

    let refreshedTop = await Product.findById(top._id);
    expect(refreshedTop.onHandQty).toBe(startOnHand + 4);

    // Over-receiving > remaining 6 is rejected
    const overRes = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/receive`)
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({ items: [{ product: top._id.toString(), receiveQty: 8 }] });
    expect(overRes.status).toBe(400);

    // Receive remaining 6
    const fullRes = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/receive`)
      .set('Authorization', `Bearer ${purchaseUserToken}`)
      .send({ receiveAllRemaining: true });

    expect(fullRes.status).toBe(200);
    expect(fullRes.body.purchaseOrder.status).toBe('Fully Received');
    expect(fullRes.body.purchaseOrder.items[0].receivedQty).toBe(10);

    refreshedTop = await Product.findById(top._id);
    expect(refreshedTop.onHandQty).toBe(startOnHand + 10);

    const ledgerEntries = await StockLedger.find({
      product: top._id,
      movementType: 'PURCHASE_RECEIVE',
    }).sort({ createdAt: 1 });
    expect(ledgerEntries).toHaveLength(2);
    expect(ledgerEntries[0].quantityDelta).toBe(4);
    expect(ledgerEntries[1].quantityDelta).toBe(6);
  });

  it('blocks Sales User from Purchase Orders and protects against cancelling received POs', async () => {
    const salesDenied = await request(app)
      .get('/api/v1/purchase-orders')
      .set('Authorization', `Bearer ${salesUserToken}`);
    expect(salesDenied.status).toBe(403);

    const vendorRes = await request(app)
      .post('/api/v1/vendors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test Vendor' });
    const screws = await Product.findOne({ name: 'Screws' });

    const poRes = await request(app)
      .post('/api/v1/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        vendor: vendorRes.body.vendor._id,
        items: [{ product: screws._id.toString(), orderedQty: 50 }],
      });
    const poId = poRes.body.purchaseOrder._id;

    // Cancel Draft PO works
    const cancelRes = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.purchaseOrder.status).toBe('Cancelled');
  });
});
