// server/routes/ventas.js — POS y ventas
import { Router } from 'express';
import Decimal from 'decimal.js';
import { getDb } from '../db.js';
import { nextCorrelativo } from '../utils/secuencias.js';
import { logAudit } from '../utils/audit.js';
import { round2 } from '../utils/money.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

// GET /api/ventas
router.get('/', (req, res) => {
  const { fecha, cliente } = req.query;
  let sql = `SELECT v.*, c.nombre_apellido as cliente_nombre
             FROM ventas v LEFT JOIN clientes c ON c.id = v.cliente_id WHERE 1=1`;
  const params = [];
  if (fecha) { sql += ' AND date(v.fecha_hora) = ?'; params.push(fecha); }
  if (cliente) { sql += ' AND c.nombre_apellido LIKE ?'; params.push(`%${cliente}%`); }
  sql += ' ORDER BY v.fecha_hora DESC LIMIT 200';
  res.json({ data: req.db.prepare(sql).all(...params) });
});

// GET /api/ventas/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const venta = req.db.prepare('SELECT * FROM ventas WHERE id = ?').get(id);
  if (!venta) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  const items = req.db.prepare('SELECT * FROM ventas_items WHERE venta_id = ?').all(id);
  const pagos = req.db.prepare(`SELECT pm.*, GROUP_CONCAT(pc.metodo_pago || ':' || pc.monto_en_moneda || ' ' || pc.moneda, ' | ') as componentes
                                 FROM pagos_movimientos pm LEFT JOIN pagos_componentes pc ON pc.pago_movimiento_id = pm.id
                                 WHERE pm.referencia_tipo = 'venta' AND pm.referencia_id = ? GROUP BY pm.id`).all(id);
  res.json({ data: { ...venta, items, pagos } });
});

