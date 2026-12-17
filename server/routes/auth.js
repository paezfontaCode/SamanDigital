// server/routes/auth.js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { getDb } from '../db.js';
import { signTokens } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
const MAX_INTENTOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'username y password requeridos' } });
  }
  const db = getDb();
  const user = db.prepare('SELECT * FROM usuarios WHERE username = ? AND activo = 1').get(username);
  if (!user) {
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos' } });
  }

  // Bloqueo por rate limit
  if (user.bloqueado_hasta) {
    const hasta = new Date(user.bloqueado_hasta + 'Z').getTime();
    if (Date.now() < hasta) {
      return res.status(429).json({ error: { code: 'BLOCKED', message: `Bloqueado hasta ${new Date(hasta).toLocaleString()}` } });
    }
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    const nuevosIntentos = (user.intentos_login || 0) + 1;
    if (nuevosIntentos >= MAX_INTENTOS) {
      const hasta = new Date(Date.now() + VENTANA_MS).toISOString().replace('T', ' ').replace('Z', '').slice(0, 19);
      db.prepare('UPDATE usuarios SET intentos_login = ?, bloqueado_hasta = ? WHERE id = ?')
        .run(nuevosIntentos, hasta, user.id);
      return res.status(429).json({ error: { code: 'BLOCKED', message: 'Demasiados intentos. Bloqueado 15 min.' } });
    }
    db.prepare('UPDATE usuarios SET intentos_login = ? WHERE id = ?').run(nuevosIntentos, user.id);
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos', intentos_restantes: MAX_INTENTOS - nuevosIntentos } });
  }

  // Reset intentos
  db.prepare('UPDATE usuarios SET intentos_login = 0, bloqueado_hasta = NULL WHERE id = ?').run(user.id);

  const roles = db.prepare('SELECT rol FROM usuarios_roles WHERE usuario_id = ?').all(user.id).map(r => r.rol);
  const tokens = signTokens({ id: user.id, username: user.username, roles });

  // Registrar sesión
  const sid = randomUUID();
  const expira = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '').slice(0, 19);
  db.prepare(`INSERT INTO sesiones (id, usuario_id, dispositivo, ip_origen, expira_en) VALUES (?, ?, ?, ?, ?)`)
    .run(sid, user.id, req.headers['user-agent']?.slice(0, 100) || 'unknown', req.ip, expira);

  logAudit({ usuario_id: user.id, accion: 'login', objeto_tipo: 'sesion', objeto_id: sid, ip_origen: req.ip, client_request_id: req.clientRequestId });

  res.json({
    access_token: tokens.access,
    refresh_token: tokens.refresh,
    user: { id: user.id, username: user.username, nombre: user.nombre, roles, reset_password: !!user.reset_password },
  });
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'refresh_token requerido' } });
  try {
    const payload = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET);
    const db = getDb();
    const session = db.prepare('SELECT * FROM sesiones WHERE id = ? AND revocada = 0').get(payload.sub);
    if (!session) return res.status(401).json({ error: { code: 'INVALID_REFRESH', message: 'Sesión no encontrada' } });

    const user = db.prepare('SELECT * FROM usuarios WHERE id = ? AND activo = 1').get(session.usuario_id);
    if (!user) return res.status(401).json({ error: { code: 'INVALID_REFRESH' } });

    const roles = db.prepare('SELECT rol FROM usuarios_roles WHERE usuario_id = ?').all(user.id).map(r => r.rol);
    const tokens = signTokens({ id: user.id, username: user.username, roles });
    res.json({ access_token: tokens.access });
  } catch (e) {
    res.status(401).json({ error: { code: 'INVALID_REFRESH', message: 'Refresh token inválido' } });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  const { refresh_token } = req.body;
  if (refresh_token) {
    try {
      const payload = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET);
      getDb().prepare('UPDATE sesiones SET revocada = 1 WHERE id = ?').run(payload.sub);
    } catch (e) { /* ignore */ }
  }
  res.json({ ok: true });
});

// POST /api/auth/cambiar-password
router.post('/cambiar-password', (req, res) => {
  if (!req.user) return res.status(401).json({ error: { code: 'UNAUTHORIZED' } });
  const { nueva_password } = req.body;
  if (!nueva_password || nueva_password.length < 10) {
    return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: 'Mínimo 10 caracteres' } });
  }
  if (!/[A-Z]/.test(nueva_password) || !/[a-z]/.test(nueva_password) || !/[0-9]/.test(nueva_password) || !/[^A-Za-z0-9]/.test(nueva_password)) {
    return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: 'Requiere mayúsculas, minúsculas, dígitos y símbolos' } });
  }

  const db = getDb();
  // No reutilizar últimas 5
  const user = db.prepare('SELECT password_hash FROM usuarios WHERE id = ?').get(req.user.id);
  const historial = db.prepare('SELECT password_hash FROM password_history WHERE usuario_id = ? ORDER BY id DESC LIMIT 5').all(req.user.id);
  const todas = [user.password_hash, ...historial.map(h => h.password_hash)];
  if (todas.some(h => bcrypt.compareSync(nueva_password, h))) {
    return res.status(400).json({ error: { code: 'REUSED_PASSWORD', message: 'No reutilizar últimas 5 contraseñas' } });
  }

  const newHash = bcrypt.hashSync(nueva_password, 12);
  const tx = db.transaction(() => {
    db.prepare('INSERT INTO password_history (usuario_id, password_hash) VALUES (?, ?)').run(req.user.id, user.password_hash);
    db.prepare('UPDATE usuarios SET password_hash = ?, reset_password = 0 WHERE id = ?').run(newHash, req.user.id);
  });
  tx();

  logAudit({ usuario_id: req.user.id, accion: 'cambiar_password', objeto_tipo: 'usuario', objeto_id: req.user.id, ip_origen: req.ip });
  res.json({ ok: true });
});

export default router;
