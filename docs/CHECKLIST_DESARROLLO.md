# SamanDigital — Checklist de Desarrollo

> **Progreso tachable.** Marca cada item con `- [x]` al completarlo. Cada item debe estar **testeado** antes de marcarlo. No avanzar a la siguiente fase hasta que la anterior cumpla su criterio de avance. Para el detalle de cada item, ir a `SamanDigital_Especificacion_Unica_v4.0.md`.

**Versión:** 4.0 · **Fecha inicio:** _____ · **Fecha fin Fase 1:** _____ · **Fase 2:** _____ · **Fase 3:** _____

**Leyenda:** `- [ ]` pendiente · `- [x]` completado y testeado · `- [~]` en progreso

---

## Fase 0 — Setup inicial (1-2 días)

### 0.1 Proyecto y entorno

- [ ] Crear repo git con `.gitignore` (excluye `node_modules/`, `.env`, `*.db`, `data/`, `backups/`, `logs/`)
- [ ] Inicializar `package.json` con Node 20 LTS
- [ ] Instalar dependencias base: `express`, `better-sqlite3`, `socket.io`, `zod`, `bcrypt`, `jsonwebtoken`, `uuid`, `decimal.js`
- [ ] Instalar dependencias dev: `vitest`, `jest`, `supertest`, `playwright`, `nodemon`
- [ ] Estructura de directorios:
  ```
  /server        # Node + Express
  /client        # React + Vite
  /migrations    # SQL numerados
  /scripts       # bootstrap, backup, etc.
  /data          # samandigital.db
  /backups       # .db diarios
  /logs          # rotación diaria
  /docs          # copia de los .md
  ```
- [ ] Configurar ESLint + Prettier (regla: sin `var`, sin `==`, sin `console.log` en producción)
- [ ] Configurar Vitest con cobertura mínima 70% en `/server`

### 0.2 Base de datos

- [ ] Copiar `schema.sql` y `seed.sql` a `/migrations/001_initial.sql`
- [ ] Ejecutar `sqlite3 data/samandigital.db < schema.sql` → sin errores
- [ ] Ejecutar `sqlite3 data/samandigital.db < seed.sql` → sin errores
- [ ] Verificar: `SELECT COUNT(*) FROM configuracion` = 29
- [ ] Verificar: `SELECT COUNT(*) FROM categorias` = 7
- [ ] Verificar: `SELECT username FROM usuarios` = `admin`
- [ ] Verificar triggers: `SELECT COUNT(*) FROM sqlite_master WHERE type='trigger'` = 6
- [ ] Verificar vistas: `SELECT COUNT(*) FROM sqlite_master WHERE type='view'` = 4

### 0.3 Variables de entorno

- [ ] Copiar `.env.example` a `.env`
- [ ] Generar `JWT_SECRET` con `openssl rand -hex 32`
- [ ] Generar `JWT_REFRESH_SECRET` con `openssl rand -hex 32`
- [ ] Configurar `DB_PATH=/ruta/absoluta/data/samandigital.db`
- [ ] Configurar `CORS_ALLOWED_ORIGINS=http://localhost:3000,http://192.168.x.x:3000`
- [ ] Verificar `.env` está en `.gitignore`

### 0.4 Bootstrap admin

- [ ] Implementar comando `npm run bootstrap:admin -- --username=maria --password=TempSegura123!`
- [ ] Verificar: genera hash bcrypt cost 12
- [ ] Verificar: inserta usuario con `reset_password=1`
- [ ] Verificar: asigna rol `ADMIN`
- [ ] Verificar: registra en `logs_auditoria`

### 0.5 Server skeleton

- [ ] Express app con health check `GET /api/health`
- [ ] Middleware: CORS, JSON parser, rate limiter, JWT verify, request logger
- [ ] Socket.io server con middleware de auth JWT
- [ ] Conexión a SQLite con `better-sqlite3` (modo WAL, `busy_timeout=5000`)
- [ ] `PRAGMA integrity_check` al arrancar
- [ ] Listener en `PORT` (default 3000)

**Criterio de avance a Fase 1:** server arranca, `GET /api/health` responde `{ status: "ok" }`, login funciona con usuario bootstrap.

---

## Fase 1 — Núcleo operativo (2-3 semanas)

