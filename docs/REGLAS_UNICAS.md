# SamanDigital — Reglas Únicas del Proyecto

> **Archivo de referencia rápida.** Las reglas aquí listadas son **no negociables** y prevalecen sobre cualquier preferencia técnica de la IA programadora o del desarrollador. Toda decisión de implementación debe respetarlas. Para el detalle completo, consultar `SamanDigital_Especificacion_Unica_v4.0.md`.

**Versión:** 4.0 · **Fecha:** 15 dic 2026 · **Autoridad:** Especificación Única v4.0

---

## 1. Reglas de dinero (bimoneda)

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-D01 | Los precios y obligaciones se expresan **siempre en USD**. Bs es solo para cobros. | Evita ambigüedad de moneda base. | Parte VI §7.1 |
| R-D02 | USD y Bs **nunca se suman** en un único total de efectivo. | Mezclar monedas oculta descuadres. | Parte VI §7.1, Parte VII §8.1 |
| R-D03 | Toda operación con dinero usa `Decimal` (no `float`) en la app. SQLite REAL es solo almacenamiento. | IEEE 754 pierde precisión en sumas. | Parte XV §18.5 |
| R-D04 | Cada pago conserva la **tasa utilizada**. Cambiar la tasa del día **no recalcula** pagos históricos. | Histórico inmutable. | Parte VI §7.1 |
| R-D05 | Pago mixto = componentes independientes por moneda/método. **No existe** `metodo_pago='MIXTO'`. | El detalle se pierde si se colapsa. | Parte VI §7.3, Parte XV §18.2.11 |
| R-D06 | El vuelto se devuelve en la **misma moneda** del componente que produjo el exceso. Conversión cruzada fuera del MVP. | Evita pérdida cambiante silenciosa. | Parte VI §7.4 |
| R-D07 | Abonos se insertan como nuevos `pagos_movimientos` (tipo `ABONO`). **Nunca** se edita un campo `abonado_*`. | El saldo es calculado, no almacenado. | Parte VI §7.5 |
| R-D08 | Saldo pendiente = total − Σ(abonos + reversos). Se calcula vía vista `ordenes_saldo`. | Trazabilidad matemática. | Parte XV §18.3 |
| R-D09 | Redondeo: USD 2 decimales half-up. Bs 2 decimales (configurable `decimales_bs`). Ajuste visible en último abono. | BCV permite ambos; default 2. | Parte VI §7.6 |
| R-D10 | USDT se contabiliza como USD en caja pero **se separa en el arqueo** (`tratamiento_usdt='SEPARADO_ARQUEO'`). | No es efectivo físico. | Parte VII §8.4, Parte XXII |

## 2. Reglas de inventario

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-I01 | El stock **no se edita directamente**. Toda variación genera `movimientos_inventario`. | Trazabilidad obligatoria. | Parte IV §5.4 |
| R-I02 | **No se permite stock negativo.** Venta/consumo que llevara a stock < 0 se rechaza antes de confirmar. |atomicidad. | Parte IV §5.4, Parte VIII §9.3 |
| R-I03 | `cantidad` en movimientos tiene **signo según tipo** (validado por trigger `trg_mi_signo_valido`). | Evita bugs de signo. | Parte XV §18.2.6 |
| R-I04 | Repuestos consumidos en taller se asocian a la orden vía `ordenes_repuestos` y descuentan stock con tipo `CONSUMO_TALLER`. | Vincula consumo con trabajo. | Parte IV §5.4 |
| R-I05 | El técnico selecciona repuestos **sin ver costos**. Costos solo visibles para `ADMIN`. | Confidencialidad comercial. | Parte II §3.1, Parte IV §5.4 |
| R-I06 | Cada `ventas_items` conserva `precio_unitario` y `costo_unitario` **históricos**. Cambios de precio no alteran ventas pasadas. | Histórico inmutable. | Parte IV §5.4 |
| R-I07 | Si falta el costo, la venta es posible pero la rentabilidad queda marcada `INCOMPLETA` (no exacta). | Honestidad del reporte. | Parte IV §5.5 |

