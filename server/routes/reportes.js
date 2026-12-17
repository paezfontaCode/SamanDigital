// server/routes/reportes.js
import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

// GET /api/reportes/diario
router.get('/diario', (req, res) => {
  const fecha = req.query.fecha || new Date().toISOString().slice(0, 10);
  const ordenes = req.db.prepare(`SELECT estado, COUNT(*) as count FROM ordenes_servicio WHERE date(fecha_entrada) = ? GROUP BY estado`).all(fecha);
  const ventas = req.db.prepare(`SELECT COUNT(*) as count, COALESCE(SUM(total_usd), 0) as total_usd, COALESCE(SUM(total_bs_informativo), 0) as total_bs FROM ventas WHERE date(fecha_hora) = ? AND estado = 'COMPLETADA'`).get(fecha);
  const egresos = req.db.prepare(`SELECT COUNT(*) as count, COALESCE(SUM(ABS(monto_usd)), 0) as total_usd FROM pagos_movimientos WHERE tipo = 'EGRESO' AND date(fecha_hora) = ?`).get(fecha);
  const morosos = req.db.prepare(`SELECT c.id, c.nombre_apellido, c.cedula, o.numero_orden, o.precio_usd, s.saldo_pendiente_usd, o.fecha_limite_pago
                                   FROM clientes c JOIN ordenes_servicio o ON o.cliente_id = c.id
                                   JOIN ordenes_saldo s ON s.orden_id = o.id
                                   WHERE s.saldo_pendiente_usd > 0.005 AND o.estado NOT IN ('ANULADA') AND o.fecha_limite_pago IS NOT NULL AND o.fecha_limite_pago < datetime('now')
                                   LIMIT 50`).all();
  const stockBajo = req.db.prepare(`SELECT p.id, p.nombre, p.stock_minimo, COALESCE((SELECT SUM(cantidad) FROM movimientos_inventario WHERE producto_id = p.id), 0) as stock_actual
                                     FROM productos p WHERE p.activo = 1 AND COALESCE((SELECT SUM(cantidad) FROM movimientos_inventario WHERE producto_id = p.id), 0) <= p.stock_minimo`).all();
  res.json({ data: { fecha, ordenes, ventas, egresos, morosos, stock_bajo: stockBajo } });
});

// GET /api/reportes/semanal
router.get('/semanal', (req, res) => {
  // Lunes a domingo America/Caracas (UTC-4)
  const hoy = new Date();
  const diaSemana = hoy.getDay(); // 0=domingo
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
  const domingo = new Date(lunes);
  domingo.setDate(lunes.getDate() + 6);
  const fechaInicio = lunes.toISOString().slice(0, 10);
  const fechaFin = domingo.toISOString().slice(0, 10);

  const ventas = req.db.prepare(`SELECT COUNT(*) as count, COALESCE(SUM(total_usd), 0) as total_usd FROM ventas WHERE date(fecha_hora) BETWEEN ? AND ? AND estado = 'COMPLETADA'`).get(fechaInicio, fechaFin);
  const ordenes = req.db.prepare(`SELECT COUNT(*) as count FROM ordenes_servicio WHERE date(fecha_entrada) BETWEEN ? AND ?`).get(fechaInicio, fechaFin);
  const egresos = req.db.prepare(`SELECT COALESCE(SUM(ABS(monto_usd)), 0) as total_usd FROM pagos_movimientos WHERE tipo = 'EGRESO' AND date(fecha_hora) BETWEEN ? AND ?`).get(fechaInicio, fechaFin);

  res.json({ data: { fecha_inicio: fechaInicio, fecha_fin: fechaFin, ventas, ordenes, egresos } });
});

// GET /api/reportes/rentabilidad
router.get('/rentabilidad', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const { fecha_inicio, fecha_fin } = req.query;
  const fi = fecha_inicio || new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const ff = fecha_fin || new Date().toISOString().slice(0, 10);

  const items = req.db.prepare(`SELECT vi.*, v.fecha_hora FROM ventas_items vi JOIN ventas v ON v.id = vi.venta_id WHERE date(v.fecha_hora) BETWEEN ? AND ? AND v.estado = 'COMPLETADA'`).all(fi, ff);
  let ingresos = 0, costos = 0, incompleta = false;
  for (const item of items) {
    const ingreso = Number(item.precio_unitario_usd) * item.cantidad;
    ingresos += ingreso;
    if (item.costo_unitario_usd === null) {
      incompleta = true;
    } else {
      costos += Number(item.costo_unitario_usd) * item.cantidad;
    }
  }
  const utilidad = ingresos - costos;
  res.json({ data: { fecha_inicio: fi, fecha_fin: ff, ingresos: Number(ingresos.toFixed(2)), costos: Number(costos.toFixed(2)), utilidad: Number(utilidad.toFixed(2)), estado: incompleta ? 'INCOMPLETA' : 'COMPLETA' } });
});

// GET /api/reportes/morosos
router.get('/morosos', (req, res) => {
  const rows = req.db.prepare(`SELECT c.id, c.nombre_apellido, c.cedula, c.telefono, o.numero_orden, o.precio_usd, s.saldo_pendiente_usd, o.fecha_limite_pago
                                FROM clientes c JOIN ordenes_servicio o ON o.cliente_id = c.id
                                JOIN ordenes_saldo s ON s.orden_id = o.id
                                WHERE s.saldo_pendiente_usd > 0.005 AND o.estado NOT IN ('ANULADA') AND o.fecha_limite_pago IS NOT NULL AND o.fecha_limite_pago < datetime('now')
                                ORDER BY o.fecha_limite_pago LIMIT 200`).all();
  res.json({ data: rows });
});

// GET /api/reportes/auditoria
router.get('/auditoria', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const { usuario_id, fecha_inicio, fecha_fin, accion } = req.query;
  let sql = 'SELECT l.*, u.username FROM logs_auditoria l LEFT JOIN usuarios u ON u.id = l.usuario_id WHERE 1=1';
  const params = [];
  if (usuario_id) { sql += ' AND l.usuario_id = ?'; params.push(Number(usuario_id)); }
  if (fecha_inicio) { sql += ' AND date(l.fecha_hora) >= ?'; params.push(fecha_inicio); }
  if (fecha_fin) { sql += ' AND date(l.fecha_hora) <= ?'; params.push(fecha_fin); }
  if (accion) { sql += ' AND l.accion LIKE ?'; params.push(`%${accion}%`); }
  sql += ' ORDER BY l.fecha_hora DESC LIMIT 500';
  res.json({ data: req.db.prepare(sql).all(...params) });
});

export default router;