### 1.1 Auth y usuarios (Parte XIV-bis, XIV-ter)

- [ ] `POST /api/auth/login` — valida username/password, devuelve access+refresh
- [ ] Rate limiting: 5 intentos / 15 min / IP+username
- [ ] `usuarios.intentos_login` incrementa en fallo, reinicia en éxito
- [ ] `usuarios.bloqueado_hasta` bloquea si excedido
- [ ] `POST /api/auth/refresh` — renueva access con refresh válido
- [ ] `POST /api/auth/logout` — revoca sesión (marca `revocada=1`)
- [ ] `POST /api/auth/cambiar-password` — valida política (min 10, mix)
- [ ] Verifica contra `password_history` (no últimas 5)
- [ ] `reset_password=1` fuerza cambio en primer login
- [ ] Middleware JWT en todas las rutas excepto `/auth/login` y `/health`
- [ ] Socket.io middleware rechaza conexiones sin JWT
- [ ] Test T-027: 5 intentos fallidos bloquean al usuario 15 min
- [ ] Test T-028: Socket.io sin JWT rechazado en handshake
- [ ] Test T-029: reutilizar contraseña dentro de últimas 5 rechazado
- [ ] Test T-030: contraseña "123" rechazada por política

### 1.2 Usuarios y roles (Parte II)

- [ ] `GET /api/usuarios` (ADMIN) — lista usuarios
- [ ] `POST /api/usuarios` (ADMIN) — crea usuario con roles
- [ ] `PATCH /api/usuarios/:id` (ADMIN) — edita roles, activo, reset_password
- [ ] `POST /api/usuarios/:id/reset-password` (ADMIN) — resetea contraseña
- [ ] Validar que username es único
- [ ] Validar roles están en enum (`ADMIN`, `VENTAS`, `TECNICO`)
- [ ] Cada usuario puede tener múltiples roles (tabla `usuarios_roles`)
- [ ] Middleware de permisos por endpoint (ver Parte XIV-ter §17.2)
- [ ] Test T-004: VENTAS intenta anular → 403 + log auditoría
- [ ] Test T-005: TECNICO intenta ver costos → 403 sin campo `costo_usd`

### 1.3 Clientes (Parte IV §5, Parte XV §18.2.3)

- [ ] `GET /api/clientes?q=` — busca por cédula/nombre/teléfono
- [ ] `POST /api/clientes` — crea cliente
- [ ] Normalización de cédula: `V-12.345.678` → `nacionalidad='V'`, `cedula='12345678'`
- [ ] Validación: cédula solo dígitos, longitud 6-10
- [ ] Normalización de teléfono: `0414-1234567` → `584141234567`
- [ ] Validación: teléfono mín. 11 dígitos
- [ ] `UNIQUE (nacionalidad, cedula)` garantiza no duplicados
- [ ] `GET /api/clientes/:id` — detalle + historial + estado_credito
- [ ] `PATCH /api/clientes/:id` — edita cliente
- [ ] Vista `clientes_estado_credito` calcula AL_DIA/PENDIENTE/MOROSO
- [ ] Alerta de morosidad visible al buscar cédula en recepción y POS

### 1.4 Órdenes de servicio (Parte V)

- [ ] `POST /api/ordenes` — crea orden
- [ ] Genera `numero_orden` transaccional con tabla `secuencias` (`BEGIN IMMEDIATE`)
- [ ] Formato `#%03d` hasta `#999`, `#%04d` desde `#1000`
- [ ] `GET /api/ordenes?estado=&cliente=` — lista filtrable
- [ ] `GET /api/ordenes/:id` — detalle
- [ ] `PATCH /api/ordenes/:id` — actualiza estado/trabajo/precio
- [ ] Trigger `trg_ordenes_transicion_valida` valida transiciones
- [ ] Trigger `trg_ordenes_version` incrementa versión
- [ ] UPDATE con `WHERE id = ? AND version = ?` → 409 si mismatch
- [ ] `POST /api/ordenes/:id/repuestos` — agrega repuesto consumido (TECNICO/ADMIN)
- [ ] Repuesto descuenta stock con movimiento tipo `CONSUMO_TALLER`
- [ ] TECNICO no ve `costo_unitario_usd` en repuestos
- [ ] Cada cambio de precio inserta en `ordenes_historial_precios`
- [ ] Test T-001: dos recepciones simultáneas generan #001 y #002
- [ ] Test T-021: transición RECIBIDA → ENTREGADA rechazada
- [ ] Test T-026: edición concurrente devuelve 409

