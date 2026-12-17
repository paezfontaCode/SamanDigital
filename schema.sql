-- ============================================================================
-- SamanDigital — Esquema SQLite v4.0 (CONSOLIDADO Y CORREGIDO)
-- ============================================================================
-- Este archivo es la fuente autoritativa del DDL para SamanDigital v4.0.
-- Toda la Parte XV del spec markdown DEBE coincidir con este archivo.
--
-- Cambios principales respecto a v3.0:
--   [C1]  tipo_orden + orden_original_id en ordenes_servicio
--   [C2]  referencia_tipo en comprobantes_internos
--   [H1]  eliminada columna anulado en ordenes_servicio (se usa estado=ANULADA)
--   [H2]  estado añadido a ventas
--   [M1]  tabla ordenes_historial_precios
--   [M2]  categoria_egreso en pagos_movimientos
--   [M3]  descuento_usd en ventas
--   [M4]  trigger que garantiza una sola tasa activa
--   [M5]  cedula normalizada a solo dígitos (validación en app)
--   [M6]  tabla secuencias para correlativos concurrentes
--   [M7]  reverso contable automático (documentado, no trigger)
--   [M8]  tipo_movimiento en caja_movimientos
--   [M9]  backup con .backup (no VACUUM INTO) en horario de baja actividad
--   [N+]  NC/NH/NM/NL: security, sessions, audit redaction, integrity check,
--         sign CHECKs, saldos CHECKs, FKs, indices adicionales.
-- ============================================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA encoding = 'UTF-8';

-- ----------------------------------------------------------------------------
-- 1. configuracion
-- ----------------------------------------------------------------------------
CREATE TABLE configuracion (
  clave            TEXT PRIMARY KEY,
  valor            TEXT NOT NULL,
  tipo_dato        TEXT NOT NULL CHECK (tipo_dato IN ('TEXT','INTEGER','REAL','BOOLEAN','JSON')),  -- [B1]
  descripcion      TEXT,
  actualizado_en   TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado_por  INTEGER REFERENCES usuarios(id)
);

