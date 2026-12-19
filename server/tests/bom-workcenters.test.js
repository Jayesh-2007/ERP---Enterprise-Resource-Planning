import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Bom } from '../src/models/Bom.js';
import { Counter } from '../src/models/Counter.js';
import { Product } from '../src/models/Product.js';
import { StockLedger } from '../src/models/StockLedger.js';
import { User } from '../src/models/User.js';
import { WorkCenter } from '../src/models/WorkCenter.js';
import { seedProducts } from '../src/seed/seedProducts.js';
import { seedUsers } from '../src/seed/seedUsers.js';

const LOCAL_MONGOD = 'C:/Program Files/MongoDB/Server/8.0/bin/mongod.exe';

describe('Module 3: Work Centers & Bill of Materials (BoM)', () => {
  let mongod;
  let app;
  let adminToken;
  let purchaseToken;
  let mfgToken;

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
      WorkCenter.deleteMany({}),
      Bom.deleteMany({}),
      Counter.deleteMany({}),
    ]);
    await seedUsers();
    await seedProducts();

    const [adminRes, purchaseRes, mfgRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ loginId: 'sysadmin', password: 'Admin@1234' }),
      request(app).post('/api/v1/auth/login').send({ loginId: 'vijay001', password: 'Purchase@1' }),
      request(app).post('/api/v1/auth/login').send({ loginId: 'ravi0001', password: 'MfgUser@12' }),
    ]);

    adminToken = adminRes.body.token;
    purchaseToken = purchaseRes.body.token;
    mfgToken = mfgRes.body.token;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('creates Work Centers with auto-generated WC codes and rejects duplicates', async () => {
    const res1 = await request(app)
      .post('/api/v1/work-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Assembly Line', location: 'Bay A', hourlyCost: 350, capacityPerDay: 8 });

    expect(res1.status).toBe(201);
    expect(res1.body.workCenter.code).toBe('WC-000001');

    const dup = await request(app)
      .post('/api/v1/work-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Assembly Line' });
    expect(dup.status).toBe(409);
  });

  it('creates BoM with sequential BOM number, <= 8 char reference rule, and computes duration & cost', async () => {
    const [wc1, wc2, wc3] = await Promise.all([
      WorkCenter.create({ code: 'WC-01', name: 'Assembly Line' }),
      WorkCenter.create({ code: 'WC-02', name: 'Paint Floor' }),
      WorkCenter.create({ code: 'WC-03', name: 'Packaging Unit' }),
    ]);

    const [table, legs, top, screws] = await Promise.all([
      Product.findOne({ name: 'Wooden Table' }),
      Product.findOne({ name: 'Wooden Legs' }),
      Product.findOne({ name: 'Wooden Top' }),
      Product.findOne({ name: 'Screws' }),
    ]);

    const tooLongRef = await request(app)
      .post('/api/v1/boms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        reference: 'MORE_THAN_8',
        finishedProduct: table._id.toString(),
        quantity: 1,
        components: [{ product: legs._id.toString(), quantity: 4 }],
        operations: [],
      });
    expect(tooLongRef.status).toBe(400);

    const bomRes = await request(app)
      .post('/api/v1/boms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        reference: 'WTBL-STD',
        finishedProduct: table._id.toString(),
        quantity: 1,
        components: [
          { product: legs._id.toString(), quantity: 4 },
          { product: top._id.toString(), quantity: 1 },
          { product: screws._id.toString(), quantity: 12 },
        ],
        operations: [
          { name: 'Assembly', workCenter: wc1._id.toString(), expectedDurationMinutes: 60 },
          { name: 'Painting', workCenter: wc2._id.toString(), expectedDurationMinutes: 30 },
          { name: 'Packing', workCenter: wc3._id.toString(), expectedDurationMinutes: 20 },
        ],
      });

    expect(bomRes.status).toBe(201);
    expect(bomRes.body.bom.bomNumber).toBe('BOM-000001');
    expect(bomRes.body.bom.reference).toBe('WTBL-STD');
    expect(bomRes.body.bom.totalDurationMinutes).toBe(110);
    // 4*280 + 1*1450 + 12*5 = 1120 + 1450 + 60 = 2630
    expect(bomRes.body.bom.estimatedComponentCost).toBe(2630);
  });

  it('prevents direct and indirect circular BoM dependencies', async () => {
    const [table, top, legs] = await Promise.all([
      Product.findOne({ name: 'Wooden Table' }),
      Product.findOne({ name: 'Wooden Top' }),
      Product.findOne({ name: 'Wooden Legs' }),
    ]);

    // Direct self-dependency
    const directRes = await request(app)
      .post('/api/v1/boms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        finishedProduct: table._id.toString(),
        quantity: 1,
        components: [{ product: table._id.toString(), quantity: 1 }],
      });
    expect(directRes.status).toBe(400);
    expect(directRes.body.message).toContain('Circular Bill of Materials');

    // Indirect cycle: Table -> Top, then Top -> Table
    const tableBom = await request(app)
      .post('/api/v1/boms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        finishedProduct: table._id.toString(),
        quantity: 1,
        components: [
          { product: top._id.toString(), quantity: 1 },
          { product: legs._id.toString(), quantity: 4 },
        ],
      });
    expect(tableBom.status).toBe(201);

    const cycleRes = await request(app)
      .post('/api/v1/boms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        finishedProduct: top._id.toString(),
        quantity: 1,
        components: [{ product: table._id.toString(), quantity: 1 }],
      });
    expect(cycleRes.status).toBe(400);
    expect(cycleRes.body.message).toContain('Circular Bill of Materials');
  });

  it('enforces RBAC on BoM endpoints across Manufacturing, Purchase, and Admin users', async () => {
    const mfgView = await request(app)
      .get('/api/v1/boms')
      .set('Authorization', `Bearer ${mfgToken}`);
    expect(mfgView.status).toBe(200);

    // Purchase User has bom: None, manufacturing: None -> allowed only if product: view; wait: Purchase has product: User, so GET /boms works for product dropdown, while POST/DELETE require bom: create/delete!
    const purchaseCreateBom = await request(app)
      .post('/api/v1/boms')
      .set('Authorization', `Bearer ${purchaseToken}`)
      .send({ finishedProduct: 'fake', components: [] });
    expect(purchaseCreateBom.status).toBe(403);
  });
});
