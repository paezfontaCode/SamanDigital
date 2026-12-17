// server/routes/usuarios.js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = Router();

router.use((req, res, next) => { req.db = getDb(); next(); });

// GET /api/usuarios
router.get('/', requireRole('ADMIN'), (req, res) => {
  const users = req.db.prepare(`
    SELECT u.id, u.username, u.nombre, u.activo, u.reset_password, u.creado_en,
           GROUP_CONCAT(ur.rol) as roles
    FROM usuarios u LEFT JOIN usuarios_roles ur ON ur.usuario_id = u.id
    GROUP BY u.id ORDER BY u.id
  `).all();
  res.json({ data: users.map(u => ({ ...u, roles: u.roles ? u.roles.split(',') : [] })) });
});

// POST /api/usuarios
router.post('/', requireRole('ADMIN'), (req, res) => {
  const { username, password, nombre, roles } = req.body;
  if (!username || !password || !nombre || !Array.isArray(roles)) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'username, password, nombre, roles[] requeridos' } });
  }
  if (password.length < 10) return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: 'Mínimo 10 caracteres' } });

  const hash = bcrypt.hashSync(password, 12);
  const tx = req.db.transaction(() => {
    const result = req.db.prepare('INSERT INTO usuarios (username, password_hash, nombre, activo, reset_password) VALUES (?, ?, ?, 1, 1)').run(username, hash, nombre);
    const userId = result.lastInsertRowid;
    for (const rol of roles) {
      if (['ADMIN', 'VENTAS', 'TECNICO'].includes(rol)) {
        req.db.prepare('INSERT INTO usuarios_roles (usuario_id, rol) VALUES (?, ?)').run(userId, rol);
      }
    }
    return userId;
  });
  try {
    const id = tx();
    logAudit({ usuario_id: req.user.id, accion: 'crear_usuario', objeto_tipo: 'usuario', objeto_id: id, payload_nuevo: { username, nombre, roles }, ip_origen: req.ip, client_request_id: req.clientRequestId });
    res.json({ data: { id, username, nombre, roles } });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: { code: 'DUPLICATE', message: 'Username ya existe' } });
    res.status(500).json({ error: { code: 'INTERNAL', message: e.message } });
  }
});

// PATCH /api/usuarios/:id
router.patch('/:id', requireRole('ADMIN'), (req, res) => {
  const id = Number(req.params.id);
  const { nombre, activo, roles, reset_password } = req.body;
  const tx = req.db.transaction(() => {
    if (nombre !== undefined) req.db.prepare('UPDATE usuarios SET nombre = ? WHERE id = ?').run(nombre, id);
    if (activo !== undefined) req.db.prepare('UPDATE usuarios SET activo = ? WHERE id = ?').run(activo ? 1 : 0, id);
    if (reset_password !== undefined) req.db.prepare('UPDATE usuarios SET reset_password = ? WHERE id = ?').run(reset_password ? 1 : 0, id);
    if (Array.isArray(roles)) {
      req.db.prepare('DELETE FROM usuarios_roles WHERE usuario_id = ?').run(id);
      for (const rol of roles) {
        if (['ADMIN', 'VENTAS', 'TECNICO'].includes(rol)) {
          req.db.prepare('INSERT OR IGNORE INTO usuarios_roles (usuario_id, rol) VALUES (?, ?)').run(id, rol);
        }
      }
    }
  });
  tx();
  logAudit({ usuario_id: req.user.id, accion: 'editar_usuario', objeto_tipo: 'usuario', objeto_id: id, payload_nuevo: { nombre, activo, roles }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

// POST /api/usuarios/:id/reset-password
router.post('/:id/reset-password', requireRole('ADMIN'), (req, res) => {
  const id = Number(req.params.id);
  const { nueva_password } = req.body;
  if (!nueva_password || nueva_password.length < 10) {
    return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: 'Mínimo 10 caracteres' } });
  }
  const hash = bcrypt.hashSync(nueva_password, 12);
  req.db.prepare('UPDATE usuarios SET password_hash = ?, reset_password = 1 WHERE id = ?').run(hash, id);
  logAudit({ usuario_id: req.user.id, accion: 'reset_password', objeto_tipo: 'usuario', objeto_id: id, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

export default router;
