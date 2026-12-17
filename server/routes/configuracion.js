// server/routes/configuracion.js
import { Router } from 'express';
import { getDb } from '../db.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

// GET /api/configuracion
router.get('/', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  res.json({ data: req.db.prepare('SELECT * FROM configuracion ORDER BY clave').all() });
});

// PATCH /api/configuracion/:clave
router.patch('/:clave', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const { valor } = req.body;
  const clave = req.params.clave;
  const exists = req.db.prepare('SELECT * FROM configuracion WHERE clave = ?').get(clave);
  if (!exists) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  req.db.prepare("UPDATE configuracion SET valor = ?, actualizado_en = datetime('now'), actualizado_por = ? WHERE clave = ?").run(String(valor), req.user.id, clave);
  logAudit({ usuario_id: req.user.id, accion: 'actualizar_config', objeto_tipo: 'configuracion', objeto_id: clave, payload_nuevo: { valor }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  const io = req.app.get('io');
  if (io) io.emit('configuracion:actualizada', { clave, valor });
  res.json({ ok: true });
});

export default router;
