# SamanDigital — Prompt Condensado para IA Programadora

> **Este archivo es la versión corta del spec, optimizada para alimentar a una IA de programación (Claude, GPT, Cursor, etc.) al iniciar cada sesión de desarrollo.** Contiene lo mínimo indispensable para que la IA construya correctamente. Para el detalle completo, referir a `SamanDigital_Especificacion_Unica_v4.0.md` y a `REGLAS_UNICAS.md`.

**Versión:** 4.0 · **Proyecto:** SamanDigital · **Stack:** Node.js + Express + SQLite + Socket.io + React + Vite

---

## Contexto del proyecto (1 párrafo)

SamanDigital es un pequeño negocio venezolano de telefonía móvil con 3 líneas: **venta de accesorios**, **venta de equipos nuevos** y **servicio técnico** (cambios de pantalla, pines, diagnósticos). Lo operan dos personas: la esposa (mostrador/admin) y el dueño (taller/cubre mostrador). El sistema debe gestionar recepción y reparación de equipos, inventario, ventas POS, caja bimoneda (USD + Bs), garantías de pantalla, anulaciones auditables y reportes. Funciona en red local Wi-Fi (PC servidor + tablet cliente) sin depender de internet externo, salvo para abrir WhatsApp.

## Stack técnico

| Capa | Tecnología | Notas |
|---|---|---|
| Frontend | React + Vite | Build estático servido desde Express |
| Backend | Node.js 20 + Express | Mismo lenguaje que frontend |
| DB | SQLite + WAL + better-sqlite3 | Un solo archivo, bajo consumo |
| Tiempo real | Socket.io | Sincronización PC ↔ tablet |
| Auth | JWT (access 15min + refresh 7d) + bcrypt cost 12 | |
| Validación | Zod (compartido frontend/backend) | |
| Testing | Vitest + Jest/Supertest + Playwright | |
| Money | `decimal.js` en app, REAL en SQLite | **Nunca float para dinero** |

## Reglas críticas (las 10 no negociables)

1. **Cuentas individuales.** Prohibidos usuarios compartidos. Cada persona = su cuenta + roles acumulables.
2. **Permisos en backend.** Frontend oculta, no autoriza. Cualquier intento se loguea en `logs_auditoria`.
3. **Dinero con `Decimal`.** REAL en SQLite es solo almacenamiento. App siempre redondea a 2 decimales antes de escribir.
4. **USD y Bs nunca se suman.** Caja bimoneda: saldos separados por moneda y método.
5. **Nada se borra.** Toda anulación = reverso con signo opuesto vinculado al original.
6. **Stock no negativo.** Movimientos con signo validado por trigger. `VENTA`/`CONSUMO_TALLER` siempre negativos.
7. **Correlativos transaccionales.** Tabla `secuencias` + `BEGIN IMMEDIATE` + `UPDATE valor = valor + 1`. **No** `MAX+1`.
8. **Idempotencia obligatoria.** Cabecera `X-Client-Request-Id` (UUID) en toda escritura. Buscar en `request_log` antes de ejecutar.
9. **Backup con `sqlite3 .backup`.** Prohibido copiar archivo en uso o `VACUUM INTO`.
10. **WhatsApp no miente.** Botón abre `wa.me`, **no** marca "enviado" automáticamente. Solo registra `aviso_iniciado_en` (auto) y `cliente_avisado_en` (manual).

## Roles y permisos

| Rol | Ve costos | Ve caja | Anula | Crea orden | Toma técnica | Cobra |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| `ADMIN` | Sí | Completa | Sí | Sí | Sí | Sí |
| `VENTAS` | No | Resumen | No | Sí | No | Sí |
| `TECNICO` | No | No | No | No | Sí | No |

Asignación inicial: esposa = ADMIN + VENTAS (PC); dueño = ADMIN + TECNICO + VENTAS (tablet).

## Estados de orden (máquina de estados)

```
RECIBIDA → EN_REVISION → PENDIENTE_APROBACION → EN_REPARACION → LISTA → ENTREGADA
                              ↓                    ↓
                          NO_REPARADA          NO_REPARADA
                              ↓
                          ENTREGADA

Cualquier estado no terminal → ANULADA (solo ADMIN + motivo)
```

Trigger `trg_ordenes_transicion_valida` rechaza cualquier otra transición.

## Modelo de datos (alto nivel)

Tablas principales (ver `schema.sql` para DDL completo):

