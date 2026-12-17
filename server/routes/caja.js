// server/routes/caja.js
import { Router } from 'express';
import { getDb } from '../db.js';
import { logAudit } from '../utils/audit.js';
import { round2 } from '../utils/money.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

// GET /api/caja/actual
router.get('/actual', (req, res) => {
  const caja = req.db.prepare("SELECT * FROM caja_diaria WHERE estado = 'ABIERTA' ORDER BY fecha_apertura DESC LIMIT 1").get();
  if (!caja) return res.json({ data: null });

  const saldos_iniciales = req.db.prepare('SELECT * FROM caja_saldos_iniciales WHERE caja_diaria_id = ?').all(caja.id);
  const movimientos = req.db.prepare(`SELECT cm.*, u.username FROM caja_movimientos cm LEFT JOIN usuarios u ON u.id = cm.usuario_id WHERE cm.caja_diaria_id = ? ORDER BY cm.fecha_hora DESC LIMIT 200`).all(caja.id);

  // Calcular totales por método/moneda
  const totales = {};
  for (const m of movimientos) {
    const key = `${m.metodo_pago}:${m.moneda}`;
    if (!totales[key]) totales[key] = { metodo_pago: m.metodo_pago, moneda: m.moneda, total: 0, count: 0 };
    totales[key].total = round2(totales[key].total + m.monto);
    totales[key].count++;
  }

  // Si es VENTAS, devolver solo resumen
  const esAdmin = req.user.roles.includes('ADMIN');
  res.json({
    data: {
      ...caja,
      saldos_iniciales,
      movimientos: esAdmin ? movimientos : movimientos.slice(0, 20),
      totales: Object.values(totales),
      es_resumen: !esAdmin,
    },
  });
});

// POST /api/caja/apertura
router.post('/apertura', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const { saldos_iniciales } = req.body;
  if (!Array.isArray(saldos_iniciales)) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'saldos_iniciales[] requerido' } });

  // Verificar que no haya caja abierta
  const abierta = req.db.prepare("SELECT id FROM caja_diaria WHERE estado = 'ABIERTA'").get();
  if (abierta) return res.status(409).json({ error: { code: 'CAJA_ALREADY_OPEN', message: 'Ya hay una caja abierta' } });

  const tx = req.db.transaction(() => {
    const result = req.db.prepare("INSERT INTO caja_diaria (fecha_apertura, usuario_apertura_id, estado) VALUES (datetime('now'), ?, 'ABIERTA')").run(req.user.id);
    const cajaId = result.lastInsertRowid;
    for (const s of saldos_iniciales) {
      if (!s.metodo_pago || !s.moneda || s.monto === undefined) continue;
      req.db.prepare('INSERT INTO caja_saldos_iniciales (caja_diaria_id, metodo_pago, moneda, monto) VALUES (?, ?, ?, ?)').run(cajaId, s.metodo_pago, s.moneda, round2(s.monto));
      // Registrar como movimiento tipo SALDO_INICIAL
      req.db.prepare(`INSERT INTO caja_movimientos (caja_diaria_id, metodo_pago, moneda, monto, tipo_movimiento, usuario_id, nota) VALUES (?, ?, ?, ?, 'SALDO_INICIAL', ?, 'Saldo inicial')`).run(cajaId, s.metodo_pago, s.moneda, round2(s.monto), req.user.id);
    }
    return cajaId;
  });
  const cajaId = tx();
  logAudit({ usuario_id: req.user.id, accion: 'abrir_caja', objeto_tipo: 'caja', objeto_id: cajaId, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ data: { id: cajaId } });
});