### 1.5 Etiqueta / sticker (Parte XI §12.2, Parte XVI §19.4)

- [ ] Al guardar recepción, muestra número de orden grande (`#001`)
- [ ] Vista `@media print` con plantilla 50×30mm
- [ ] Vista `@media print` con plantilla 58mm rollo
- [ ] Contenido: SamanDigital, número, nombre+apellido+cédula, equipo+falla, fecha entrada
- [ ] Sin menús ni botones en vista print
- [ ] QR solo si hay función de escaneo (no por adorno)

### 1.6 Cola del técnico (Parte V §6.10, Parte XVI §19.3)

- [ ] Vista TECNICO: lista de órdenes activas (RECIBIDA, EN_REVISION, PENDIENTE_APROBACION, EN_REPARACION)
- [ ] Filtrable por estado
- [ ] Toma orden (RECIBIDA → EN_REVISION), registra `usuario_tecnico_id`
- [ ] Edición rápida: `trabajo_realizado` + `precio_usd` + estado
- [ ] Selección de repuestos consumidos (sin costo)
- [ ] Cotización: pasa a PENDIENTE_APROBACION con `cotizacion_usd` + `detalle_cotizacion`
- [ ] Aprobación: registra `aprobacion_tipo` (PRESENCIAL/TELEFONICA/WHATSAPP), `aprobacion_usuario_id`, `aprobacion_fecha`
- [ ] Pasa a EN_REPARACION al aprobar
- [ ] Marca LISTA con `trabajo_realizado` completo + `precio_usd` final + repuestos resueltos
- [ ] Marca NO_REPARADA con `motivo_no_reparada`
- [ ] Consulta de historial (solo lectura)
- [ ] Socket.io: `orden:creada`, `orden:estado-actualizado`, `orden:trabajo-actualizado`

### 1.7 Entrega / cobro simple (Parte VIII)

- [ ] `POST /api/ventas` — cobro atómico (solo USD efectivo en Fase 1)
- [ ] Transacción `BEGIN IMMEDIATE` con 12 pasos (ver Parte VIII §9.2)
- [ ] Valida `caja_diaria.estado='ABIERTA'`, sino 422
- [ ] Reserva correlativo `numero_venta` desde `secuencias`
- [ ] Decrementa stock con `movimientos_inventario` tipo VENTA (cantidad negativa)
- [ ] Trigger `trg_mi_signo_valido` valida signo
- [ ] Crea `pagos_movimientos` + `pagos_componentes`
- [ ] Crea `caja_movimientos` con `tipo_movimiento='COBRO'`
- [ ] Si era servicio: actualiza orden a ENTREGADA + `fecha_salida`
- [ ] Crea `comprobantes_internos` con `referencia_tipo='venta'`
- [ ] Inserta en `logs_auditoria` con payload saneado
- [ ] Test T-002: doble clic en Cobrar genera una sola venta
- [ ] Test T-006: venta con stock insuficiente → 409, no descuenta
- [ ] Test T-017: apagar servidor a mitad de cobro → no confirma
- [ ] Test T-031: `X-Client-Request-Id` repetido devuelve respuesta original
- [ ] Test T-032: cobro sin caja abierta → 422

### 1.8 WhatsApp (Parte XII)

- [ ] Botón en órdenes LISTA
- [ ] Abre `wa.me/<telefono>?text=<mensaje_urlencoded>`
- [ ] Plantilla de mensaje (Parte XXI §25.4)
- [ ] Registra `aviso_iniciado_en` automáticamente al clic
- [ ] Botón separado para confirmar `cliente_avisado_en` (manual)
- [ ] **No** marca "enviado" automáticamente

### 1.9 Historial (Parte XVI §19.2)

- [ ] Búsqueda por cédula → muestra historial completo de órdenes
- [ ] Búsqueda por número de orden → detalle
- [ ] Muestra estado, fechas, precios, pagos
- [ ] VENTAS ve resumen; ADMIN ve completo con costos