## 3. Reglas de órdenes de servicio

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-O01 | El correlativo `numero_orden` se genera **transaccionalmente** vía tabla `secuencias` con `BEGIN IMMEDIATE`. No `MAX+1`. | Evita duplicados en concurrencia. | Parte V §6.1, Parte XV §18.2.5 |
| R-O02 | El correlativo **no se reutiliza** aunque la orden se anule. | Trazabilidad. | Parte V §6.1 |
| R-O03 | Solo se permiten las transiciones de estado definidas (ver Parte V §6.8). Trigger `trg_ordenes_transicion_valida` rechaza cualquier otra. | Estado consistente. | Parte V §6.8, Parte XV §18.2.7 |
| R-O04 | `ENTREGADA` es terminal: no se desentrega editando `fecha_salida`. Una devolución genera una **nueva operación vinculada**. | Histórico inmutable. | Parte X §11.2, §11.3 |
| R-O05 | Pasar a `ENTREGADA` requiere pago completo **o** excepción `ADMIN` con `motivo_excepcion_entrega` + `fecha_limite_pago`. | Deuda siempre documentada. | Parte V §6.9, Parte VI §7.5 |
| R-O06 | `precio_usd` evoluciona durante el ciclo. Cada cambio inserta en `ordenes_historial_precios`. | Auditar cambios de precio. | Parte XV §18.2.9 |
| R-O07 | USD 5 de revisión se **absorben** si el cliente aprueba la reparación. Si no aprueba, se cobran USD 5. | Política comercial cerrada. | Parte V §6.6 |
| R-O08 | Diagnóstico anticipado pagado → al aprobar reparación, el abono **se aplica al total**. No se devuelve ni se cobra de nuevo. | Cierra el caso borde. | Parte V §6.6 |
| R-O09 | `incluye_vidrio_templado` admite 3 estados: NULL (no aplica), FALSE (no incluye), TRUE (incluye). | Tres estados distintos. | Parte IX §10.1 |
| R-O10 | `tipo_orden` distingue `NORMAL` de `RECLAMACION_GARANTIA`. Las reclamaciones tienen `orden_original_id`. | Filtrado y reportes separados. | Parte XV §18.2.7 |

## 4. Reglas de caja

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-C01 | Caja bimoneda: USD y Bs **separados**, por método de pago. Nunca sumar. | Arqueo correcto. | Parte VII §8.1 |
| R-C02 | Apertura con saldos reales separados por método/moneda. Los métodos digitales (Zelle, Pago Móvil) arrancan en 0. | Su saldo vive fuera de la caja física. | Parte VII §8.1 |
| R-C03 | Cierre con esperado vs real por método/moneda. Si la diferencia > tolerancia, `explicacion_diferencia` obligatoria. | Detecta descuadres. | Parte VII §8.5 |
| R-C04 | Después del cierre, **no se editan** movimientos. Correcciones van como ajuste en la caja del día que se hace la corrección. | Histórico inmutable. | Parte VII §8.5 |
| R-C05 | Operaciones de cobro/egreso requieren `caja_diaria.estado='ABIERTA'`. Si no, HTTP 422. | No operar sin caja. | Parte VIII §9.2 |
| R-C06 | Cada cobro, egreso, vuelto o reverso genera automáticamente entrada en `caja_movimientos` con `tipo_movimiento`. | Arqueo separa tipos. | Parte VII §8.2, Parte XV §18.2.12 |
| R-C07 | Egresos de `VENTAS` limitados a `limite_egreso_ventas_usd` (default USD 20). Por encima requiere `ADMIN`. | Control delegado. | Parte VII §8.6, Parte XXII |

