// server/routes/ordenes.js
import { Router } from 'express';
import { getDb } from '../db.js';
import { nextCorrelativo } from '../utils/secuencias.js';
import { logAudit } from '../utils/audit.js';
import { round2 } from '../utils/money.js';

const router = Router();
router.use((req, res, next) => { req.db = getDb(); next(); });

const TRANSICIONES = {
  'RECIBIDA': ['EN_REVISION', 'ANULADA'],
  'EN_REVISION': ['PENDIENTE_APROBACION', 'EN_REPARACION', 'NO_REPARADA', 'ANULADA'],
  'PENDIENTE_APROBACION': ['EN_REPARACION', 'NO_REPARADA', 'ANULADA'],
  'EN_REPARACION': ['LISTA', 'NO_REPARADA', 'ANULADA'],
  'LISTA': ['ENTREGADA', 'ANULADA'],
  'NO_REPARADA': ['ENTREGADA', 'ANULADA'],
};

// GET /api/ordenes?estado=&cliente=
router.get('/', (req, res) => {
  const { estado, cliente } = req.query;
  let sql = `SELECT o.*, c.nombre_apellido as cliente_nombre, c.cedula as cliente_cedula, c.telefono as cliente_telefono
             FROM ordenes_servicio o LEFT JOIN clientes c ON c.id = o.cliente_id WHERE 1=1`;
  const params = [];
  if (estado) { sql += ' AND o.estado = ?'; params.push(estado); }
  if (cliente) { sql += ' AND (c.nombre_apellido LIKE ? OR c.cedula LIKE ? OR o.numero_orden LIKE ?)'; params.push(`%${cliente}%`, `%${cliente}%`, `%${cliente}%`); }
  sql += ' ORDER BY o.fecha_entrada DESC LIMIT 200';
  const rows = req.db.prepare(sql).all(...params);
  res.json({ data: rows });
});

// GET /api/ordenes/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const orden = req.db.prepare(`SELECT o.*, c.nombre_apellido as cliente_nombre, c.cedula as cliente_cedula, c.telefono as cliente_telefono, c.nacionalidad as cliente_nacionalidad
                                 FROM ordenes_servicio o LEFT JOIN clientes c ON c.id = o.cliente_id WHERE o.id = ?`).get(id);
  if (!orden) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  const repuestos = req.db.prepare(`SELECT orr.*, p.nombre as producto_nombre FROM ordenes_repuestos orr LEFT JOIN productos p ON p.id = orr.producto_id WHERE orr.orden_id = ?`).all(id);
  const pagos = req.db.prepare(`SELECT pm.*, GROUP_CONCAT(pc.metodo_pago || ':' || pc.monto_en_moneda || ' ' || pc.moneda, ' | ') as componentes
                                 FROM pagos_movimientos pm LEFT JOIN pagos_componentes pc ON pc.pago_movimiento_id = pm.id
                                 WHERE pm.referencia_tipo = 'orden' AND pm.referencia_id = ?
                                 GROUP BY pm.id ORDER BY pm.fecha_hora`).all(id);
  const saldo = req.db.prepare('SELECT saldo_pendiente_usd FROM ordenes_saldo WHERE orden_id = ?').get(id);
  res.json({ data: { ...orden, repuestos, pagos, saldo_pendiente_usd: saldo?.saldo_pendiente_usd ?? orden.precio_usd } });
});

// POST /api/ordenes
router.post('/', (req, res) => {
  const { cliente_id, equipo_modelo, color, serial, falla_reportada, ingreso_mojado, tiene_golpes, pantalla_danada, otras_condiciones, accesorios, precio_inicial_usd, precio_usd } = req.body;
  if (!cliente_id || !equipo_modelo || !falla_reportada) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'cliente_id, equipo_modelo, falla_reportada requeridos' } });
  }
  const precioInicial = round2(precio_inicial_usd ?? 5.0);
  const precioFinal = round2(precio_usd ?? precioInicial);

  const tx = req.db.transaction(() => {
    const numero_orden = nextCorrelativo('ORDEN');
    const result = req.db.prepare(`INSERT INTO ordenes_servicio
      (numero_orden, cliente_id, equipo_modelo, color, serial, falla_reportada, ingreso_mojado, tiene_golpes, pantalla_danada, otras_condiciones, accesorios, precio_inicial_usd, precio_usd, estado, usuario_receptor_id, creado_por)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECIBIDA', ?, ?)`)
      .run(numero_orden, Number(cliente_id), equipo_modelo, color || null, serial || null, falla_reportada,
           ingreso_mojado ? 1 : 0, tiene_golpes ? 1 : 0, pantalla_danada ? 1 : 0, otras_condiciones || null, accesorios || null,
           precioInicial, precioFinal, req.user.id, req.user.id);
    return { id: result.lastInsertRowid, numero_orden };
  });

  try {
    const { id, numero_orden } = tx();
    logAudit({ usuario_id: req.user.id, accion: 'crear_orden', objeto_tipo: 'orden', objeto_id: id, payload_nuevo: { numero_orden, cliente_id, equipo_modelo }, ip_origen: req.ip, client_request_id: req.clientRequestId });
    const io = req.app.get('io');
    if (io) io.emit('orden:creada', { orden_id: id, numero_orden, estado: 'RECIBIDA' });
    res.json({ data: { id, numero_orden, estado: 'RECIBIDA' } });
  } catch (e) {
    res.status(500).json({ error: { code: 'INTERNAL', message: e.message } });
  }
});