### 1.10 Fase 1 — Criterio de avance

- [ ] **1 semana de uso real sin errores en el flujo básico**
- [ ] Sin órdenes duplicadas
- [ ] Sin pérdida de datos al cerrar navegador
- [ ] Suite T-001 a T-010 pasa
- [ ] Piloto P-001: un día completo de operación real, caja cuadra

---

## Fase 2 — Inventario y caja bimoneda (1-2 semanas)

### 2.1 Inventario completo (Parte IV)

- [ ] `POST /api/productos` (ADMIN) — crea producto
- [ ] `PATCH /api/productos/:id` (ADMIN) — edita producto
- [ ] `GET /api/productos?q=&categoria=` — lista filtrable
- [ ] TECNICO no ve `costo_usd` en respuesta
- [ ] Vista `productos_stock` calcula stock_actual
- [ ] `POST /api/productos/import-csv` (ADMIN) — importa CSV validado
- [ ] Validación CSV: cabecera, tipos, requeridos
- [ ] Reporte de errores: archivo + línea + motivo
- [ ] No aplica ningún cambio si hay errores
- [ ] `GET /api/productos/stock-bajo` — productos con `stock <= stock_minimo`
- [ ] Alerta visual en POS para productos bajo mínimo
- [ ] `POST /api/movimientos-inventario` (ADMIN) — movimiento manual (ENTRADA/AJUSTE)
- [ ] Test T-022: movimiento ENTRADA con cantidad negativa rechazado

### 2.2 POS / Ventas (Parte VIII)

- [ ] Carrito con productos del inventario
- [ ] Ajuste de cantidades
- [ ] Agregar cobro de orden LISTA/NO_REPARADA (servicio)
- [ ] Aplicar descuento (`descuento_usd` o porcentaje)
- [ ] "Venta sin cliente" (cliente_id NULL, "Mostrador")
- [ ] Totales solo en USD; Bs informativo según tasa día
- [ ] `total_usd = SUM(items.precio*cant) - descuento_usd`
- [ ] `ventas_items.serial_asignado` para equipos móviles (opcional)
- [ ] Reimpresión de comprobante marca "COPIA"
- [ ] Test T-019: reimpresión conserva número y marca COPIA

### 2.3 Caja bimoneda (Parte VII)

- [ ] `POST /api/caja/apertura` (ADMIN) — abre con saldos iniciales
- [ ] Saldos por método/moneda (`caja_saldos_iniciales`)
- [ ] `caja_saldos_iniciales.monto CHECK >= 0`
- [ ] `GET /api/caja/actual` — caja abierta
- [ ] VENTAS ve solo resumen; ADMIN ve completo
- [ ] `POST /api/caja/cierre` (ADMIN) — cierra con diferencia + explicación
- [ ] Diferencia calculada por método/moneda
- [ ] Si |diferencia| > tolerancia, `explicacion_diferencia` obligatoria
- [ ] `caja_movimientos` con `tipo_movimiento` (COBRO/VUELTO/EGRESO/etc.)
- [ ] `GET /api/caja/movimientos` — lista movimientos
- [ ] Socket.io: `caja:movimiento` emite a VENTAS (resumen) y ADMIN
- [ ] Test T-018: cierre con diferencia Bs 5 exige explicación

### 2.4 Tasas de cambio (Parte VI §7.1, Parte XV §18.2.13)

- [ ] `GET /api/tasas/activa` — tasa activa actual
- [ ] `POST /api/tasas` (ADMIN) — crea nueva tasa
- [ ] Trigger `trg_tc_unica_activa` desactiva anteriores
- [ ] Trigger `trg_tc_no_reactivar` al reactivar
- [ ] Test T-024: al crear nueva tasa activa, otras se desactivan
- [ ] Test T-009: cambiar tasa NO recalcula pagos anteriores

### 2.5 Pagos mixtos y abonos (Parte VI §7.3, §7.5)

- [ ] `POST /api/pagos/abono` — abono a orden
- [ ] Componentes separados por moneda/método
- [ ] Cada componente conserva su `tasa_cambio`
- [ ] Abono en Bs reduce saldo en USD usando tasa del abono (no actual)
- [ ] Vista `ordenes_saldo` calcula saldo (total − abonos + reversos)
- [ ] Test T-007: pago mixto USD 20 efectivo + Bs equiv. USD 15 → caja USD+20, Bs+750
- [ ] Test T-008: abono en Bs reduce saldo con tasa del abono