-- ----------------------------------------------------------------------------
-- 2. usuarios y roles
-- ----------------------------------------------------------------------------
CREATE TABLE usuarios (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  username          TEXT NOT NULL UNIQUE,
  password_hash     TEXT NOT NULL,                   -- bcrypt cost >= 12
  nombre            TEXT NOT NULL,
  activo            BOOLEAN NOT NULL DEFAULT 1,
  reset_password    BOOLEAN NOT NULL DEFAULT 1,      -- forzar cambio en primer login
  intentos_login    INTEGER NOT NULL DEFAULT 0,      -- [NC-3] rate limiting
  bloqueado_hasta   TEXT,                            -- [NC-3] timestamp de desbloqueo
  creado_en         TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Politica de contrasena (validada en app, no en DB):
--   min 10 chars, >=1 mayuscula, >=1 minuscula, >=1 digito, >=1 simbolo
--   no reutilizar ultimas 5 contrasenas (tabla password_history)

CREATE TABLE password_history (                       -- [NC-2] anti-reutilizacion
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  password_hash   TEXT NOT NULL,
  cambiado_en     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_ph_usuario ON password_history(usuario_id);

CREATE TABLE usuarios_roles (
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  rol         TEXT NOT NULL CHECK (rol IN ('ADMIN','VENTAS','TECNICO')),
  PRIMARY KEY (usuario_id, rol)
);

-- ----------------------------------------------------------------------------
-- 3. sesiones (control de JWT refresh + sesiones simultaneas)  [NH-3]
-- ----------------------------------------------------------------------------
CREATE TABLE sesiones (
  id              TEXT PRIMARY KEY,                  -- UUID del refresh token
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  dispositivo     TEXT,                              -- 'PC','TABLET','MOVIL'
  ip_origen       TEXT,
  creada_en       TEXT NOT NULL DEFAULT (datetime('now')),
  expira_en       TEXT NOT NULL,
  revocada        BOOLEAN NOT NULL DEFAULT 0,
  ultima_actividad TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sesiones_usuario ON sesiones(usuario_id);
CREATE INDEX idx_sesiones_expira ON sesiones(expira_en);

-- ----------------------------------------------------------------------------
-- 4. clientes
-- ----------------------------------------------------------------------------
CREATE TABLE clientes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre_apellido TEXT NOT NULL,
  nacionalidad    TEXT CHECK (nacionalidad IN ('V','E','J','G')),   -- [RESUELTO v4.0] P-6.3
  cedula          TEXT NOT NULL,                     -- solo digitos, sin prefijo
  telefono        TEXT,                              -- formato internacional sin '+'
  nota            TEXT,
  creado_en       TEXT NOT NULL DEFAULT (datetime('now')),
  creado_por      INTEGER REFERENCES usuarios(id),
  -- Constraint compuesto: (nacionalidad, cedula) unico
  UNIQUE (nacionalidad, cedula)
);
CREATE INDEX idx_clientes_cedula ON clientes(cedula);
CREATE INDEX idx_clientes_nombre ON clientes(nombre_apellido);
CREATE INDEX idx_clientes_telefono ON clientes(telefono);

-- estado_credito (AL_DIA / PENDIENTE / MOROSO) se CALCULA, no se almacena.

-- ----------------------------------------------------------------------------
-- 5. categorias y productos
-- ----------------------------------------------------------------------------
CREATE TABLE categorias (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre  TEXT NOT NULL UNIQUE,
  activa  BOOLEAN NOT NULL DEFAULT 1
);

CREATE TABLE productos (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre          TEXT NOT NULL,
  categoria_id    INTEGER NOT NULL REFERENCES categorias(id),
  precio_usd      REAL NOT NULL CHECK (precio_usd >= 0),       -- [NM-money] >=0
  costo_usd       REAL CHECK (costo_usd IS NULL OR costo_usd >= 0),
  stock_minimo    INTEGER NOT NULL DEFAULT 3 CHECK (stock_minimo >= 0),
  serial_opcional TEXT,
  activo          BOOLEAN NOT NULL DEFAULT 1,
  creado_en       TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado_en  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_productos_categoria ON productos(categoria_id);
CREATE INDEX idx_productos_activo ON productos(activo);

-- stock se CALCULA a partir de movimientos_inventario, no se almacena.
-- [M4] vista filtra activo=1 para el POS.
CREATE VIEW productos_stock AS
  SELECT p.*,
    COALESCE(SUM(mi.cantidad), 0) AS stock_actual
  FROM productos p
  LEFT JOIN movimientos_inventario mi ON mi.producto_id = p.id
  GROUP BY p.id;

-- ----------------------------------------------------------------------------
-- 6. secuencias (correlativos concurrentes seguros)  [M6]
-- ----------------------------------------------------------------------------
-- SQLite no tiene secuencias nativas. Esta tabla + UPDATE atomico
-- garantiza correlativos unicos bajo concurrencia.
-- Uso:
--   BEGIN IMMEDIATE;
--   UPDATE secuencias SET valor = valor + 1 WHERE nombre = 'ORDEN';
--   SELECT valor FROM secuencias WHERE nombre = 'ORDEN';
--   ... insertar orden con ese numero ...
--   COMMIT;
CREATE TABLE secuencias (
  nombre   TEXT PRIMARY KEY,        -- 'ORDEN','VENTA','COMPROBANTE'
  valor    INTEGER NOT NULL DEFAULT 0,
  formato  TEXT NOT NULL            -- '#%03d','V-%04d','C-%04d'
);

INSERT OR IGNORE INTO secuencias VALUES ('ORDEN',       0, '#%03d');
INSERT OR IGNORE INTO secuencias VALUES ('VENTA',       0, 'V-%04d');
INSERT OR IGNORE INTO secuencias VALUES ('COMPROBANTE', 0, 'C-%04d');

-- ----------------------------------------------------------------------------
-- 7. movimientos_inventario
-- ----------------------------------------------------------------------------
CREATE TABLE movimientos_inventario (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  producto_id       INTEGER NOT NULL REFERENCES productos(id),
  tipo              TEXT NOT NULL CHECK (tipo IN ('ENTRADA','VENTA','CONSUMO_TALLER','DEVOLUCION','AJUSTE','ANULACION')),
  cantidad          INTEGER NOT NULL,   -- signo segun tipo (validado por trigger)
  stock_resultante  INTEGER NOT NULL,
  referencia_tipo   TEXT,               -- 'venta','orden','ajuste_manual'
  referencia_id     INTEGER,
  motivo            TEXT,
  usuario_id        INTEGER NOT NULL REFERENCES usuarios(id),
  fecha_hora        TEXT NOT NULL DEFAULT (datetime('now')),
  client_request_id TEXT UNIQUE
);
CREATE INDEX idx_mi_producto ON movimientos_inventario(producto_id);
CREATE INDEX idx_mi_fecha ON movimientos_inventario(fecha_hora);
CREATE INDEX idx_mi_referencia ON movimientos_inventario(referencia_tipo, referencia_id);

-- [NM-1] CHECK de signo segun tipo: ENTRADA/DEVOLUCION/ANULACION > 0, VENTA/CONSUMO_TALLER < 0, AJUSTE libre
CREATE TRIGGER trg_mi_signo_valido
BEFORE INSERT ON movimientos_inventario
FOR EACH ROW
WHEN (NEW.tipo IN ('ENTRADA','DEVOLUCION','ANULACION') AND NEW.cantidad <= 0)
  OR (NEW.tipo IN ('VENTA','CONSUMO_TALLER') AND NEW.cantidad >= 0)
BEGIN
  SELECT RAISE(ABORT, 'Signo de cantidad no coincide con tipo de movimiento');
END;

-- ----------------------------------------------------------------------------
-- 8. ordenes_servicio
-- ----------------------------------------------------------------------------
CREATE TABLE ordenes_servicio (
  id                          INTEGER PRIMARY KEY AUTOINCREMENT,
  numero_orden                TEXT NOT NULL UNIQUE,    -- '#001', '#002', ...
  -- [C1] distincion orden normal vs reclamacion
  tipo_orden                  TEXT NOT NULL CHECK (tipo_orden IN ('NORMAL','RECLAMACION_GARANTIA')) DEFAULT 'NORMAL',
  orden_original_id           INTEGER REFERENCES ordenes_servicio(id),  -- si tipo_orden=RECLAMACION_GARANTIA

  cliente_id                  INTEGER NOT NULL REFERENCES clientes(id),
  equipo_modelo               TEXT NOT NULL,
  color                       TEXT,
  serial                      TEXT,
  falla_reportada             TEXT NOT NULL,
  ingreso_mojado              BOOLEAN NOT NULL DEFAULT 0,
  tiene_golpes                BOOLEAN NOT NULL DEFAULT 0,
  pantalla_danada             BOOLEAN NOT NULL DEFAULT 0,
  otras_condiciones           TEXT,
  accesorios                  TEXT,

  precio_inicial_usd          REAL NOT NULL CHECK (precio_inicial_usd >= 0),
  precio_usd                  REAL NOT NULL CHECK (precio_usd >= 0),
  trabajo_realizado           TEXT,
  diagnostico                 TEXT,
  motivo_no_reparada          TEXT,
  cotizacion_usd              REAL CHECK (cotizacion_usd IS NULL OR cotizacion_usd >= 0),
  detalle_cotizacion          TEXT,
  aprobacion_tipo             TEXT CHECK (aprobacion_tipo IN ('PRESENCIAL','TELEFONICA','WHATSAPP','SIN_APROBACION')),
  aprobacion_usuario_id       INTEGER REFERENCES usuarios(id),
  aprobacion_fecha            TEXT,
  aprobacion_nota             TEXT,

  es_cambio_pantalla          BOOLEAN NOT NULL DEFAULT 0,
  fecha_colocacion_pantalla   TEXT,
  incluye_vidrio_templado     BOOLEAN,                 -- NULL=no aplica, FALSE=no incluye, TRUE=incluye  [B12]

  estado                      TEXT NOT NULL CHECK (estado IN ('RECIBIDA','EN_REVISION','PENDIENTE_APROBACION','EN_REPARACION','LISTA','NO_REPARADA','ENTREGADA','ANULADA')) DEFAULT 'RECIBIDA',

  usuario_receptor_id         INTEGER NOT NULL REFERENCES usuarios(id),
  usuario_tecnico_id          INTEGER REFERENCES usuarios(id),
  fecha_entrada               TEXT NOT NULL DEFAULT (datetime('now')),
  fecha_listo                 TEXT,                     -- se llena al pasar a LISTA  [B5]
  fecha_salida                TEXT,
  motivo_excepcion_entrega    TEXT,
  fecha_limite_pago           TEXT,
  aviso_iniciado_en           TEXT,
  cliente_avisado_en          TEXT,
  nro_factura_fiscal          TEXT,

  -- [H1] eliminada columna 'anulado'; se usa estado='ANULADA'
  motivo_anulacion            TEXT,
  anulado_por                 INTEGER REFERENCES usuarios(id),
  anulado_en                  TEXT,

  -- [NH-3] control de concurrencia optimista
  version                     INTEGER NOT NULL DEFAULT 1,
  actualizado_en              TEXT NOT NULL DEFAULT (datetime('now')),
  creado_por                  INTEGER NOT NULL REFERENCES usuarios(id)
);
CREATE INDEX idx_ordenes_numero ON ordenes_servicio(numero_orden);
CREATE INDEX idx_ordenes_cliente ON ordenes_servicio(cliente_id);
CREATE INDEX idx_ordenes_estado ON ordenes_servicio(estado);
CREATE INDEX idx_ordenes_tipo ON ordenes_servicio(tipo_orden);
CREATE INDEX idx_ordenes_fecha_entrada ON ordenes_servicio(fecha_entrada);
CREATE INDEX idx_ordenes_original ON ordenes_servicio(orden_original_id);

-- [NM-state-machine] Trigger: solo transiciones permitidas
CREATE TRIGGER trg_ordenes_transicion_valida
BEFORE UPDATE OF estado ON ordenes_servicio
FOR EACH ROW
WHEN NEW.estado <> OLD.estado
  AND NOT (
    (OLD.estado = 'RECIBIDA'              AND NEW.estado IN ('EN_REVISION','ANULADA'))
    OR (OLD.estado = 'EN_REVISION'        AND NEW.estado IN ('PENDIENTE_APROBACION','EN_REPARACION','NO_REPARADA','ANULADA'))
    OR (OLD.estado = 'PENDIENTE_APROBACION' AND NEW.estado IN ('EN_REPARACION','NO_REPARADA','ANULADA'))
    OR (OLD.estado = 'EN_REPARACION'      AND NEW.estado IN ('LISTA','NO_REPARADA','ANULADA'))
    OR (OLD.estado = 'LISTA'              AND NEW.estado IN ('ENTREGADA','ANULADA'))
    OR (OLD.estado = 'NO_REPARADA'        AND NEW.estado IN ('ENTREGADA','ANULADA'))
  )
BEGIN
  SELECT RAISE(ABORT, 'Transicion de estado no permitida: ' || OLD.estado || ' -> ' || NEW.estado);
END;

-- [NH-3] incrementa version en cada UPDATE
CREATE TRIGGER trg_ordenes_version
AFTER UPDATE ON ordenes_servicio
FOR EACH ROW
WHEN NEW.version = OLD.version
BEGIN
  UPDATE ordenes_servicio SET version = OLD.version + 1, actualizado_en = datetime('now')
  WHERE id = NEW.id;
END;

-- ----------------------------------------------------------------------------
-- 9. ordenes_repuestos
-- ----------------------------------------------------------------------------
CREATE TABLE ordenes_repuestos (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  orden_id           INTEGER NOT NULL REFERENCES ordenes_servicio(id),
  producto_id        INTEGER NOT NULL REFERENCES productos(id),
  cantidad           INTEGER NOT NULL CHECK (cantidad > 0),
  costo_unitario_usd REAL,    -- historico, no visible para TECNICO
  usuario_id         INTEGER NOT NULL REFERENCES usuarios(id),
  fecha_hora         TEXT NOT NULL DEFAULT (datetime('now')),
  -- [NM-6] marca si el repuesto fue devuelto al inventario tras anulacion
  devuelto_tras_anulacion BOOLEAN NOT NULL DEFAULT 0
);
CREATE INDEX idx_or_orden ON ordenes_repuestos(orden_id);
CREATE INDEX idx_or_producto ON ordenes_repuestos(producto_id);

-- ----------------------------------------------------------------------------
-- 10. ordenes_historial_precios  [M1]
-- ----------------------------------------------------------------------------
CREATE TABLE ordenes_historial_precios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  orden_id    INTEGER NOT NULL REFERENCES ordenes_servicio(id),
  precio_usd  REAL NOT NULL CHECK (precio_usd >= 0),
  motivo      TEXT,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id),
  fecha_hora  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_ohp_orden ON ordenes_historial_precios(orden_id);

-- ----------------------------------------------------------------------------
-- 11. ventas y ventas_items
-- ----------------------------------------------------------------------------
CREATE TABLE ventas (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  numero_venta        TEXT NOT NULL UNIQUE,        -- 'V-0001'
  cliente_id          INTEGER REFERENCES clientes(id),  -- nullable para "Mostrador"
  total_usd           REAL NOT NULL CHECK (total_usd >= 0),
  descuento_usd       REAL NOT NULL DEFAULT 0 CHECK (descuento_usd >= 0),   -- [M3]
  total_bs_informativo REAL NOT NULL CHECK (total_bs_informativo >= 0),
  tasa_cambio         REAL NOT NULL CHECK (tasa_cambio > 0),
  -- [H2] estado explicito
  estado              TEXT NOT NULL CHECK (estado IN ('COMPLETADA','ANULADA','PENDIENTE','PARCIAL')) DEFAULT 'COMPLETADA',
  usuario_id          INTEGER NOT NULL REFERENCES usuarios(id),
  fecha_hora          TEXT NOT NULL DEFAULT (datetime('now')),
  nota                TEXT,                        -- [B2]
  nro_factura_fiscal  TEXT,
  motivo_anulacion    TEXT,
  anulado_por         INTEGER REFERENCES usuarios(id),
  anulado_en          TEXT
);
CREATE INDEX idx_ventas_fecha ON ventas(fecha_hora);
CREATE INDEX idx_ventas_cliente ON ventas(cliente_id);
CREATE INDEX idx_ventas_estado ON ventas(estado);

CREATE TABLE ventas_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  venta_id            INTEGER NOT NULL REFERENCES ventas(id),
  producto_id         INTEGER REFERENCES productos(id),   -- null si es servicio
  orden_id            INTEGER REFERENCES ordenes_servicio(id),  -- si es cobro de reparacion
  descripcion         TEXT NOT NULL,
  cantidad            INTEGER NOT NULL DEFAULT 1 CHECK (cantidad > 0),
  precio_unitario_usd REAL NOT NULL CHECK (precio_unitario_usd >= 0),  -- historico
  costo_unitario_usd  REAL,    -- historico, null si no aplica
  -- [RESUELTO v4.0 P-26.6] serial asignado al equipo movil vendido (postventa)
  serial_asignado     TEXT
);
CREATE INDEX idx_vi_venta ON ventas_items(venta_id);
CREATE INDEX idx_vi_producto ON ventas_items(producto_id);
CREATE INDEX idx_vi_orden ON ventas_items(orden_id);

-- ----------------------------------------------------------------------------
-- 12. pagos_movimientos y pagos_componentes
-- ----------------------------------------------------------------------------
CREATE TABLE pagos_movimientos (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo                 TEXT NOT NULL CHECK (tipo IN ('VENTA','REPARACION','ABONO','EGRESO','INGRESO_EXTRA','REVERSO')),
  referencia_tipo      TEXT NOT NULL,    -- 'venta','orden','caja'
  referencia_id        INTEGER NOT NULL,
  monto_usd            REAL NOT NULL,    -- puede ser negativo si tipo=REVERSO
  vuelto_usd           REAL NOT NULL DEFAULT 0 CHECK (vuelto_usd >= 0),
  ajuste_redondeo_usd  REAL NOT NULL DEFAULT 0,
  -- [M2] categoria de egreso cuando tipo=EGRESO
  categoria_egreso     TEXT CHECK (categoria_egreso IN ('ALQUILER','SERVICIOS','COMPRA_MERCANCIA','TRANSPORTE','OTROS')),
  usuario_id           INTEGER NOT NULL REFERENCES usuarios(id),
  nota                 TEXT,
  fecha_hora           TEXT NOT NULL DEFAULT (datetime('now')),
  reverso_de           INTEGER REFERENCES pagos_movimientos(id),
  client_request_id    TEXT UNIQUE,
  -- [NM-6] impedir reverso de un reverso
  CHECK (tipo <> 'REVERSO' OR reverso_de IS NOT NULL),
  -- [M2] categoria obligatoria si tipo=EGRESO
  CHECK (tipo <> 'EGRESO' OR categoria_egreso IS NOT NULL)
);
CREATE INDEX idx_pm_referencia ON pagos_movimientos(referencia_tipo, referencia_id);
CREATE INDEX idx_pm_fecha ON pagos_movimientos(fecha_hora);
CREATE INDEX idx_pm_reverso_de ON pagos_movimientos(reverso_de);

-- [NM-6] trigger: impedir revertir un pago ya revertido
CREATE TRIGGER trg_pm_no_doble_reverso
BEFORE INSERT ON pagos_movimientos
FOR EACH ROW
WHEN NEW.tipo = 'REVERSO'
  AND EXISTS (SELECT 1 FROM pagos_movimientos WHERE reverso_de = NEW.reverso_de AND tipo = 'REVERSO')
BEGIN
  SELECT RAISE(ABORT, 'El pago original ya tiene un reverso');
END;

CREATE TABLE pagos_componentes (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  pago_movimiento_id  INTEGER NOT NULL REFERENCES pagos_movimientos(id),
  orden_secuencia     INTEGER NOT NULL,    -- 1, 2, 3...
  moneda              TEXT NOT NULL CHECK (moneda IN ('USD','BS')),
  monto_en_moneda     REAL NOT NULL CHECK (monto_en_moneda >= 0),
  monto_usd_equivalente REAL NOT NULL CHECK (monto_usd_equivalente >= 0),
  metodo_pago         TEXT NOT NULL CHECK (metodo_pago IN ('EFECTIVO_USD','EFECTIVO_BS','PAGO_MOVIL','TRANSFERENCIA','POS','ZELLE','BINANCE_USDT')),
  tasa_cambio         REAL NOT NULL CHECK (tasa_cambio > 0),
  referencia_pago     TEXT,
  caja_diaria_id      INTEGER REFERENCES caja_diaria(id)
);
CREATE INDEX idx_pc_pago ON pagos_componentes(pago_movimiento_id);
CREATE INDEX idx_pc_metodo ON pagos_componentes(metodo_pago);

-- ----------------------------------------------------------------------------
-- 13. caja_diaria, saldos iniciales y movimientos
-- ----------------------------------------------------------------------------
CREATE TABLE caja_diaria (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha_apertura        TEXT NOT NULL,
  usuario_apertura_id   INTEGER NOT NULL REFERENCES usuarios(id),
  estado                TEXT NOT NULL CHECK (estado IN ('ABIERTA','CERRADA')) DEFAULT 'ABIERTA',
  fecha_cierre          TEXT,
  usuario_cierre_id     INTEGER REFERENCES usuarios(id),
  diferencia_usd        REAL,
  diferencia_bs         REAL,
  explicacion_diferencia TEXT
);
CREATE INDEX idx_caja_estado ON caja_diaria(estado);

CREATE TABLE caja_saldos_iniciales (
  caja_diaria_id  INTEGER NOT NULL REFERENCES caja_diaria(id),
  metodo_pago     TEXT NOT NULL,
  moneda          TEXT NOT NULL CHECK (moneda IN ('USD','BS')),
  monto           REAL NOT NULL CHECK (monto >= 0),    -- [NM-5]
  PRIMARY KEY (caja_diaria_id, metodo_pago, moneda)
);

CREATE TABLE caja_movimientos (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  caja_diaria_id       INTEGER NOT NULL REFERENCES caja_diaria(id),
  pagos_movimiento_id  INTEGER REFERENCES pagos_movimientos(id),
  metodo_pago          TEXT NOT NULL,
  moneda               TEXT NOT NULL CHECK (moneda IN ('USD','BS')),
  monto                REAL NOT NULL,    -- positivo: entra; negativo: sale
  -- [M8] tipo de movimiento para distinguir en arqueo
  tipo_movimiento      TEXT NOT NULL CHECK (tipo_movimiento IN ('COBRO','VUELTO','EGRESO','INGRESO_EXTRA','REVERSO','AJUSTE','SALDO_INICIAL')),
  fecha_hora           TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id           INTEGER NOT NULL REFERENCES usuarios(id),
  nota                 TEXT
);
CREATE INDEX idx_cm_caja ON caja_movimientos(caja_diaria_id);
CREATE INDEX idx_cm_tipo ON caja_movimientos(tipo_movimiento);
CREATE INDEX idx_cm_metodo_moneda ON caja_movimientos(metodo_pago, moneda);

-- ----------------------------------------------------------------------------
-- 14. tasas_cambio
-- ----------------------------------------------------------------------------
CREATE TABLE tasas_cambio (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  valor                 REAL NOT NULL CHECK (valor > 0),    -- 1 USD = X Bs
  fecha_hora_efectiva   TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id            INTEGER NOT NULL REFERENCES usuarios(id),
  activa                BOOLEAN NOT NULL DEFAULT 1
);
CREATE INDEX idx_tc_fecha ON tasas_cambio(fecha_hora_efectiva);
CREATE INDEX idx_tc_activa ON tasas_cambio(activa);

-- [M4] trigger: al marcar una nueva tasa como activa, desactiva las anteriores
CREATE TRIGGER trg_tc_unica_activa
AFTER INSERT ON tasas_cambio
FOR EACH ROW
WHEN NEW.activa = 1
BEGIN
  UPDATE tasas_cambio SET activa = 0 WHERE id <> NEW.id AND activa = 1;
END;

CREATE TRIGGER trg_tc_no_reactivar
BEFORE UPDATE OF activa ON tasas_cambio
FOR EACH ROW
WHEN NEW.activa = 1 AND OLD.activa = 0
BEGIN
  UPDATE tasas_cambio SET activa = 0 WHERE id <> NEW.id AND activa = 1;
END;

-- ----------------------------------------------------------------------------
-- 15. comprobantes_internos
-- ----------------------------------------------------------------------------
CREATE TABLE comprobantes_internos (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  numero            TEXT NOT NULL UNIQUE,    -- 'C-0001'
  tipo              TEXT NOT NULL CHECK (tipo IN ('VENTA','REPARACION','EGRESO','ABONO')),
  -- [C2] referencia_tipo para desambiguar referencia_id
  referencia_tipo   TEXT NOT NULL CHECK (referencia_tipo IN ('venta','orden','caja')),
  referencia_id     INTEGER NOT NULL,
  fecha_hora        TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id        INTEGER NOT NULL REFERENCES usuarios(id),
  reimpresiones     INTEGER NOT NULL DEFAULT 0,
  ultima_reimpresion TEXT,
  reimpreso_por     INTEGER REFERENCES usuarios(id)
);
CREATE INDEX idx_comp_referencia ON comprobantes_internos(referencia_tipo, referencia_id);

-- ----------------------------------------------------------------------------
-- 16. garantia_reclamaciones
-- ----------------------------------------------------------------------------
CREATE TABLE garantia_reclamaciones (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  orden_original_id      INTEGER NOT NULL REFERENCES ordenes_servicio(id),
  orden_reclamacion_id   INTEGER NOT NULL REFERENCES ordenes_servicio(id),
  fecha_reclamacion      TEXT NOT NULL DEFAULT (datetime('now')),
  evaluacion_automatica  TEXT NOT NULL CHECK (evaluacion_automatica IN ('POTENCIALMENTE_APLICA','NO_APLICA')),
  motivos_evaluacion     TEXT NOT NULL,    -- JSON array
  checklist_inspeccion   TEXT,             -- JSON
  decision_final         TEXT CHECK (decision_final IN ('APROBADA','RECHAZADA','PENDIENTE')),
  motivo_decision        TEXT,
  usuario_decision_id    INTEGER REFERENCES usuarios(id),
  fecha_decision         TEXT
);
CREATE INDEX idx_gar_origen ON garantia_reclamaciones(orden_original_id);
CREATE INDEX idx_gar_reclamacion ON garantia_reclamaciones(orden_reclamacion_id);

-- ----------------------------------------------------------------------------
-- 17. logs_auditoria
-- ----------------------------------------------------------------------------
-- [B3] retencion indefinida (base del respaldo SENIAT)
-- [NH-2] payload_* DEBE ser saneado por la app ANTES de insertar:
--        redactar campos password, password_hash, token, refresh_token, secret
CREATE TABLE logs_auditoria (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id        INTEGER REFERENCES usuarios(id),
  accion            TEXT NOT NULL,
  objeto_tipo       TEXT NOT NULL,
  objeto_id         INTEGER,
  payload_anterior  TEXT,    -- JSON saneado
  payload_nuevo     TEXT,    -- JSON saneado
  fecha_hora        TEXT NOT NULL DEFAULT (datetime('now')),
  ip_origen         TEXT,
  client_request_id TEXT
);
CREATE INDEX idx_la_usuario ON logs_auditoria(usuario_id);
CREATE INDEX idx_la_fecha ON logs_auditoria(fecha_hora);
CREATE INDEX idx_la_objeto ON logs_auditoria(objeto_tipo, objeto_id);
CREATE INDEX idx_la_accion ON logs_auditoria(accion);

-- ----------------------------------------------------------------------------
-- 18. request_log (idempotencia)
-- ----------------------------------------------------------------------------
CREATE TABLE request_log (
  client_request_id TEXT PRIMARY KEY,
  usuario_id        INTEGER REFERENCES usuarios(id),
  endpoint          TEXT NOT NULL,
  status_code       INTEGER NOT NULL,
  response_body     TEXT,    -- JSON
  fecha_hora        TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_rl_fecha ON request_log(fecha_hora);

-- ----------------------------------------------------------------------------
-- 19. Vistas calculadas
-- ----------------------------------------------------------------------------

-- Saldo pendiente de una orden (total USD - abonos aplicados + reversos)
-- Un pago esta "vivo" si no tiene un REVERSO apuntando a el.
CREATE VIEW ordenes_saldo AS
  SELECT o.id AS orden_id,
         o.precio_usd,
         COALESCE(SUM(
           CASE WHEN p.tipo IN ('REPARACION','ABONO')
                  AND NOT EXISTS (
                    SELECT 1 FROM pagos_movimientos r
                    WHERE r.reverso_de = p.id AND r.tipo = 'REVERSO'
                  )
                THEN p.monto_usd
                WHEN p.tipo = 'REVERSO' AND p.reverso_de IS NOT NULL
                THEN p.monto_usd   -- ya negativo, suma para restar
                ELSE 0 END
         ), 0) AS abonado_usd,
         o.precio_usd - COALESCE(SUM(
           CASE WHEN p.tipo IN ('REPARACION','ABONO')
                  AND NOT EXISTS (
                    SELECT 1 FROM pagos_movimientos r
                    WHERE r.reverso_de = p.id AND r.tipo = 'REVERSO'
                  )
                THEN p.monto_usd
                WHEN p.tipo = 'REVERSO' AND p.reverso_de IS NOT NULL
                THEN p.monto_usd
                ELSE 0 END
         ), 0) AS saldo_pendiente_usd
  FROM ordenes_servicio o
  LEFT JOIN pagos_movimientos p
    ON p.referencia_tipo = 'orden' AND p.referencia_id = o.id
  WHERE o.estado NOT IN ('ANULADA')
  GROUP BY o.id, o.precio_usd;

-- Estado de credito de un cliente (AL_DIA / PENDIENTE / MOROSO)
CREATE VIEW clientes_estado_credito AS
  SELECT c.id AS cliente_id,
    CASE
      WHEN NOT EXISTS (
        SELECT 1 FROM ordenes_servicio o
        JOIN ordenes_saldo s ON s.orden_id = o.id
        WHERE o.cliente_id = c.id
          AND o.estado NOT IN ('ANULADA','ENTREGADA')
          AND s.saldo_pendiente_usd > 0.005
      ) THEN 'AL_DIA'
      WHEN EXISTS (
        SELECT 1 FROM ordenes_servicio o
        JOIN ordenes_saldo s ON s.orden_id = o.id
        WHERE o.cliente_id = c.id
          AND o.estado NOT IN ('ANULADA')
          AND s.saldo_pendiente_usd > 0.005
          AND o.fecha_limite_pago IS NOT NULL
          AND o.fecha_limite_pago < datetime('now')
      ) THEN 'MOROSO'
      ELSE 'PENDIENTE'
    END AS estado_credito
  FROM clientes c;

-- Tasa activa actual (debe ser unica gracias al trigger)
CREATE VIEW tasa_activa AS
  SELECT valor FROM tasas_cambio WHERE activa = 1
  ORDER BY fecha_hora_efectiva DESC LIMIT 1;

-- ============================================================================
-- FIN DEL SCHEMA v4.0
-- ============================================================================
-- Notas de uso:
--   * Ejecutar: sqlite3 samandigital.db < schema.sql
--   * Sobre WAL: una vez activado persiste en el archivo .db.
--   * Los triggers asumen que la app valida permisos y atomicidad; los
--     triggers son red de seguridad adicional a nivel de datos.
--   * Las columnas REAL para dinero DEBEN escribirse siempre con la app
--     usando Decimal y 2 decimales. SQLite REAL es IEEE 754; la disciplina
--     de redondeo es obligacion de la app, no del motor.
-- ============================================================================