// PATCH /api/ordenes/:id
router.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const orden = req.db.prepare('SELECT * FROM ordenes_servicio WHERE id = ?').get(id);
  if (!orden) return res.status(404).json({ error: { code: 'NOT_FOUND' } });

  const { estado, trabajo_realizado, precio_usd, diagnostico, motivo_no_reparada, cotizacion_usd, detalle_cotizacion, aprobacion_tipo, aprobacion_nota, es_cambio_pantalla, fecha_colocacion_pantalla, incluye_vidrio_templado, usuario_tecnico_id, motivo_excepcion_entrega, fecha_limite_pago } = req.body;

  // Validar transición
  if (estado && estado !== orden.estado) {
    if (!TRANSICIONES[orden.estado]?.includes(estado)) {
      return res.status(409).json({ error: { code: 'INVALID_TRANSITION', message: `Transición no permitida: ${orden.estado} → ${estado}` } });
    }
    // Permisos por estado destino
    if (['EN_REVISION', 'PENDIENTE_APROBACION', 'EN_REPARACION', 'LISTA', 'NO_REPARADA'].includes(estado) && !req.user.roles.some(r => ['ADMIN', 'TECNICO'].includes(r))) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo TECNICO/ADMIN puede cambiar a ese estado' } });
    }
    if (estado === 'ANULADA' && !req.user.roles.includes('ADMIN')) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN puede anular' } });
    }
  }

  // Si precio cambia, registrar en historial
  const tx = req.db.transaction(() => {
    if (precio_usd !== undefined && Number(precio_usd) !== orden.precio_usd) {
      req.db.prepare('INSERT INTO ordenes_historial_precios (orden_id, precio_usd, motivo, usuario_id) VALUES (?, ?, ?, ?)').run(id, round2(precio_usd), 'Actualización', req.user.id);
    }
    const fechaListo = estado === 'LISTA' ? new Date().toISOString().replace('T',' ').replace('Z','').slice(0,19) : (estado === 'ENTREGADA' ? orden.fecha_listo : null);
    const fechaSalida = estado === 'ENTREGADA' ? new Date().toISOString().replace('T',' ').replace('Z','').slice(0,19) : orden.fecha_salida;

    req.db.prepare(`UPDATE ordenes_servicio SET
      estado = COALESCE(?, estado),
      trabajo_realizado = COALESCE(?, trabajo_realizado),
      precio_usd = COALESCE(?, precio_usd),
      diagnostico = COALESCE(?, diagnostico),
      motivo_no_reparada = COALESCE(?, motivo_no_reparada),
      cotizacion_usd = COALESCE(?, cotizacion_usd),
      detalle_cotizacion = COALESCE(?, detalle_cotizacion),
      aprobacion_tipo = COALESCE(?, aprobacion_tipo),
      aprobacion_nota = COALESCE(?, aprobacion_nota),
      aprobacion_usuario_id = CASE WHEN ? IS NOT NULL THEN ? ELSE aprobacion_usuario_id END,
      aprobacion_fecha = CASE WHEN ? IS NOT NULL THEN datetime('now') ELSE aprobacion_fecha END,
      es_cambio_pantalla = COALESCE(?, es_cambio_pantalla),
      fecha_colocacion_pantalla = COALESCE(?, fecha_colocacion_pantalla),
      incluye_vidrio_templado = COALESCE(?, incluye_vidrio_templado),
      usuario_tecnico_id = COALESCE(?, usuario_tecnico_id),
      motivo_excepcion_entrega = COALESCE(?, motivo_excepcion_entrega),
      fecha_limite_pago = COALESCE(?, fecha_limite_pago),
      fecha_listo = COALESCE(?, fecha_listo),
      fecha_salida = COALESCE(?, fecha_salida)
      WHERE id = ?`)
      .run(
        estado || null, trabajo_realizado || null, precio_usd !== undefined ? round2(precio_usd) : null, diagnostico || null,
        motivo_no_reparada || null, cotizacion_usd !== undefined ? round2(cotizacion_usd) : null, detalle_cotizacion || null,
        aprobacion_tipo || null, aprobacion_nota || null,
        aprobacion_tipo || null, req.user.id,
        aprobacion_tipo || null,
        es_cambio_pantalla === undefined ? null : (es_cambio_pantalla ? 1 : 0),
        fecha_colocacion_pantalla || null,
        incluye_vidrio_templado === undefined ? null : (incluye_vidrio_templado ? 1 : 0),
        usuario_tecnico_id || null,
        motivo_excepcion_entrega || null,
        fecha_limite_pago || null,
        fechaListo,
        fechaSalida,
        id
      );
  });

  try {
    tx();
    logAudit({ usuario_id: req.user.id, accion: 'actualizar_orden', objeto_tipo: 'orden', objeto_id: id, payload_nuevo: req.body, ip_origen: req.ip, client_request_id: req.clientRequestId });
    const io = req.app.get('io');
    if (io && estado && estado !== orden.estado) io.emit('orden:estado-actualizado', { orden_id: id, estado_anterior: orden.estado, estado_nuevo: estado });
    if (io && precio_usd !== undefined) io.emit('orden:precio-actualizado', { orden_id: id, precio_nuevo: precio_usd });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: { code: 'INTERNAL', message: e.message } });
  }
});