### 2.6 Egresos (Parte VII §8.6)

- [ ] `POST /api/pagos/egreso` — registra egreso
- [ ] VENTAS limitado a `limite_egreso_ventas_usd` (default USD 20)
- [ ] Por encima del límite requiere ADMIN → 403 si VENTAS intenta
- [ ] `categoria_egreso` obligatoria (CHECK constraint)
- [ ] Categorías: ALQUILER, SERVICIOS, COMPRA_MERCANCIA, TRANSPORTE, OTROS
- [ ] Test T-025: EGRESO sin categoria rechazado

### 2.7 Ingresos extraordinarios (Parte VII §8.7)

- [ ] `POST /api/pagos/ingreso-extra` (ADMIN) — registra ingreso extraordinario
- [ ] Tipo `INGRESO_EXTRA` en `pagos_movimientos`

### 2.8 Comprobantes internos (Parte XI)

- [ ] Generación automática tras venta/cobro
- [ ] Correlativo desde `secuencias` (`COMPROBANTE`)
- [ ] `referencia_tipo` (`venta`/`orden`/`caja`) + `referencia_id`
- [ ] `GET /api/comprobantes/:numero` — consulta
- [ ] Reimpresión conserva número + marca "COPIA" + timestamp + usuario
- [ ] Plantilla A4 y térmica 58mm
- [ ] Leyenda "Comprobante interno de control — No es factura fiscal"
- [ ] Condiciones de garantía si aplica cambio de pantalla

### 2.9 Fase 2 — Criterio de avance

- [ ] **1 semana de uso real con caja cuadrando**
- [ ] No hay diferencias inexplicadas
- [ ] Suite T-007 a T-018 pasa
- [ ] Piloto P-002: una semana sin corrección manual en BD

---

## Fase 3 — Garantías y resúmenes (1-2 semanas)

### 3.1 Garantía de pantallas (Parte IX)

- [ ] `GET /api/garantias/evaluar/:orden_id` — evaluación automática
- [ ] Verifica: cambio pantalla + entrega posterior a instalación + vidrio + no mojado + falla táctil/rayas + plazo 8 días
- [ ] Día 1 = fecha de entrega; último momento = fecha+7 a las 23:59:59
- [ ] Devuelve `POTENCIALMENTE_APLICA` o `NO_APLICA` + motivos
- [ ] `POST /api/garantias/reclamacion` — crea orden de reclamación
- [ ] Crea orden nueva con `tipo_orden='RECLAMACION_GARANTIA'`
- [ ] Vincula `orden_original_id`
- [ ] Crea fila en `garantia_reclamaciones`
- [ ] `PATCH /api/garantias/:id/decision` (TECNICO/ADMIN) — decisión final
- [ ] `decision_final` = APROBADA/RECHAZADA/PENDIENTE
- [ ] `checklist_inspeccion` (JSON) registra inspección
- [ ] Test T-010: entrega 1/dic, reclamación 8/dic → POTENCIALMENTE_APLICA
- [ ] Test T-011: reclamación 9/dic → NO_APLICA (fuera plazo)
- [ ] Test T-012: entrega mismo día instalación → NO_APLICA
- [ ] Test T-013: ingreso mojado → NO_APLICA

### 3.2 Anulaciones auditadas (Parte X)

- [ ] `POST /api/ventas/:id/anular` (ADMIN) — anula venta
- [ ] Crea `pagos_movimientos` tipo REVERSO con `reverso_de`
- [ ] Si productos regresan: `movimientos_inventario` tipo DEVOLUCION
- [ ] `POST /api/ordenes/:id/anular` (ADMIN) — anula orden
- [ ] Reverso de abonos si los hubo
- [ ] Modal de repuestos: marca `devuelto_tras_anulacion` por cada uno
- [ ] Solo los marcados generan AJUSTE en inventario
- [ ] Trigger `trg_pm_no_doble_reverso` impide revertir 2 veces
- [ ] Test T-014: anular venta con cobro → reverso + devolución si regresa
- [ ] Test T-015: anular orden con repuesto NO devuelve automáticamente
- [ ] Test T-023: doble reverso rechazado
- [ ] Test T-033: marcar `devuelto_tras_anulacion=true` genera AJUSTE

