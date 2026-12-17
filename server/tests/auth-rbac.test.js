import fs from 'node:fs';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { requireAuth } from '../src/middleware/auth.middleware.js';
import { requireModuleAccess } from '../src/middleware/rbac.middleware.js';
import { User } from '../src/models/User.js';
import { seedUsers } from '../src/seed/seedUsers.js';

const LOCAL_MONGOD = 'C:/Program Files/MongoDB/Server/8.0/bin/mongod.exe';

describe('Module 1: Auth, User Management & RBAC', () => {
  let mongod;
  let app;

  beforeAll(async () => {
    const options = fs.existsSync(LOCAL_MONGOD)
      ? { binary: { systemBinary: LOCAL_MONGOD } }
      : {};
    mongod = await MongoMemoryServer.create(options);
    await mongoose.connect(mongod.getUri());
    app = createApp();
  }, 60000);

  beforeEach(async () => {
    await User.deleteMany({});
    await seedUsers();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  describe('Sign Up Validation Rules', () => {
    it('rejects Login ID shorter than 6 or longer than 12 characters', async () => {
      const shortRes = await request(app).post('/api/v1/auth/signup').send({
        loginId: 'abc',
        email: 'short@test.com',
        password: 'Valid@1234',
      });
      expect(shortRes.status).toBe(400);

      const longRes = await request(app).post('/api/v1/auth/signup').send({
        loginId: 'toolongloginid123',
        email: 'long@test.com',
        password: 'Valid@1234',
      });
      expect(longRes.status).toBe(400);
    });

    it('rejects weak passwords missing length > 8, uppercase, lowercase, or special char', async () => {
      const res = await request(app).post('/api/v1/auth/signup').send({
        loginId: 'worker01',
        email: 'worker01@test.com',
        password: 'password123',
      });
      expect(res.status).toBe(400);
      expect(res.body.details.password).toBeDefined();
    });

    it('rejects duplicate Email ID and duplicate Login ID', async () => {
      const res1 = await request(app).post('/api/v1/auth/signup').send({
        loginId: 'neha0001',
        email: 'mahesh@shivfurniture.in',
        password: 'Strong@1234',
      });
      expect(res1.status).toBe(409);

      const res2 = await request(app).post('/api/v1/auth/signup').send({
        loginId: 'mahesh01',
        email: 'unique@shivfurniture.in',
        password: 'Strong@1234',
      });
      expect(res2.status).toBe(409);
    });

    it('creates a System User with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/v1/auth/signup').send({
        loginId: 'sweta001',
        email: 'sweta@shivfurniture.in',
        password: 'Sweta@1234',
        name: 'Sweta Kediva',
      });

      expect(res.status).toBe(201);
      expect(res.body.ok).toBe(true);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.loginId).toBe('sweta001');
      expect(res.body.user.roleType).toBe('system_user');
      expect(res.body.user.passwordHash).toBeUndefined();
    });
  });

  describe('Login & Profile Rules', () => {
    it('returns "Invalid Login Id or Password" on wrong credentials or wrong portal role', async () => {
      const wrongPass = await request(app).post('/api/v1/auth/login').send({
        loginId: 'mahesh01',
        password: 'WrongPassword@1',
      });
      expect(wrongPass.status).toBe(401);
      expect(wrongPass.body.message).toBe('Invalid Login Id or Password');

      const wrongPortal = await request(app).post('/api/v1/auth/login').send({
        loginId: 'mahesh01',
        password: 'Sales@1234',
        loginAs: 'system_admin',
      });
      expect(wrongPortal.status).toBe(401);
      expect(wrongPortal.body.message).toBe('Invalid Login Id or Password');
    });

    it('allows user to update Name/Address/Mobile while keeping Email and Position immutable', async () => {
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        loginId: 'mahesh01',
        password: 'Sales@1234',
        loginAs: 'system_user',
      });
      const token = loginRes.body.token;

      const patchRes = await request(app)
        .patch('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Mahesh K. Gupta',
          address: 'Bandra West, Mumbai',
          mobileNumber: '+91 9876543210',
          email: 'hacked@evil.com',
          position: 'System Administrator',
        });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.user.name).toBe('Mahesh K. Gupta');
      expect(patchRes.body.user.address).toBe('Bandra West, Mumbai');
      expect(patchRes.body.user.email).toBe('mahesh@shivfurniture.in');
      expect(patchRes.body.user.position).toBe('Sales Manager');
    });
  });

  describe('System Administrator User Management & RBAC Matrix', () => {
    it('blocks non-admin users from /api/v1/users', async () => {
      const userLogin = await request(app).post('/api/v1/auth/login').send({
        loginId: 'mahesh01',
        password: 'Sales@1234',
      });

      const listRes = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${userLogin.body.token}`);

      expect(listRes.status).toBe(403);
    });

    it('allows System Administrator to update Position and per-module Access Rights', async () => {
      const adminLogin = await request(app).post('/api/v1/auth/login').send({
        loginId: 'sysadmin',
        password: 'Admin@1234',
        loginAs: 'system_admin',
      });
      const adminToken = adminLogin.body.token;

      const listRes = await request(app)
        .get('/api/v1/users?search=Ravi')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.users).toHaveLength(1);

      const raviId = listRes.body.users[0]._id;
      const updateRes = await request(app)
        .patch(`/api/v1/users/${raviId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          position: 'Inventory Manager',
          moduleAccess: {
            sales: {
              level: 'User',
              actions: { view: true, create: true, edit: true, delete: false, approve: false },
            },
            purchase: { level: 'None' },
          },
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.user.position).toBe('Inventory Manager');
      expect(updateRes.body.user.moduleAccess.sales.level).toBe('User');
      expect(updateRes.body.user.moduleAccess.sales.actions.approve).toBe(false);
      expect(updateRes.body.user.moduleAccess.purchase.level).toBe('None');
    });

    it('enforces requireModuleAccess middleware across Admin, User, and None levels', async () => {
      const testApp = express();
      testApp.get('/sales/view', requireAuth, requireModuleAccess('sales', 'view'), (_req, res) =>
        res.json({ ok: true })
      );
      testApp.post(
        '/sales/approve',
        requireAuth,
        requireModuleAccess('sales', 'approve'),
        (_req, res) => res.json({ ok: true })
      );
      testApp.get(
        '/purchase/view',
        requireAuth,
        requireModuleAccess('purchase', 'view'),
        (_req, res) => res.json({ ok: true })
      );

      // Vijay is Purchase User: sales = None, purchase = User
      const vijayLogin = await request(app).post('/api/v1/auth/login').send({
        loginId: 'vijay001',
        password: 'Purchase@1',
      });
      const vijayToken = vijayLogin.body.token;

      const salesDenied = await request(testApp)
        .get('/sales/view')
        .set('Authorization', `Bearer ${vijayToken}`);
      expect(salesDenied.status).toBe(403);

      const purchaseAllowed = await request(testApp)
        .get('/purchase/view')
        .set('Authorization', `Bearer ${vijayToken}`);
      expect(purchaseAllowed.status).toBe(200);

      // Ravi updated or Mahesh (Sales Manager = Admin on sales)
      const maheshLogin = await request(app).post('/api/v1/auth/login').send({
        loginId: 'mahesh01',
        password: 'Sales@1234',
      });
      const approveAllowed = await request(testApp)
        .post('/sales/approve')
        .set('Authorization', `Bearer ${maheshLogin.body.token}`);
      expect(approveAllowed.status).toBe(200);
    });
  });
});