// POST /api/ordenes/:id/repuestos
router.post('/:id/repuestos', (req, res) => {
  const id = Number(req.params.id);
  const { producto_id, cantidad } = req.body;
  if (!producto_id || !Number.isInteger(cantidad) || cantidad <= 0) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'producto_id y cantidad (entero >0) requeridos' } });
  }
  const tx = req.db.transaction(() => {
    const producto = req.db.prepare('SELECT * FROM productos WHERE id = ?').get(producto_id);
    if (!producto) throw new Error('Producto no encontrado');
    const stockActual = req.db.prepare("SELECT COALESCE(SUM(cantidad), 0) as stock FROM movimientos_inventario WHERE producto_id = ?").get(producto_id).stock;
    if (stockActual < cantidad) throw new Error(`Stock insuficiente (disponible: ${stockActual})`);

    // Insertar repuesto (sin costo visible para técnico)
    const result = req.db.prepare('INSERT INTO ordenes_repuestos (orden_id, producto_id, cantidad, costo_unitario_usd, usuario_id) VALUES (?, ?, ?, ?, ?)')
      .run(id, producto_id, cantidad, producto.costo_usd, req.user.id);

    // Decrementar stock con movimiento CONSUMO_TALLER
    const stock_resultante = stockActual - cantidad;
    req.db.prepare(`INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_resultante, referencia_tipo, referencia_id, motivo, usuario_id, client_request_id)
                    VALUES (?, 'CONSUMO_TALLER', ?, ?, 'orden', ?, ?, ?, ?)`)
      .run(producto_id, -cantidad, stock_resultante, id, `Consumo orden #${req.db.prepare('SELECT numero_orden FROM ordenes_servicio WHERE id = ?').get(id).numero_orden}`, req.user.id, req.clientRequestId);
    return stock_resultante;
  });
  try {
    const stock_resultante = tx();
    const io = req.app.get('io');
    if (io) io.emit('inventario:movimiento', { producto_id, stock_resultante });
    res.json({ data: { stock_resultante } });
  } catch (e) {
    res.status(409).json({ error: { code: 'STOCK_INSUFFICIENT', message: e.message } });
  }
});