## 5. Reglas de seguridad y permisos

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-S01 | **Cuentas individuales.** Prohibidos usuarios compartidos (`admin`, `ventas`, `tecnico`). Cada persona tiene su cuenta. | Trazabilidad de quién hace qué. | Parte II §3.2 |
| R-S02 | Los permisos **se validan en el backend en cada petición**, no solo ocultando botones. Cualquier intento se loguea. | Frontend es cosmético. | Parte II §3.5 |
| R-S03 | Contraseñas: mínimo 10 chars, mix mayúsculas/minúsculas/dígitos/símbolos. No reutilizar últimas 5 (`password_history`). | Resistencia a ataques. | Parte XIV-bis §16.1 |
| R-S04 | Rate limiting: 5 intentos login / 15 min / IP+username. Bloqueo persistente en `usuarios.bloqueado_hasta`. | Anti fuerza bruta. | Parte XIV-bis §16.2 |
| R-S05 | JWT access 15 min + refresh 7 días. Refresh almacenado en tabla `sesiones`. | Sesiones revocables. | Parte XIV-bis §16.8 |
| R-S06 | Socket.io **requiere JWT en handshake**. Sin token, conexión rechazada. | WS sin auth = bypass. | Parte XIV-bis §16.4 |
| R-S07 | `logs_auditoria` redacta campos sensibles (`password`, `token`, etc.) antes de insertar. | No filtrar secretos. | Parte XIV-bis §16.5 |
| R-S08 | Todas las consultas SQL usan placeholders (`?`). **Prohibido** concatenar strings. | Anti inyección. | Parte XIV-bis §16.6 |
| R-S09 | Sesiones simultáneas máx. 3 por usuario. Al exceder, la más antigua se revoca. | Flexibilidad + control. | Parte XIV-bis §16.9 |
| R-S10 | Timeout: ADMIN 30 min inactividad, VENTAS 8h, TECNICO 4h. | Limpieza de sesiones. | Parte XIV-bis §16.8 |

## 6. Reglas de auditoría y anulaciones

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-A01 | **Nada financiero se borra.** Toda anulación genera un reverso (signo opuesto) vinculado al original. | Trazabilidad SENIAT. | Parte X §11.1 |
| R-A02 | Anular exige `ADMIN`, `motivo_anulacion` y registro en `logs_auditoria`. | No borrado silencioso. | Parte X §11.1 |
| R-A03 | **No se permite doble reverso.** Trigger `trg_pm_no_doble_reverso` lo impide. | Evita fraudes. | Parte XV §18.2.11 |
| R-A04 | Anular orden con repuesto instalado **no devuelve el repuesto automáticamente**. El `ADMIN` marca uno por uno con `devuelto_tras_anulacion`. | El repuesto puede estar dañado. | Parte X §11.2, Parte XV §18.2.8 |
| R-A05 | `logs_auditoria` se conservan **indefinidamente**. `request_log` se purga a las 24h. | Base SENIAT vs eficiencia. | Parte XIV-bis §16.11 |
| R-A06 | Toda operación crítica registra: usuario, fecha/hora servidor, IP, payload saneado, `client_request_id`. | Trazabilidad completa. | Parte XV §18.2.16 |

## 7. Reglas de concurrencia e idempotencia

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-N01 | Toda escritura envía `X-Client-Request-Id` (UUID). El backend lo busca en `request_log` antes de ejecutar. | Anti duplicados (doble clic, reconexión). | Parte XIV-ter §17.5, Parte XIV §15.6 |
| R-N02 | `ordenes_servicio` tiene `version`. UPDATE con `WHERE version = ?`. Si 0 filas, HTTP 409. | Edición concurrente detectable. | Parte XIV-bis §16.7 |
| R-N03 | Operaciones críticas (crear orden, cobrar, anular) usan `BEGIN IMMEDIATE`. | Detecta contención temprano. | Parte XIV §15.5 |
| R-N04 | SQLite en modo WAL. `busy_timeout = 5000ms`. | Evita `database is locked`. | Parte XIV §15.5, schema.sql |

## 8. Reglas de UX/UI

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-U01 | Botones mínimo **44×44 px**. Targets táctiles separados. | Tablet usable. | Parte XIV §15.3, Parte XVI §19.6 |
| R-U02 | Sin gráficos pesados, sin dashboards ostentosos. Tablas compactas. | El negocio no necesita bling. | Parte I §1.5, Parte XIII §14.2 |
| R-U03 | Formularios cortos, agrupados por contexto. Tipografía sans-serif ≥16px. Contraste AA. | Pantalla táctil + lectura rápida. | Parte XIV §15.3 |
| R-U04 | Indicador de conexión Socket.io (verde/rojo) siempre visible. | El usuario sabe si está online. | Parte XVI §19.6 |
| R-U05 | Mensajes de error específicos y accionables. Estado vacío útil. | UX decente. | Parte XVI §19.6 |
| R-U06 | Confirmación visual tras cada escritura (toast). | Feedback inmediato. | Parte XVI §19.6 |