### 3.3 Reportes (Parte XIII)

- [ ] `GET /api/reportes/diario` — equipos, ventas, cobros, egresos, deudas, stock bajo, cierre
- [ ] `GET /api/reportes/semanal` — lunes-domingo America/Caracas
- [ ] `GET /api/reportes/rentabilidad` (ADMIN) — con advertencia INCOMPLETA si faltan costos
- [ ] `GET /api/reportes/morosos` — clientes con saldo vencido
- [ ] `GET /api/reportes/auditoria` (ADMIN) — filtrable por usuario, fecha, tipo
- [ ] Exportación CSV para todos
- [ ] Tablas con totales USD y Bs **separados**
- [ ] Test T-020: rentabilidad con producto sin costo marcada INCOMPLETA

### 3.4 Backup automático (Parte XVIII-bis §22.3)

- [ ] Script `scripts/backup.sh` con `sqlite3 .backup`
- [ ] `PRAGMA integrity_check` antes de aceptar backup
- [ ] Cron diario 02:00 AM (`BACKUP_CRON_HORA`)
- [ ] Rotación: 30 diarios + 12 mensuales + anuales indefinidos
- [ ] Copia a USB si `BACKUP_USB_PATH` configurado
- [ ] Test T-016: backup + restauración en entorno separado → datos idénticos

### 3.5 Configuración (Parte XXII)

- [ ] `GET /api/configuracion` (ADMIN) — lista
- [ ] `PATCH /api/configuracion/:clave` (ADMIN) — actualiza valor
- [ ] Validación por `tipo_dato`
- [ ] Socket.io: `configuracion:actualizada` emite a todos

### 3.6 Fase 3 — Criterio de sistema estable

- [ ] **2 semanas en uso diario sin quejas operativas**
- [ ] Sin descuadres
- [ ] Suite T-001 a T-033 pasa (33 casos)
- [ ] Piloto P-003: caso real de garantía con inspección documentada
- [ ] Piloto P-004: caso real de anulación con reverso explícito
- [ ] Piloto P-005: restauración de backup de hace 7 días

---

## Fase 4 — Operaciones y despliegue (1 semana)

### 4.1 Migraciones (Parte XVIII-bis §22.2)

- [ ] Tabla `schema_migrations` (id, filename, applied_at)
- [ ] Script `npm run migrate` ejecuta migraciones pendientes
- [ ] Cada migración idempotente (`IF NOT EXISTS`)
- [ ] `BEGIN IMMEDIATE` por migración
- [ ] Migraciones numeradas: `001_initial.sql`, `002_xxx.sql`, ...

### 4.2 Systemd (Parte XVIII-bis §22.5)

- [ ] Archivo `/etc/systemd/system/samandigital.service`
- [ ] `sudo systemctl enable samandigital`
- [ ] `sudo systemctl start samandigital`
- [ ] `Restart=on-failure` con `RestartSec=5`
- [ ] Auto-arranque al reiniciar PC

### 4.3 Logging y monitoreo (Parte XVIII-bis §22.7)

- [ ] Logs de aplicación con rotación diaria (`winston` o `pino`)
- [ ] `logs/error_YYYYMMDD.log` con stack traces
- [ ] Job diario revisa: espacio disco, tamaño BD, último backup, sesiones activas
- [ ] Alertas en panel ADMIN al iniciar sesión

### 4.4 Actualización y rollback (Parte XVIII-bis §22.6)

- [ ] Documentar procedimiento: backup → pull → npm install → migrate → restart → health check → tests
- [ ] Documentar rollback: stop → checkout tag anterior → restaurar BD → start
- [ ] Probar actualización en entorno de staging

### 4.5 Despliegue en Raspberry Pi (opcional)

- [ ] Pi 4 (mínimo 4 GB) o Pi 5
- [ ] SSD USB 3.0 para `data/` (no microSD)
- [ ] Node 20 ARMv8 build oficial
- [ ] Caja con ventilador / disipador pasivo
- [ ] UPS mín. 600VA
- [ ] Configurar apagado automático si batería UPS < 30%

