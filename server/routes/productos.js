// server/routes/productos.js
import { Router } from 'express';
import { getDb } from '../db.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

// Ocultar costo_usd si no es ADMIN
function filtrarCostos(req, productos) {
  if (req.user.roles.includes('ADMIN')) return productos;
  return productos.map(p => {
    const { costo_usd, ...rest } = p;
    return rest;
  });
}

// GET /api/productos?q=&categoria=
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim();
  const cat = req.query.categoria;
  let sql = `SELECT p.*, c.nombre as categoria_nombre, COALESCE((SELECT SUM(cantidad) FROM movimientos_inventario WHERE producto_id = p.id), 0) as stock_actual
             FROM productos p LEFT JOIN categorias c ON c.id = p.categoria_id WHERE p.activo = 1`;
  const params = [];
  if (q) { sql += ' AND p.nombre LIKE ?'; params.push(`%${q}%`); }
  if (cat) { sql += ' AND p.categoria_id = ?'; params.push(Number(cat)); }
  sql += ' ORDER BY p.nombre LIMIT 200';
  const rows = req.db.prepare(sql).all(...params);
  res.json({ data: filtrarCostos(req, rows) });
});

// GET /api/productos/stock-bajo
router.get('/stock-bajo', (req, res) => {
  const rows = req.db.prepare(`SELECT p.*, COALESCE((SELECT SUM(cantidad) FROM movimientos_inventario WHERE producto_id = p.id), 0) as stock_actual
                               FROM productos p WHERE p.activo = 1
                                 AND COALESCE((SELECT SUM(cantidad) FROM movimientos_inventario WHERE producto_id = p.id), 0) <= p.stock_minimo
                               ORDER BY p.nombre`).all();
  res.json({ data: filtrarCostos(req, rows) });
});

// GET /api/productos/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = req.db.prepare(`SELECT p.*, COALESCE((SELECT SUM(cantidad) FROM movimientos_inventario WHERE producto_id = p.id), 0) as stock_actual
                              FROM productos p WHERE p.id = ?`).get(id);
  if (!row) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  res.json({ data: filtrarCostos(req, [row])[0] });
});

// POST /api/productos
router.post('/', (req, res) => {
  const { nombre, categoria_id, precio_usd, costo_usd, stock_minimo, serial_opcional } = req.body;
  if (!nombre || !categoria_id || precio_usd === undefined) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'nombre, categoria_id, precio_usd requeridos' } });
  }
  const result = req.db.prepare(`INSERT INTO productos (nombre, categoria_id, precio_usd, costo_usd, stock_minimo, serial_opcional) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(nombre, Number(categoria_id), Number(precio_usd), costo_usd !== undefined ? Number(costo_usd) : null, stock_minimo || 3, serial_opcional || null);
  const id = result.lastInsertRowid;
  logAudit({ usuario_id: req.user.id, accion: 'crear_producto', objeto_tipo: 'producto', objeto_id: id, payload_nuevo: req.body, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ data: { id, ...req.body } });
});

// PATCH /api/productos/:id
router.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { nombre, categoria_id, precio_usd, costo_usd, stock_minimo, serial_opcional, activo } = req.body;
  req.db.prepare(`UPDATE productos SET
    nombre = COALESCE(?, nombre),
    categoria_id = COALESCE(?, categoria_id),
    precio_usd = COALESCE(?, precio_usd),
    costo_usd = COALESCE(?, costo_usd),
    stock_minimo = COALESCE(?, stock_minimo),
    serial_opcional = COALESCE(?, serial_opcional),
    activo = COALESCE(?, activo),
    actualizado_en = datetime('now')
    WHERE id = ?`)
    .run(nombre || null, categoria_id || null, precio_usd || null, costo_usd || null, stock_minimo || null, serial_opcional || null, activo === undefined ? null : (activo ? 1 : 0), id);
  logAudit({ usuario_id: req.user.id, accion: 'editar_producto', objeto_tipo: 'producto', objeto_id: id, payload_nuevo: req.body, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

// POST /api/productos/:id/movimiento — entrada o ajuste de inventario
router.post('/:id/movimiento', (req, res) => {
  const id = Number(req.params.id);
  const { tipo, cantidad, motivo } = req.body;
  if (!['ENTRADA', 'AJUSTE'].includes(tipo)) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Tipo debe ser ENTRADA o AJUSTE' } });
  }
  if (!Number.isInteger(cantidad) || cantidad === 0) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'cantidad debe ser entero no cero' } });
  }
  if (tipo === 'ENTRADA' && cantidad < 0) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'ENTRADA requiere cantidad positiva' } });

  const tx = req.db.transaction(() => {
    const actual = req.db.prepare("SELECT COALESCE(SUM(cantidad), 0) as stock FROM movimientos_inventario WHERE producto_id = ?").get(id).stock;
    const stock_resultante = actual + cantidad;
    if (stock_resultante < 0) throw new Error('Stock no puede ser negativo');
    req.db.prepare(`INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_resultante, referencia_tipo, motivo, usuario_id, client_request_id)
                    VALUES (?, ?, ?, ?, 'ajuste_manual', ?, ?, ?)`)
      .run(id, tipo, cantidad, stock_resultante, motivo || null, req.user.id, req.clientRequestId);
    return stock_resultante;
  });
  try {
    const stock_resultante = tx();
    logAudit({ usuario_id: req.user.id, accion: 'movimiento_inventario', objeto_tipo: 'producto', objeto_id: id, payload_nuevo: { tipo, cantidad, motivo }, ip_origen: req.ip, client_request_id: req.clientRequestId });
    res.json({ data: { stock_resultante } });
  } catch (e) {
    res.status(409).json({ error: { code: 'NEGATIVE_STOCK', message: e.message } });
  }
});

// GET /api/categorias
router.get('/categorias/all', (req, res) => {
  res.json({ data: req.db.prepare('SELECT * FROM categorias WHERE activa = 1 ORDER BY nombre').all() });
});

export default router;