- `usuarios` + `usuarios_roles` + `password_history` + `sesiones`
- `clientes` (con UNIQUE(nacionalidad, cedula))
- `categorias` + `productos`
- `secuencias` (correlativos: ORDEN, VENTA, COMPROBANTE)
- `movimientos_inventario` (signo por tipo, trigger valida)
- `ordenes_servicio` (con `tipo_orden`, `version`, `estado`)
- `ordenes_repuestos` + `ordenes_historial_precios`
- `ventas` (con `estado`, `descuento_usd`) + `ventas_items` (con `serial_asignado`)
- `pagos_movimientos` (con `categoria_egreso`, `reverso_de`) + `pagos_componentes`
- `caja_diaria` + `caja_saldos_iniciales` + `caja_movimientos` (con `tipo_movimiento`)
- `tasas_cambio` (trigger garantiza una sola activa)
- `comprobantes_internos` (con `referencia_tipo` + `referencia_id`)
- `garantia_reclamaciones`
- `logs_auditoria` (payloads saneados) + `request_log`
- `configuracion` (clave-valor tipado)

Vistas: `productos_stock`, `ordenes_saldo`, `clientes_estado_credito`, `tasa_activa`.

Triggers: 6 (transición estados, version orden, signo movimientos, doble reverso, tasa unica x2).

## Endpoints REST principales

- `POST /api/auth/login|refresh|logout|cambiar-password`
- `GET/POST/PATCH /api/usuarios` (ADMIN)
- `GET/POST/PATCH /api/clientes`
- `GET/POST/PATCH /api/productos` (POST/PATCH ADMIN)
- `POST /api/productos/import-csv` (ADMIN)
- `GET /api/productos/stock-bajo`
- `POST /api/movimientos-inventario` (ADMIN)
- `GET/POST /api/ordenes` · `GET/PATCH /api/ordenes/:id`
- `POST /api/ordenes/:id/repuestos|aviso-whatsapp|cliente-avisado|anular`
- `GET/POST /api/ventas` · `GET /api/ventas/:id`
- `POST /api/ventas/:id/anular|reimprimir-comprobante`
- `POST /api/pagos/abono|egreso|ingreso-extra`
- `GET /api/caja/actual` · `POST /api/caja/apertura|cierre`
- `GET /api/caja/movimientos`
- `GET /api/tasas/activa` · `POST /api/tasas` (ADMIN)
- `GET /api/garantias/evaluar/:orden_id` · `POST /api/garantias/reclamacion` · `PATCH /api/garantias/:id/decision`
- `GET /api/reportes/diario|semanal|rentabilidad|morosos|auditoria`
- `GET/PATCH /api/configuracion` (ADMIN)
- `GET /api/comprobantes/:numero`
- `GET /api/health`

Cabeceras obligatorias en escritura: `Authorization: Bearer <jwt>`, `X-Client-Request-Id: <uuid>`, `Content-Type: application/json`.

## Eventos Socket.io

- `orden:creada`, `orden:estado-actualizado`, `orden:precio-actualizado`, `orden:trabajo-actualizado`
- `pago:registrado`, `inventario:movimiento`, `caja:movimiento`, `configuracion:actualizada`
- `auth:expired`, `conexion:estado`

## Cobro atómico (12 pasos en una transacción `BEGIN IMMEDIATE`)

1. Reservar `numero_venta` desde `secuencias`
2. INSERT `ventas` con `estado='COMPLETADA'`, `descuento_usd`, `tasa_cambio`, etc.
3. INSERT `ventas_items` (uno por producto, con precio/costo históricos, `serial_asignado` si aplica)
4. Si hay servicio: vincular `orden_id` en `ventas_items`
5. INSERT `movimientos_inventario` tipo VENTA (cantidad negativa) por cada producto
6. INSERT `pagos_movimientos` (tipo VENTA o REPARACION)
7. INSERT `pagos_componentes` (uno por componente del pago mixto)
8. INSERT `caja_movimientos` (tipo COBRO, uno por componente; tipo VUELTO si aplica)
9. Si era servicio: UPDATE orden a ENTREGADA + `fecha_salida`
10. Reservar `comprobantes_internos.numero` desde `secuencias`; INSERT comprobante con `referencia_tipo='venta'`
11. INSERT `logs_auditoria` con payload saneado
12. `COMMIT` o `ROLLBACK` si cualquier paso falla

**Validar antes de empezar:** existe `caja_diaria.estado='ABIERTA'`. Si no, HTTP 422.

## Reglas de dinero específicas

- USD 2 decimales half-up. Bs 2 decimales (configurable `decimales_bs`).
- Tasa por componente de pago (no tasa global). Cambiar tasa **no** recalcula histórico.
- Abono en Bs → reduce saldo USD usando **tasa del abono**.
- Vuelto en misma moneda del componente que produjo exceso.
- USDT en caja como USD, **separado en arqueo** (`tratamiento_usdt='SEPARADO_ARQUEO'`).
- Saldo = `precio_usd - Σ(abonos + reversos)`, calculado vía vista `ordenes_saldo`.

## Reglas de seguridad