// POST /api/caja/cierre
router.post('/cierre', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const { diferencia_usd, diferencia_bs, explicacion_diferencia } = req.body;
  const caja = req.db.prepare("SELECT * FROM caja_diaria WHERE estado = 'ABIERTA' ORDER BY fecha_apertura DESC LIMIT 1").get();
  if (!caja) return res.status(404).json({ error: { code: 'NO_CAJA_OPEN' } });

  const toleranciaUsd = Number(req.db.prepare("SELECT valor FROM configuracion WHERE clave = 'tolerancia_diferencia_usd'").get()?.valor || 0.01);
  const toleranciaBs = Number(req.db.prepare("SELECT valor FROM configuracion WHERE clave = 'tolerancia_diferencia_bs'").get()?.valor || 1.0);

  if (Math.abs(diferencia_usd || 0) > toleranciaUsd && !explicacion_diferencia) {
    return res.status(400).json({ error: { code: 'EXPLANATION_REQUIRED', message: 'explicacion_diferencia requerida para diferencia USD' } });
  }
  if (Math.abs(diferencia_bs || 0) > toleranciaBs && !explicacion_diferencia) {
    return res.status(400).json({ error: { code: 'EXPLANATION_REQUIRED', message: 'explicacion_diferencia requerida para diferencia Bs' } });
  }

  req.db.prepare("UPDATE caja_diaria SET estado = 'CERRADA', fecha_cierre = datetime('now'), usuario_cierre_id = ?, diferencia_usd = ?, diferencia_bs = ?, explicacion_diferencia = ? WHERE id = ?")
    .run(req.user.id, round2(diferencia_usd || 0), round2(diferencia_bs || 0), explicacion_diferencia || null, caja.id);
  logAudit({ usuario_id: req.user.id, accion: 'cerrar_caja', objeto_tipo: 'caja', objeto_id: caja.id, payload_nuevo: { diferencia_usd, diferencia_bs }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

// POST /api/caja/egreso
router.post('/egreso', (req, res) => {
  const { monto, moneda, metodo_pago, categoria_egreso, nota, referencia } = req.body;
  if (!monto || !moneda || !metodo_pago || !categoria_egreso) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'monto, moneda, metodo_pago, categoria_egreso requeridos' } });
  }
  // Validar límite para VENTAS
  if (!req.user.roles.includes('ADMIN')) {
    const limite = Number(req.db.prepare("SELECT valor FROM configuracion WHERE clave = 'limite_egreso_ventas_usd'").get()?.valor || 20);
    const montoUsd = moneda === 'USD' ? monto : 0; // simplificado
    if (montoUsd > limite) return res.status(403).json({ error: { code: 'OVER_LIMIT', message: `Egreso excede límite VENTAS (USD ${limite}). Requiere ADMIN.` } });
  }
  const caja = req.db.prepare("SELECT * FROM caja_diaria WHERE estado = 'ABIERTA' ORDER BY fecha_apertura DESC LIMIT 1").get();
  if (!caja) return res.status(422).json({ error: { code: 'NO_CAJA_OPEN' } });

  const tx = req.db.transaction(() => {
    const result = req.db.prepare(`INSERT INTO pagos_movimientos (tipo, referencia_tipo, referencia_id, monto_usd, categoria_egreso, usuario_id, nota, client_request_id)
                                    VALUES ('EGRESO', 'caja', ?, ?, ?, ?, ?, ?)`)
      .run(caja.id, moneda === 'USD' ? -round2(monto) : 0, categoria_egreso, req.user.id, nota || null, req.clientRequestId);
    req.db.prepare(`INSERT INTO caja_movimientos (caja_diaria_id, pagos_movimiento_id, metodo_pago, moneda, monto, tipo_movimiento, usuario_id, nota)
                    VALUES (?, ?, ?, ?, ?, 'EGRESO', ?, ?)`)
      .run(caja.id, result.lastInsertRowid, metodo_pago, moneda, -round2(monto), req.user.id, `${categoria_egreso}: ${nota || ''}`);
    return result.lastInsertRowid;
  });
  tx();
  logAudit({ usuario_id: req.user.id, accion: 'egreso', objeto_tipo: 'caja', objeto_id: caja.id, payload_nuevo: { monto, moneda, categoria_egreso }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

// GET /api/caja/movimientos
router.get('/movimientos', (req, res) => {
  const caja = req.db.prepare("SELECT * FROM caja_diaria WHERE estado = 'ABIERTA' ORDER BY fecha_apertura DESC LIMIT 1").get();
  if (!caja) return res.json({ data: [] });
  const rows = req.db.prepare(`SELECT cm.*, u.username FROM caja_movimientos cm LEFT JOIN usuarios u ON u.id = cm.usuario_id WHERE cm.caja_diaria_id = ? ORDER BY cm.fecha_hora DESC LIMIT 200`).all(caja.id);
  res.json({ data: rows });
});

export default router;