### 4.6 Capacitación y go-live

- [ ] Manual de usuario corto (5-10 páginas)
- [ ] Sesión de capacitación con la esposa (VENTAS/ADMIN)
- [ ] Sesión de capacitación con el dueño (TECNICO/ADMIN/VENTAS)
- [ ] Hoja de referencia rápida junto a cada dispositivo
- [ ] Procedimiento de soporte documentado

---

## Resumen de tests automatizados (33 casos)

### Fase 1
- [ ] T-001 Concurrencia: dos recepciones simultáneas → #001 y #002
- [ ] T-002 Idempotencia: doble clic en Cobrar → una sola venta
- [ ] T-003 Idempotencia: reconexión Socket.io no duplica
- [ ] T-004 Permisos: VENTAS intenta anular → 403
- [ ] T-005 Permisos: TECNICO intenta ver costos → 403
- [ ] T-006 Atomicidad: venta sin stock → 409, no descuenta
- [ ] T-007 Bimoneda: pago mixto correcto
- [ ] T-008 Bimoneda: abono Bs reduce saldo con tasa del abono
- [ ] T-009 Bimoneda: cambiar tasa no recalcula histórico
- [ ] T-010 Garantía: en plazo → POTENCIALMENTE_APLICA

### Fase 2
- [ ] T-011 Garantía: fuera plazo → NO_APLICA
- [ ] T-012 Garantía: mismo día → NO_APLICA
- [ ] T-013 Garantía: mojado → NO_APLICA
- [ ] T-014 Anulación: con cobro genera reverso
- [ ] T-015 Anulación: orden con repuesto NO devuelve
- [ ] T-016 Backup: .backup + restauración idéntica
- [ ] T-017 Resiliencia: apagar mitad cobro no confirma
- [ ] T-018 Caja: cierre con diferencia exige explicación
- [ ] T-019 Comprobantes: reimpresión conserva número
- [ ] T-020 Reportes: rentabilidad INCOMPLETA si falta costo

### Fase 3 (Nuevos v4.0)
- [ ] T-021 Trigger: transición RECIBIDA → ENTREGADA rechazada
- [ ] T-022 Trigger: ENTRADA con cantidad negativa rechazada
- [ ] T-023 Trigger: doble reverso rechazado
- [ ] T-024 Trigger: tasa unica activa garantizada
- [ ] T-025 CHECK: EGRESO sin categoria rechazado
- [ ] T-026 Concurrencia: edición simultánea → 409
- [ ] T-027 Seguridad: 5 intentos login bloquea 15 min
- [ ] T-028 Seguridad: Socket.io sin JWT rechazado
- [ ] T-029 Seguridad: reutilizar contraseña última 5 rechazado
- [ ] T-030 Seguridad: contraseña débil rechazada
- [ ] T-031 Idempotencia: `X-Client-Request-Id` repetido devuelve original
- [ ] T-032 Caja: cobro sin caja abierta → 422
- [ ] T-033 Anulaciones: `devuelto_tras_anulacion=true` genera AJUSTE

---

## Pilotos manuales

- [ ] P-001: Un día completo de operación real, caja cuadra en USD y Bs
- [ ] P-002: Una semana sin corrección manual en BD
- [ ] P-003: Caso real de garantía en plazo con inspección documentada
- [ ] P-004: Caso real de anulación con reverso explícito
- [ ] P-005: Restauración de backup de hace 7 días

---

## Progreso global

- **Fase 0:** 0 / 24 items
- **Fase 1:** 0 / 56 items
- **Fase 2:** 0 / 42 items
- **Fase 3:** 0 / 28 items
- **Fase 4:** 0 / 22 items
- **Tests:** 0 / 33
- **Pilotos:** 0 / 5

**Total: 0 / 210 items**

---

**Cómo usar este checklist:**

1. Marca `- [~]` al empezar un item.
2. Marca `- [x]` solo cuando esté implementado **Y** testeado.
3. Si un item se bloquea, abre un issue en el repo y continúa con otros.
4. No avances a la siguiente fase hasta que el criterio de avance se cumpla.
5. Al final de cada semana, imprime este checklist y revísalo con el equipo.
