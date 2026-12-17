// server/routes/tasas.js
import { Router } from 'express';
import { getDb } from '../db.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

// GET /api/tasas/activa
router.get('/activa', (req, res) => {
  const row = req.db.prepare(`
    SELECT t.valor, t.fecha_hora_efectiva
    FROM tasas_cambio t WHERE t.activa = 1
    ORDER BY t.fecha_hora_efectiva DESC LIMIT 1
  `).get();
  res.json({ data: row || null });
});

// GET /api/tasas — historial
router.get('/', (req, res) => {
  res.json({ data: req.db.prepare('SELECT * FROM tasas_cambio ORDER BY fecha_hora_efectiva DESC LIMIT 50').all() });
});

// POST /api/tasas
router.post('/', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const { valor } = req.body;
  if (!valor || valor <= 0) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'valor > 0 requerido' } });
  const result = req.db.prepare("INSERT INTO tasas_cambio (valor, usuario_id, activa) VALUES (?, ?, 1)").run(Number(valor), req.user.id);
  logAudit({ usuario_id: req.user.id, accion: 'crear_tasa', objeto_tipo: 'tasa', objeto_id: result.lastInsertRowid, payload_nuevo: { valor }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ data: { id: result.lastInsertRowid, valor: Number(valor) } });
});

export default router;
