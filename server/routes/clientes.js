// server/routes/clientes.js
import { Router } from 'express';
import { getDb } from '../db.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

function normalizeCedula(nacionalidad, cedula) {
  if (!nacionalidad || !['V', 'E', 'J', 'G'].includes(nacionalidad)) return null;
  const digits = String(cedula || '').replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 10) return null;
  return digits;
}

function normalizePhone(tel) {
  if (!tel) return null;
  let digits = String(tel).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = '58' + digits.slice(1);
  } else if (digits.length === 10 && !digits.startsWith('58')) {
    digits = '58' + digits;
  }
  if (digits.length < 11) return null;
  return digits;
}

// GET /api/clientes?q=
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim();
  let rows;
  if (q) {
    const like = `%${q}%`;
    rows = req.db.prepare(`SELECT * FROM clientes WHERE cedula LIKE ? OR nombre_apellido LIKE ? OR telefono LIKE ? ORDER BY nombre_apellido LIMIT 50`).all(like, like, like);
  } else {
    rows = req.db.prepare('SELECT * FROM clientes ORDER BY nombre_apellido LIMIT 50').all();
  }
  // Añadir estado_credito
  const data = rows.map(c => {
    const estado = req.db.prepare('SELECT estado_credito FROM clientes_estado_credito WHERE cliente_id = ?').get(c.id);
    return { ...c, estado_credito: estado?.estado_credito || 'AL_DIA' };
  });
  res.json({ data });
});

// GET /api/clientes/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const cliente = req.db.prepare('SELECT * FROM clientes WHERE id = ?').get(id);
  if (!cliente) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  const estado = req.db.prepare('SELECT estado_credito FROM clientes_estado_credito WHERE cliente_id = ?').get(id);
  const ordenes = req.db.prepare(`SELECT id, numero_orden, equipo_modelo, estado, fecha_entrada, fecha_salida, precio_usd FROM ordenes_servicio WHERE cliente_id = ? ORDER BY fecha_entrada DESC LIMIT 50`).all(id);
  res.json({ data: { ...cliente, estado_credito: estado?.estado_credito || 'AL_DIA', ordenes } });
});

// POST /api/clientes
router.post('/', (req, res) => {
  const { nombre_apellido, nacionalidad, cedula, telefono, nota } = req.body;
  if (!nombre_apellido || !nacionalidad || !cedula) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'nombre_apellido, nacionalidad, cedula requeridos' } });
  }
  const cedNorm = normalizeCedula(nacionalidad, cedula);
  if (!cedNorm) return res.status(400).json({ error: { code: 'INVALID_CEDULA', message: 'Cédula inválida (6-10 dígitos)' } });
  const telNorm = normalizePhone(telefono);

  try {
    const result = req.db.prepare(`INSERT INTO clientes (nombre_apellido, nacionalidad, cedula, telefono, nota, creado_por) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(nombre_apellido, nacionalidad, cedNorm, telNorm, nota || null, req.user.id);
    const id = result.lastInsertRowid;
    logAudit({ usuario_id: req.user.id, accion: 'crear_cliente', objeto_tipo: 'cliente', objeto_id: id, payload_nuevo: { nombre_apellido, nacionalidad, cedula: cedNorm }, ip_origen: req.ip, client_request_id: req.clientRequestId });
    res.json({ data: { id, nombre_apellido, nacionalidad, cedula: cedNorm, telefono: telNorm, nota } });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: { code: 'DUPLICATE', message: 'Cliente ya existe' } });
    res.status(500).json({ error: { code: 'INTERNAL', message: e.message } });
  }
});

// PATCH /api/clientes/:id
router.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { nombre_apellido, nacionalidad, cedula, telefono, nota } = req.body;
  const cedNorm = cedula ? normalizeCedula(nacionalidad, cedula) : undefined;
  const telNorm = telefono !== undefined ? normalizePhone(telefono) : undefined;
  try {
    req.db.prepare(`UPDATE clientes SET nombre_apellido = COALESCE(?, nombre_apellido), nacionalidad = COALESCE(?, nacionalidad), cedula = COALESCE(?, cedula), telefono = COALESCE(?, telefono), nota = COALESCE(?, nota) WHERE id = ?`)
      .run(nombre_apellido || null, nacionalidad || null, cedNorm || null, telNorm || null, nota || null, id);
    res.json({ ok: true });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: { code: 'DUPLICATE', message: 'Cédula ya existe' } });
    res.status(500).json({ error: { code: 'INTERNAL', message: e.message } });
  }
});

export default router;
