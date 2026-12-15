import { Router } from 'express';
import { getDbStatus } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'shiv-furniture-erp-api',
    db: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