## 9. Reglas operativas

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-O01 | Backup con `sqlite3 .backup` (API nativa, no bloqueante). **Prohibido** `VACUUM INTO` o copiar archivo en uso. | Evita copia inconsistente. | Parte XIV §15.4, Parte XVIII-bis §22.3 |
| R-O02 | Restauración probada en entorno separado **antes** de producción, y luego mensualmente. | No basta con tener backup. | Parte XVIII-bis §22.4 |
| R-O03 | Migraciones versionadas en `migrations/`. Tabla `schema_migrations` de control. Idempotentes. | Evolución del esquema sin dolor. | Parte XVIII-bis §22.2 |
| R-O04 | Primer ADMIN creado con `npm run bootstrap:admin`. `reset_password=1` fuerza cambio en primer login. | Chicken-and-egg resuelto. | Parte XVIII-bis §22.1 |
| R-O05 | `.env` nunca se commitea. Solo `.env.example`. Secretos generados fuera del servidor. | No filtrar credenciales. | Parte XXII §23.2 |
| R-O06 | `PRAGMA integrity_check` al arrancar si `DB_INTEGRITY_CHECK_ON_BOOT=true`. Aborta si falla. | Detectar BD corrupta antes de operar. | Parte XIV-bis §16.10 |
| R-O07 | Sistema arranca con systemd. `Restart=on-failure`. Auto-arranque al reiniciar la PC. | Operación 24/7. | Parte XVIII-bis §22.5 |

## 10. Reglas de WhatsApp y comprobantes

| # | Regla | Razón | Ref. spec |
|---|---|---|---|
| R-W01 | Botón WhatsApp abre `wa.me/<telefono_normalizado>?text=<msg>`. **No** marca "enviado" automáticamente. | No podemos saber si se envió. | Parte XII §13.2 |
| R-W02 | El sistema registra `aviso_iniciado_en` (auto al clic) y `cliente_avisado_en` (confirmación manual del usuario). | Trazabilidad honesta. | Parte XII §13.2 |
| R-W03 | Comprobantes internos con correlativo no reutilizable. Reimpresión conserva número y marca "COPIA". | Control interno. | Parte XI §12.1, §12.4 |
| R-W04 | Comprobantes llevan leyenda **"Comprobante interno de control — No es factura fiscal"**. | No es factura SENIAT. | Parte XI §12.1, Parte XIII §14.3 |
| R-W05 | `comprobantes_internos` con `referencia_tipo` (`venta`/`orden`/`caja`) + `referencia_id`. Ambos obligatorios. | Desambigua el ID. | Parte XV §18.2.14 |

---

## Resumen ejecutivo (las 10 reglas más críticas)

Si solo recuerdas 10 reglas, que sean estas:

1. **Cuentas individuales.** Sin usuarios compartidos. (R-S01)
2. **Permisos en backend.** Frontend oculta, no autoriza. (R-S02)
3. **Dinero con Decimal.** REAL es solo almacenamiento. (R-D03)
4. **USD y Bs nunca se suman.** Caja separada por moneda/método. (R-D02)
5. **Nada se borra.** Toda anulación genera reverso. (R-A01)
6. **Stock no negativo.** Movimientos con signo validado por trigger. (R-I02, R-I03)
7. **Correlativos transaccionales.** Tabla `secuencias` con `BEGIN IMMEDIATE`. (R-O01)
8. **Idempotencia obligatoria.** `X-Client-Request-Id` en toda escritura. (R-N01)
9. **Backup con `.backup`.** Prohibido copiar archivo o `VACUUM INTO`. (R-OP01)
10. **WhatsApp no miente.** No marca "enviado" automáticamente. (R-W01)

---

**Fin de REGLAS_UNICAS.md.** Para el detalle de cada regla, ir a la sección referenciada de `SamanDigital_Especificacion_Unica_v4.0.md`.