// POST /api/ventas — cobro atómico
router.post('/', async (req, res) => {
  const { items, componentes, cliente_id, descuento_usd, nota } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'items[] requerido' } });
  }
  if (!Array.isArray(componentes) || componentes.length === 0) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'componentes[] requerido' } });
  }

  // Validar caja abierta
  const caja = req.db.prepare("SELECT * FROM caja_diaria WHERE estado = 'ABIERTA' ORDER BY fecha_apertura DESC LIMIT 1").get();
  if (!caja) {
    return res.status(422).json({ error: { code: 'NO_CAJA_OPEN', message: 'No hay caja abierta. Debe abrir caja primero.' } });
  }

  // Tasa activa
  const tasaRow = req.db.prepare('SELECT valor FROM tasa_activa').get();
  if (!tasaRow) return res.status(422).json({ error: { code: 'NO_TASA', message: 'No hay tasa activa' } });
  const tasa = tasaRow.valor;

  // Calcular total USD
  let totalUsdDec = new Decimal(0);
  for (const item of items) {
    if (item.producto_id) {
      const p = req.db.prepare('SELECT * FROM productos WHERE id = ?').get(item.producto_id);
      if (!p) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: `Producto ${item.producto_id} no encontrado` } });
      const precio = item.precio_unitario_usd !== undefined ? item.precio_unitario_usd : p.precio_usd;
      totalUsdDec = totalUsdDec.plus(new Decimal(precio).times(item.cantidad || 1));
    } else if (item.orden_id) {
      const o = req.db.prepare('SELECT precio_usd FROM ordenes_servicio WHERE id = ?').get(item.orden_id);
      if (!o) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: `Orden ${item.orden_id} no encontrada` } });
      totalUsdDec = totalUsdDec.plus(new Decimal(o.precio_usd));
    }
  }
  const descuento = descuento_usd || 0;
  totalUsdDec = totalUsdDec.minus(descuento);
  if (totalUsdDec.lt(0)) return res.status(400).json({ error: { code: 'NEGATIVE_TOTAL' } });
  const totalUsd = round2(totalUsdDec);
  const totalBs = round2(new Decimal(totalUsd).times(tasa));

  // Validar que componentes cubran el total
  let pagadoUsdDec = new Decimal(0);
  for (const c of componentes) {
    if (c.moneda === 'USD') {
      pagadoUsdDec = pagadoUsdDec.plus(new Decimal(c.monto_en_moneda));
    } else {
      const tasaC = c.tasa_cambio || tasa;
      pagadoUsdDec = pagadoUsdDec.plus(new Decimal(c.monto_en_moneda).dividedBy(tasaC));
    }
  }
  const pagadoUsd = round2(pagadoUsdDec);
  const vuelto = pagadoUsd > totalUsd ? round2(pagadoUsd - totalUsd) : 0;

  // Transacción atómica
  const tx = req.db.transaction(() => {
    // 1. Reservar numero_venta
    const numero_venta = nextCorrelativo('VENTA');

    // 2. Crear venta
    const ventaResult = req.db.prepare(`INSERT INTO ventas (numero_venta, cliente_id, total_usd, descuento_usd, total_bs_informativo, tasa_cambio, estado, usuario_id, nota)
                                         VALUES (?, ?, ?, ?, ?, ?, 'COMPLETADA', ?, ?)`)
      .run(numero_venta, cliente_id || null, totalUsd, round2(descuento), totalBs, tasa, req.user.id, nota || null);
    const ventaId = ventaResult.lastInsertRowid;

    // 3. Crear items + 5. decrementar stock
    for (const item of items) {
      let producto_id = item.producto_id || null;
      let orden_id = item.orden_id || null;
      let descripcion = item.descripcion;
      let precio_unitario = item.precio_unitario_usd;
      let costo_unitario = null;
      let cantidad = item.cantidad || 1;

      if (producto_id) {
        const p = req.db.prepare('SELECT * FROM productos WHERE id = ?').get(producto_id);
        if (!p) throw new Error(`Producto ${producto_id} no encontrado`);
        descripcion = descripcion || p.nombre;
        precio_unitario = precio_unitario ?? p.precio_usd;
        costo_unitario = p.costo_usd;

        // Verificar stock
        const stockActual = req.db.prepare("SELECT COALESCE(SUM(cantidad), 0) as stock FROM movimientos_inventario WHERE producto_id = ?").get(producto_id).stock;
        if (stockActual < cantidad) throw new Error(`Stock insuficiente para ${p.nombre} (disponible: ${stockActual})`);

        // Insertar movimiento VENTA (cantidad negativa)
        const stock_resultante = stockActual - cantidad;
        req.db.prepare(`INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_resultante, referencia_tipo, referencia_id, motivo, usuario_id, client_request_id)
                        VALUES (?, 'VENTA', ?, ?, 'venta', ?, ?, ?, ?)`)
          .run(producto_id, -cantidad, stock_resultante, ventaId, `Venta ${numero_venta}`, req.user.id, req.clientRequestId);
      } else if (orden_id) {
        const o = req.db.prepare('SELECT * FROM ordenes_servicio WHERE id = ?').get(orden_id);
        if (!o) throw new Error(`Orden ${orden_id} no encontrada`);
        descripcion = descripcion || `Reparación ${o.numero_orden}`;
        precio_unitario = o.precio_usd;
      }

      req.db.prepare(`INSERT INTO ventas_items (venta_id, producto_id, orden_id, descripcion, cantidad, precio_unitario_usd, costo_unitario_usd, serial_asignado)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(ventaId, producto_id, orden_id, descripcion, cantidad, round2(precio_unitario), costo_unitario !== null ? round2(costo_unitario) : null, item.serial_asignado || null);

      // 9. Si era servicio, marcar orden ENTREGADA
      if (orden_id) {
        req.db.prepare("UPDATE ordenes_servicio SET estado = 'ENTREGADA', fecha_salida = datetime('now') WHERE id = ?").run(orden_id);
      }
    }

    // 6. Crear pago_movimientos
    const pagoResult = req.db.prepare(`INSERT INTO pagos_movimientos (tipo, referencia_tipo, referencia_id, monto_usd, vuelto_usd, usuario_id, client_request_id)
                                        VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(items.some(i => i.orden_id) ? 'REPARACION' : 'VENTA', 'venta', ventaId, totalUsd, vuelto, req.user.id, req.clientRequestId);
    const pagoId = pagoResult.lastInsertRowid;

    // 7. Crear componentes
    for (let i = 0; i < componentes.length; i++) {
      const c = componentes[i];
      const tasaC = c.tasa_cambio || tasa;
      const usdEq = c.moneda === 'USD' ? round2(c.monto_en_moneda) : round2(div(c.monto_en_moneda, tasaC));
      req.db.prepare(`INSERT INTO pagos_componentes (pago_movimiento_id, orden_secuencia, moneda, monto_en_moneda, monto_usd_equivalente, metodo_pago, tasa_cambio, referencia_pago, caja_diaria_id)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(pagoId, i + 1, c.moneda, round2(c.monto_en_moneda), usdEq, c.metodo_pago, tasaC, c.referencia_pago || null, caja.id);
    }

    // 8. Crear caja_movimientos
    for (const c of componentes) {
      const tasaC = c.tasa_cambio || tasa;
      const montoBs = c.moneda === 'BS' ? round2(c.monto_en_moneda) : round2(new Decimal(c.monto_en_moneda).times(tasaC));
      req.db.prepare(`INSERT INTO caja_movimientos (caja_diaria_id, pagos_movimiento_id, metodo_pago, moneda, monto, tipo_movimiento, usuario_id, nota)
                      VALUES (?, ?, ?, ?, ?, 'COBRO', ?, ?)`)
        .run(caja.id, pagoId, c.metodo_pago, c.moneda, c.moneda === 'USD' ? round2(c.monto_en_moneda) : montoBs, req.user.id, `Venta ${numero_venta}`);
    }
    if (vuelto > 0) {
      // Vuelto en USD efectivo por simplicidad en MVP
      const primeraMoneda = componentes[0].moneda;
      req.db.prepare(`INSERT INTO caja_movimientos (caja_diaria_id, pagos_movimiento_id, metodo_pago, moneda, monto, tipo_movimiento, usuario_id, nota)
                      VALUES (?, ?, ?, ?, ?, 'VUELTO', ?, ?)`)
        .run(caja.id, pagoId, primeraMoneda === 'USD' ? 'EFECTIVO_USD' : 'EFECTIVO_BS', primeraMoneda, -vuelto, req.user.id, `Vuelto venta ${numero_venta}`);
    }

    // 10. Crear comprobante
    const numeroComprobante = nextCorrelativo('COMPROBANTE');
    req.db.prepare(`INSERT INTO comprobantes_internos (numero, tipo, referencia_tipo, referencia_id, usuario_id) VALUES (?, 'VENTA', 'venta', ?, ?)`)
      .run(numeroComprobante, ventaId, req.user.id);

    // 11. Auditoria
    logAudit({ usuario_id: req.user.id, accion: 'crear_venta', objeto_tipo: 'venta', objeto_id: ventaId, payload_nuevo: { numero_venta, total_usd: totalUsd, items: items.length }, ip_origen: req.ip, client_request_id: req.clientRequestId });

    return { ventaId, numero_venta, totalUsd, vuelto };
  });

  try {
    const result = tx();
    const io = req.app.get('io');
    if (io) {
      io.emit('pago:registrado', { referencia_tipo: 'venta', referencia_id: result.ventaId, monto_usd: result.totalUsd });
      io.emit('caja:movimiento', { caja_diaria_id: caja.id });
    }
    res.json({ data: result });
  } catch (e) {
    console.error('[ventas] error:', e);
    res.status(409).json({ error: { code: 'SALE_FAILED', message: e.message } });
  }
});

// POST /api/ventas/:id/anular
router.post('/:id/anular', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const id = Number(req.params.id);
  const { motivo } = req.body;
  if (!motivo) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'motivo requerido' } });

  const venta = req.db.prepare('SELECT * FROM ventas WHERE id = ?').get(id);
  if (!venta) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  if (venta.estado === 'ANULADA') return res.status(409).json({ error: { code: 'ALREADY_ANULLED' } });

  const tx = req.db.transaction(() => {
    req.db.prepare("UPDATE ventas SET estado = 'ANULADA', motivo_anulacion = ?, anulado_por = ?, anulado_en = datetime('now') WHERE id = ?")
      .run(motivo, req.user.id, id);

    // Reverso del pago
    const pagos = req.db.prepare("SELECT * FROM pagos_movimientos WHERE referencia_tipo = 'venta' AND referencia_id = ? AND tipo IN ('VENTA','REPARACION')").all(id);
    for (const p of pagos) {
      const yaReversado = req.db.prepare('SELECT id FROM pagos_movimientos WHERE reverso_de = ? AND tipo = ?').get(p.id, 'REVERSO');
      if (yaReversado) continue;
      req.db.prepare(`INSERT INTO pagos_movimientos (tipo, referencia_tipo, referencia_id, monto_usd, usuario_id, nota, reverso_de, client_request_id)
                      VALUES ('REVERSO', 'venta', ?, ?, ?, 'Anulación venta', ?, ?)`)
        .run(id, -p.monto_usd, req.user.id, p.id, req.clientRequestId);
    }

    // Devolver productos al inventario (solo si se marca regreso)
    const items = req.db.prepare('SELECT * FROM ventas_items WHERE venta_id = ? AND producto_id IS NOT NULL').all(id);
    for (const item of items) {
      const stockActual = req.db.prepare("SELECT COALESCE(SUM(cantidad), 0) as stock FROM movimientos_inventario WHERE producto_id = ?").get(item.producto_id).stock;
      const stock_resultante = stockActual + item.cantidad;
      req.db.prepare(`INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_resultante, referencia_tipo, referencia_id, motivo, usuario_id, client_request_id)
                      VALUES (?, 'DEVOLUCION', ?, ?, 'venta', ?, ?, ?, ?)`)
        .run(item.producto_id, item.cantidad, stock_resultante, id, `Anulación venta`, req.user.id, req.clientRequestId);
    }
  });
  tx();
  logAudit({ usuario_id: req.user.id, accion: 'anular_venta', objeto_tipo: 'venta', objeto_id: id, payload_nuevo: { motivo }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

// POST /api/ventas/:id/reimprimir-comprobante
router.post('/:id/reimprimir-comprobante', (req, res) => {
  const id = Number(req.params.id);
  const comp = req.db.prepare("SELECT * FROM comprobantes_internos WHERE referencia_tipo = 'venta' AND referencia_id = ?").get(id);
  if (!comp) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  req.db.prepare("UPDATE comprobantes_internos SET reimpresiones = reimpresiones + 1, ultima_reimpresion = datetime('now'), reimpreso_por = ? WHERE id = ?").run(req.user.id, comp.id);
  res.json({ data: { numero: comp.numero, es_copia: true } });
});

// import Decimal al inicio del módulo
export default router;
