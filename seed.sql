-- ============================================================================
-- SamanDigital — Datos iniciales (seed) v4.0
-- ============================================================================
-- Ejecutar DESPUES de schema.sql:
--   sqlite3 samandigital.db < schema.sql
--   sqlite3 samandigital.db < seed.sql
--
-- El password_hash para 'cambialo123' (cost 12) DEBE ser regenerado por el
-- comando `npm run bootstrap:admin` en produccion. El hash de aqui es solo
-- para que el primer login funcione en desarrollo.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Configuracion inicial
-- ----------------------------------------------------------------------------
INSERT OR IGNORE INTO configuracion (clave, valor, tipo_dato, descripcion) VALUES
  ('nombre_negocio',              'SamanDigital',                              'TEXT',    'Visible en pantallas y comprobantes'),
  ('zona_horaria',                'America/Caracas',                            'TEXT',    'Reglas de fechas locales'),
  ('costo_revision_usd',          '5.00',                                       'REAL',    'Absorbido si se realiza reparacion'),
  ('dias_garantia_pantalla',      '8',                                          'INTEGER', 'Dia de entrega = dia 1'),
  ('dias_morosidad_default',      '15',                                         'INTEGER', 'Solo si se autoriza excepcion'),
  ('stock_minimo_default',        '3',                                          'INTEGER', 'Default por producto'),
  ('monedas_operativas',          'USD,BS',                                     'TEXT',    'Saldos separados'),
  ('decimales_bs',                '2',                                          'INTEGER', 'Redondeo Bs: 0 o 2 [RESUELTO v4.0 P-7.6]'),
  ('formato_orden',               '#%03d',                                      'TEXT',    'Pasa a #%04d en >=1000'),
  ('formato_comprobante',         'C-%04d',                                     'TEXT',    'Correlativo no reutilizable'),
  ('formato_venta',               'V-%04d',                                     'TEXT',    'Correlativo no reutilizable'),
  ('formato_etiqueta',            '50x30',                                      'TEXT',    'Alternativas: 50x30, 58mm'),
  ('metodos_pago_activos',        'EFECTIVO_USD,EFECTIVO_BS,PAGO_MOVIL,TRANSFERENCIA,POS,ZELLE,BINANCE_USDT', 'TEXT', 'Lista separada por comas'),
  ('limite_egreso_ventas_usd',    '20.00',                                      'REAL',    'Egresos por encima requieren ADMIN'),
  ('retention_backups_diarios',   '30',                                         'INTEGER', 'Dias de backup diario a conservar'),
  ('retention_backups_mensuales', '12',                                         'INTEGER', 'Meses de backup mensual a conservar'),
  ('ttl_request_log_horas',       '24',                                         'INTEGER', 'Idempotencia: limpiar > 24h'),
  ('https_habilitado',            'false',                                      'BOOLEAN', 'MVP: false'),
  ('tolerancia_diferencia_usd',   '0.01',                                       'REAL',    '[B7] tolerancia de redondeo en cierre'),
  ('tolerancia_diferencia_bs',    '1.00',                                       'REAL',    '[B7] tolerancia de redondeo en cierre'),
  ('sesion_timeout_admin_min',    '30',                                         'INTEGER', '[NM-7] inactividad admin'),
  ('sesion_timeout_ventas_min',   '480',                                        'INTEGER', '[NM-7] inactividad ventas = 8h'),
  ('sesiones_maximas_por_usuario','3',                                          'INTEGER', '[26.8] sesiones simultaneas'),
  ('rate_limit_login_intentos',   '5',                                          'INTEGER', '[NC-3] intentos antes de bloqueo'),
  ('rate_limit_login_ventana_min','15',                                         'INTEGER', '[NC-3] ventana de bloqueo'),
  ('password_min_longitud',       '10',                                         'INTEGER', '[NC-2] politica de contrasena'),
  ('tratamiento_usdt',            'SEPARADO_ARQUEO',                            'TEXT',    '[RESUELTO v4.0 P-8.4] USD en caja, separado en arqueo'),
  ('aceptar_telefonos_internacionales','true',                                  'BOOLEAN', '[RESUELTO v4.0 P-13.3]'),
  ('validar_cedula_digito',       'false',                                      'BOOLEAN', '[RESUELTO v4.0 P-6.3] no aplica en VE');

-- ----------------------------------------------------------------------------
-- 2. Categorias iniciales
-- ----------------------------------------------------------------------------
INSERT OR IGNORE INTO categorias (id, nombre, activa) VALUES
  (1, 'Forros y carcasas',    1),
  (2, 'Cables de carga',      1),
  (3, 'Auriculares',          1),
  (4, 'Cornetas y parlantes', 1),
  (5, 'Equipos moviles',      1),
  (6, 'Repuestos',            1),
  (7, 'Otros',                1);

-- ----------------------------------------------------------------------------
-- 3. Usuario ADMIN inicial (bootstrap)
-- ----------------------------------------------------------------------------
-- [NC-4] chicken-and-egg resuelto: este seed crea el primer ADMIN.
-- reset_password=1 obliga a cambiar la contrasena en el primer login.
-- IMPORTANTE: en produccion, regenerar password_hash con `npm run bootstrap:admin`.
INSERT OR IGNORE INTO usuarios (id, username, password_hash, nombre, activo, reset_password)
VALUES (1, 'admin', '$2b$12$REEMPLAZAR_CON_HASH_BCRYPT_REAL', 'Administrador inicial', 1, 1);

INSERT OR IGNORE INTO usuarios_roles (usuario_id, rol) VALUES (1, 'ADMIN');

-- ----------------------------------------------------------------------------
-- 4. Tasa inicial (placeholder — ADMIN debe actualizar el primer dia)
-- ----------------------------------------------------------------------------
INSERT OR IGNORE INTO tasas_cambio (id, valor, fecha_hora_efectiva, usuario_id, activa)
VALUES (1, 50.00, datetime('now'), 1, 1);

-- ============================================================================
-- FIN DEL SEED v4.0
-- ============================================================================
-- Verificacion post-seed:
--   sqlite3 samandigital.db 'SELECT COUNT(*) FROM configuracion;'    -- 28
--   sqlite3 samandigital.db 'SELECT COUNT(*) FROM categorias;'       -- 7
--   sqlite3 samandigital.db 'SELECT username, reset_password FROM usuarios;'  -- admin|1
--   sqlite3 samandigital.db 'SELECT valor FROM tasa_activa;'         -- 50.0
-- ============================================================================
