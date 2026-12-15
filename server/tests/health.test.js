import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('API Health & Error Handling', () => {
  const app = createApp();

  it('GET /api/v1/health returns service status payload', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.service).toBe('shiv-furniture-erp-api');
    expect(res.body.db).toHaveProperty('state');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('returns structured 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent');

    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
    expect(res.body.message).toContain('Route not found');
  });
});