- Password: min 10 chars, mix (may/min/dig/simb). No reutilizar últimas 5 (`password_history`).
- Rate limit login: 5 intentos / 15 min / IP+username. Bloqueo en `usuarios.bloqueado_hasta`.
- JWT access 15min, refresh 7d. Refresh en tabla `sesiones`. Máx 3 sesiones por usuario.
- Socket.io requiere JWT en handshake.
- Logs de auditoria: redactar `password`, `token`, `secret` antes de insertar.
- Todas las consultas SQL parametrizadas (`?`). **Prohibido** concatenar strings.
- `ordenes_servicio.version` + `WHERE version=?` para concurrencia optimista.
- Sesiones timeout: ADMIN 30min, VENTAS 8h, TECNICO 4h.

## UX/UI

- Botones mín. 44×44 px.
- Sin dashboards ostentosos. Tablas compactas.
- Tipografía sans-serif ≥16px. Contraste AA.
- Indicador de conexión Socket.io (verde/rojo) siempre visible.
- Toast tras cada escritura. Mensajes de error específicos.
- Formularios cortos, agrupados.

## Orden de desarrollo (Fases)

**Fase 0 (1-2 días):** setup proyecto, DB (schema.sql + seed.sql), .env, bootstrap admin, server skeleton, health check. Ver `CHECKLIST_DESARROLLO.md` Fase 0.

**Fase 1 (2-3 semanas):** auth + usuarios + clientes + órdenes + etiqueta + cola técnico + cobro simple + WhatsApp + historial. Criterio: 1 semana de uso real sin errores. Ver `CHECKLIST_DESARROLLO.md` Fase 1.

**Fase 2 (1-2 semanas):** inventario completo + POS + caja bimoneda + tasas + pagos mixtos + abonos + egresos + comprobantes. Criterio: 1 semana con caja cuadrando. Ver `CHECKLIST_DESARROLLO.md` Fase 2.

**Fase 3 (1-2 semanas):** garantía + anulaciones auditadas + reportes + backup automático + rentabilidad. Criterio: 2 semanas estables en uso real. Ver `CHECKLIST_DESARROLLO.md` Fase 3.

**Fase 4 (1 semana):** migraciones + systemd + logging + monitoreo + actualización/rollback + capacitación. Ver `CHECKLIST_DESARROLLO.md` Fase 4.

## Archivos de referencia

| Archivo | Para qué |
|---|---|
| `SamanDigital_Especificacion_Unica_v4.0.md` | Spec completo (2554 líneas, 31 secciones) |
| `REGLAS_UNICAS.md` | Reglas no negociables, referencia rápida |
| `CHECKLIST_DESARROLLO.md` | Progreso tachable por fases |
| `QUICKSTART.md` | Cómo arrancar el proyecto paso a paso |
| `DECISIONES_PENDIENTES.md` | 2 decisiones de negocio que faltan |
| `schema.sql` | DDL SQLite v4.0 (25 tablas, 6 triggers, 4 vistas) |
| `seed.sql` | Datos iniciales (29 config, 7 categorias, admin) |
| `.env.example` | Plantilla de variables de entorno |

## Cómo usar este prompt

1. Al iniciar una sesión de desarrollo con la IA, pega este archivo completo.
2. Indica en qué fase y item del `CHECKLIST_DESARROLLO.md` estás trabajando.
3. La IA puede consultar `schema.sql` y `REGLAS_UNICAS.md` para detalle.
4. Tras cada cambio, la IA debe ejecutar la suite de tests relevante (T-001 a T-033).
5. Si surge una duda de negocio, consultar `DECISIONES_PENDIENTES.md`.

## Lo que NO se debe hacer

- **No** agregues features que están en Parte XXIII (Fuera de alcance): multi-sucursal, contabilidad completa, app móvil nativa, edición offline, WhatsApp Business API, ESC/POS silencioso, conversión de vuelto entre monedas, multi-idioma, dashboard con gráficos pesados, multi-tasa paralela.
- **No** uses `MAX(id)+1` para correlativos. Usa `secuencias`.
- **No** uses `float` para dinero. Usa `Decimal`.
- **No** edites `abonado_*` o `saldo_pendiente_*`. Se calculan.
- **No** ocultes botones como única validación de permisos. Valida en backend.
- **No** marques WhatsApp como "enviado" automáticamente.
- **No** copies el archivo `.db` para backup. Usa `sqlite3 .backup`.
- **No** edites la BD directamente para corregir datos. Usa reversos.
- **No** reinicies correlativos al cambiar de año.
- **No** permitas sesiones simultáneas > 3 por usuario.
- **No** uses `MIXTO` como método de pago. Usa componentes.
- **No** generes QR en etiquetas si no hay función de escaneo.

---

**Fin del prompt condensado. Para detalle de cualquier punto, referir al spec completo o a los archivos de referencia.**