// POST /api/ordenes/:id/aviso-whatsapp
router.post('/:id/aviso-whatsapp', (req, res) => {
  const id = Number(req.params.id);
  req.db.prepare("UPDATE ordenes_servicio SET aviso_iniciado_en = datetime('now') WHERE id = ?").run(id);
  logAudit({ usuario_id: req.user.id, accion: 'aviso_whatsapp', objeto_tipo: 'orden', objeto_id: id, ip_origen: req.ip, client_request_id: req.clientRequestId });
  res.json({ ok: true });
});

// POST /api/ordenes/:id/cliente-avisado
router.post('/:id/cliente-avisado', (req, res) => {
  const id = Number(req.params.id);
  req.db.prepare("UPDATE ordenes_servicio SET cliente_avisado_en = datetime('now') WHERE id = ?").run(id);
  res.json({ ok: true });
});

// POST /api/ordenes/:id/anular
router.post('/:id/anular', (req, res) => {
  if (!req.user.roles.includes('ADMIN')) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Solo ADMIN' } });
  const id = Number(req.params.id);
  const { motivo } = req.body;
  if (!motivo) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'motivo requerido' } });

  const orden = req.db.prepare('SELECT * FROM ordenes_servicio WHERE id = ?').get(id);
  if (!orden) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  if (orden.estado === 'ANULADA') return res.status(409).json({ error: { code: 'ALREADY_ANULLED' } });
  if (orden.estado === 'ENTREGADA') return res.status(409).json({ error: { code: 'CANNOT_ANULL_DELIVERED', message: 'Use devolución vinculada' } });

  const tx = req.db.transaction(() => {
    req.db.prepare("UPDATE ordenes_servicio SET estado = 'ANULADA', motivo_anulacion = ?, anulado_por = ?, anulado_en = datetime('now') WHERE id = ?")
      .run(motivo, req.user.id, id);

    // Reverso de abonos
    const abonos = req.db.prepare("SELECT * FROM pagos_movimientos WHERE referencia_tipo = 'orden' AND referencia_id = ? AND tipo IN ('REPARACION','ABONO')").all(id);
    for (const abono of abonos) {
      // Verificar que no tenga ya reverso
      const yaReversado = req.db.prepare('SELECT id FROM pagos_movimientos WHERE reverso_de = ? AND tipo = ?').get(abono.id, 'REVERSO');
      if (yaReversado) continue;
      req.db.prepare(`INSERT INTO pagos_movimientos (tipo, referencia_tipo, referencia_id, monto_usd, usuario_id, nota, reverso_de, client_request_id)
                      VALUES ('REVERSO', 'orden', ?, ?, ?, 'Anulación orden', ?, ?)`)
        .run(id, -abono.monto_usd, req.user.id, abono.id, req.clientRequestId);
    }
  });
  tx();
  logAudit({ usuario_id: req.user.id, accion: 'anular_orden', objeto_tipo: 'orden', objeto_id: id, payload_nuevo: { motivo }, ip_origen: req.ip, client_request_id: req.clientRequestId });
  const io = req.app.get('io');
  if (io) io.emit('orden:estado-actualizado', { orden_id: id, estado_anterior: orden.estado, estado_nuevo: 'ANULADA' });
  res.json({ ok: true });
});

export default router;
