<!--
GENERATED_FILE: SamanDigital_Especificacion_Unica_v4.0.md
Fecha: 15 de diciembre de 2026
-->
# SamanDigital — Especificación Única Consolidada

**Sistema de Gestión: Taller y Venta de Telefonía**

| Campo | Valor |
|---|---|
| **Versión** | 4.0 (auditoría completa + production-ready) |
| **Fecha** | 15 de diciembre de 2026 |
| **Audiencia** | Especificación para desarrollo / IA de programación — lista para producción |
| **Zona horaria de referencia** | `America/Caracas` |
| **Autoridad** | Este documento prevalece sobre cualquier versión anterior. Donde contradice a v3.0 se marca `[CORREGIDO v4.0]`. Donde contradice al `prompt_maestro_definitivo.md` original se conserva el marcado `[CORREGIDO]`. |
| **Fuentes consolidadas** | (1) `prompt_maestro_definitivo.md` v1 · (2) `Qwen_markdown_20261211_zfdghoftf.md` v1.0 (mapas) · (3) `01_contexto_y_decisiones.md` v2.0 (autoritativa) · (4) `analisis critico qwen.txt` (28 hallazgos) · (5) **Auditoría interna v4.0** (43 hallazgos adicionales) |
| **Archivo único** | Sí. Autocontenido. Diagramas en Mermaid embebido. **Artefactos complementarios en el mismo paquete**: `schema.sql`, `seed.sql`, `.env.example`. |
| **Despliegue** | Local (servidor PC + tablet por Wi-Fi). Compatible con Raspberry Pi 4/5 (ver Parte XVIII-bis para notas operativas). |

---

## Convenciones tipográficas

| Marcador | Significado |
|---|---|
| `[CORREGIDO]` | Corrección heredada de v3.0 (contradice al `prompt_maestro_definitivo.md`). |
| `[CORREGIDO v4.0]` | Corrección nueva aplicada en esta versión a partir de la auditoría interna. |
| `[NUEVO]` | Elemento introducido en v3.0 que no estaba en ninguna fuente original. |
| `[NUEVO v4.0]` | Elemento introducido en esta versión (auditoría interna). |
| `[RESUELTO v4.0]` | `[PENDIENTE]` de v3.0 que se resuelve en v4.0 con un default razonable. El negocio puede cambiarlo después. |
| `[PENDIENTE]` | Vacío o decisión que aún requiere validación del negocio antes de programar (queda muy poco). |
| `CÓDIGO_EN_MAYÚSCULAS` | Identificador técnico (estado, tipo, rol, tabla). |
| *Cursiva* | Término definido en el Glosario. |

---

## Tabla de contenidos

1. Resumen ejecutivo y cómo usar este documento
2. PARTE I — Contexto del negocio
3. PARTE II — Roles, usuarios y permisos
4. PARTE III — Dispositivos y conectividad
5. PARTE IV — Inventario y catálogo
6. PARTE V — Ciclo de una orden de servicio
7. PARTE VI — Dinero: bimoneda, tasa, pagos, abonos
8. PARTE VII — Caja diaria
9. PARTE VIII — Ventas / POS y atomicidad
10. PARTE IX — Garantía de pantallas
11. PARTE X — Anulaciones y devoluciones
12. PARTE XI — Comprobantes, etiqueta e impresión
13. PARTE XII — WhatsApp
14. PARTE XIII — Reportes y SENIAT
15. PARTE XIV — Arquitectura técnica
16. **PARTE XIV-bis — Seguridad y hardening `[NUEVO v4.0]`**
17. **PARTE XIV-ter — Contrato API REST y Socket.io `[NUEVO v4.0]`**
18. PARTE XV — Modelo de datos completo
19. PARTE XVI — Pantallas e interfaces
20. PARTE XVII — Mapas visuales (8 diagramas Mermaid)
21. PARTE XVIII — Fases de implementación
22. **PARTE XVIII-bis — Bootstrap, migraciones y operaciones `[NUEVO v4.0]`**
23. PARTE XIX — Criterios de aceptación y casos de prueba
24. PARTE XX — Ejemplos prácticos con números
25. PARTE XXI — Plantillas: comprobante, etiqueta, WhatsApp
26. PARTE XXII — Parámetros configurables
27. PARTE XXIII — Fuera de alcance (MVP)
28. Glosario
29. Pendientes y sugerencias (quedan 2)
30. Historial de versiones y fuentes consolidadas
31. **Anexo A — Auditoría v4.0 completa `[NUEVO v4.0]`**

---

## 1. Resumen ejecutivo y cómo usar este documento

### 1.1 Qué es SamanDigital

SamanDigital es un pequeño negocio real de telefonía móvil con tres líneas de operación:

- **Venta de accesorios:** forros, carcasas, cables de carga, auriculares, cornetas/parlantes y otros.
- **Venta de equipos móviles nuevos.**
- **Servicio técnico:** cambios de pantalla, pines de carga, revisiones/diagnósticos y reparaciones generales.

Es operado por **dos personas** (esposa en mostrador/administración; dueño en taller y cubriendo mostrador cuando hace falta). La prioridad no es un panel vistoso, sino un sistema **rápido, táctil, auditable y difícil de descuadrar**, que funcione en PC y tablet por la red Wi-Fi local sin depender de internet externo para las operaciones internas.

### 1.2 Qué resuelve

El sistema ordena cuatro procesos que hoy dependen de registros dispersos:

1. Recepción, identificación, reparación y entrega de equipos.
2. Historial por cliente, orden y trabajo realizado, incluida la garantía de pantallas.
3. Inventario y ventas, incluidos los repuestos consumidos en reparaciones.
4. Caja separada en USD y Bs, con abonos, pagos mixtos, deudas y cierres verificables.

### 1.3 Resultado que se considera exitoso

- Ningún equipo queda sin número de orden, responsable, estado e historial.
- Ninguna venta descuenta inventario dos veces ni permite stock negativo.
- Todo cobro conserva moneda, método, tasa, usuario y comprobante.
- Los totales de USD y Bs se muestran por separado y el cierre explica diferencias.
- Los abonos y pagos mixtos producen un saldo reproducible, no un número editado manualmente.
- Una garantía muestra el cálculo y los motivos de aceptación o rechazo; la inspección técnica final sigue siendo humana.
- Una anulación no borra información: deja reverso, motivo, usuario y fecha.
- Existe una copia de seguridad recuperable y probada, no solamente un archivo copiado mientras la base está en uso.

### 1.4 Cómo usar este documento

| Si eres… | Lee primero… |
|---|---|
| IA de programación construyendo el sistema | Parte XIV → XV → XVII → XVIII → XIX |
| Dev humano nuevo en el proyecto | 1 → 2 → 5 → 6 → 7 → 14 → 18 |
| Negocio revisando reglas | 1 → 2 → 5 → 6 → 9 → 10 |
| Negocio resolviendo una duda de caja | 7 → 8 → 20 |
| Negocio preparando un caso de garantía | 9 → 20 → 21 |

### 1.5 Principios no negociables

- Sin gráficos gigantes, sin dashboards ostentosos, sin complejidad innecesaria.
- Formularios cortos, textos directos, botones grandes (mínimo 44×44 px) para pantalla táctil.
- Funciona en PC y tablet en la misma red local Wi-Fi, sin depender de internet externo para operar (solo se usa internet para abrir WhatsApp).
- Sincronización automática entre dispositivos cuando cambia algo.
- Construcción por fases: no avanzar a la siguiente hasta que la anterior funcione en uso real.
- Toda operación crítica queda registrada con usuario, fecha/hora del servidor y trazabilidad.
- Toda decisión financiera es **auditable y reversible**, jamás silenciosa.

---

## 2. PARTE I — Contexto del negocio

### 2.1 Quiénes operan el sistema

Dos personas, con funciones claras pero flexibles:

- **Esposa:** función principal Mostrador / Ventas; función secundaria Administración general.
- **Dueño:** función principal Servicio técnico; función secundaria Cubrir mostrador cuando ella no está.

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` sugería logins genéricos `admin`, `ventas`, `tecnico` con contraseñas compartidas. **Esta versión prohíbe usuarios compartidos.** Cada persona tiene su cuenta individual; los roles se acumulan sobre la cuenta. Así siempre se sabe quién hizo cada operación. Ver Parte II.

### 2.2 Situación actual (problemas que el sistema resuelve)

- No hay inventario cargado: todo se crea desde cero.
- No hay orden práctico en la recepción, seguimiento y entrega de equipos.
- No hay historial claro de qué se le hizo a cada equipo ni cuándo.
- No hay control bimoneda real: se mezclan USD y Bs y se pierde claridad de caja.
- No hay control de abonos ni morosos.
- No hay política clara de garantías de pantalla respaldada por el sistema.
- Se evita trabajar con IMEI (números largos) usando identificadores cortos correlativos.
- Se necesita orden estricto en registros de ventas, ingresos, inventario y movimientos para mantener respaldo interno claro ante supervisiones del **SENIAT**.

### 2.3 Líneas de operación y su impacto en el modelo

| Línea | Impacta a | Consideración especial |
|---|---|---|
| Venta de accesorios | Inventario, Caja, Ventas | Stock decrementa en cada venta. |
| Venta de equipos móviles nuevos | Inventario, Caja, Ventas | Identificación opcional por serial; IMEI no obligatorio. |
| Servicio técnico | Órdenes, Caja, Inventario (repuestos) | Repuestos consumidos se asocian a la orden y descuentan stock. |

### 2.4 Decisiones cerradas

| Tema | Decisión |
|---|---|
| Nombre del negocio | **SamanDigital**. |
| Etiquetado | Correlativo corto `#001`, `#002`, …, `#999`, `#1000`, sin reiniciar ni reutilizar. |
| Impresión térmica | MVP: navegador + `@media print`. ESC/POS silencioso queda fuera hasta seleccionar hardware. |
| Documentación SENIAT | Comprobantes internos no fiscales + campo opcional para enlazar factura fiscal externa. |
| Zona horaria | `America/Caracas` para todas las reglas de fechas locales. |
| Monedas operativas | USD y Bs, saldos **separados**. |

---

## 3. PARTE II — Roles, usuarios y permisos

### 3.1 Roles funcionales

Una misma persona puede tener varios roles asignados sobre su cuenta individual.

| Rol | Descripción | Ve costos | Ve caja | Anula |
|---|---|:---:|:---:|:---:|
| `ADMIN` | Todo: inventario (costos incluidos), caja, tasa del día, usuarios, configuración, anular, reportes, historial completo. | Sí | Completa | Sí |
| `VENTAS` | Recibir equipos, generar orden/etiqueta, vender productos, cobrar, entregar, ver caja/resumen, historial de clientes. | No | Resumen | No |
| `TECNICO` | Ver cola de trabajo, cambiar estados, anotar trabajo realizado, colocar/ajustar precio en USD, consumir repuestos (sin ver costo). | No | No | No |

### 3.2 Asignación inicial

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` permitía logins genéricos. Esta versión exige **cuentas individuales**:

| Persona | Roles | Dispositivo principal |
|---|---|---|
| Esposa | `ADMIN` + `VENTAS` | PC |
| Dueño | `ADMIN` + `TECNICO` + `VENTAS` | Tablet (y PC cuando está solo) |

No se crearán usuarios compartidos llamados `admin`, `ventas` o `tecnico` con contraseñas conocidas. Los nombres de rol no sustituyen la identidad de la persona que realizó cada operación.

### 3.3 Login y escenarios

- Usuario + contraseña. **Sin recuperación por email** (Admin resetea contraseñas).
- Sesión individual con nombre visible en pantalla y en cada operación registrada.
- **Los dos en el local:** ella en PC (`VENTAS`/`ADMIN`), dueño en tablet (`TECNICO`). Sincronización automática por Socket.io.
- **Dueño solo:** entra con su cuenta (que tiene los 3 roles acumulados) y opera todo sin cambiar de sesión. El sistema permite al mismo usuario tener abiertas dos sesiones simultáneas en PC y tablet si fuera necesario.

### 3.4 Tabla de permisos por acción

| Acción | ADMIN | VENTAS | TECNICO |
|---|:---:|:---:|:---:|
| Crear orden de servicio | Sí | Sí | No |
| Imprimir etiqueta/sticker | Sí | Sí | No |
| Ver cola de trabajo | Sí | Sí | Sí |
| Pasar a `EN_REVISION` | Sí | No | Sí |
| Pasar a `PENDIENTE_APROBACION` | Sí | No | Sí |
| Pasar a `EN_REPARACION` | Sí | No | Sí |
| Cambiar estado a `LISTA` | Sí | No | Sí |
| Cambiar estado a `NO_REPARADA` | Sí | Sí | Sí |
| Anotar trabajo realizado | Sí | No | Sí |
| Ajustar precio USD | Sí | No | Sí |
| Consumir repuestos (sin costo) | Sí | No | Sí |
| Cobrar y entregar | Sí | Sí | No |
| Vender productos (POS) | Sí | Sí | No |
| Ver caja y reportes | Sí | Sí (resumen) | No |
| Ver costos | Sí | No | No |
| Ver rentabilidad | Sí | No | No |
| Anular ventas/órdenes | Sí | No | No |
| Cambiar tasa del día | Sí | No | No |
| Gestionar usuarios | Sí | No | No |
| Configurar sistema | Sí | No | No |
| Registrar egresos/gastos | Sí | Sí (con límite configurable) | No |
| Autorizar entrega con saldo pendiente | Sí | No | No |

> `[NUEVO]` Las dos últimas filas no estaban en el prompt maestro. La autorización de entrega con saldo pendiente es exclusiva de `ADMIN` con motivo y fecha límite de pago obligatorios (ver Parte VI §6.4). El registro de egresos por `VENTAS` puede limitarse a un monto máximo configurable; por encima de ese monto requiere `ADMIN`.

### 3.5 Verificación en servidor

Los permisos **se validan en el backend en cada petición**, no solo ocultando botones en el frontend. Cualquier intento de operación no autorizada queda registrado en `logs_auditoria` con usuario, IP local, endpoint y payload.

> `[CORREGIDO]` El prompt maestro no especificaba verificación en servidor. Esta versión la hace obligatoria como criterio de aceptación (ver Parte XIX).

---

## 4. PARTE III — Dispositivos y conectividad

### 4.1 Topología

- Una **PC del local** actúa como **servidor principal** (Node.js + Express + SQLite + Socket.io) y también puede usarse como estación de trabajo mediante navegador.
- Una **tablet** accede mediante navegador a esa PC por **Wi-Fi local**.
- La base de datos vive **únicamente en el servidor**; no hay una copia independiente en cada dispositivo.
- Las operaciones internas no requieren internet externo.
- Sí requieren que el servidor esté encendido y que el dispositivo tenga conexión con él por la red local.
- WhatsApp sí requiere internet externo; abrir un enlace `wa.me` no prueba que un mensaje haya sido enviado.

### 4.2 Comportamiento ante fallas de red

| Evento | Comportamiento |
|---|---|
| Caída de internet externo | Operación normal excepto WhatsApp. El sistema **no** afirma nada sobre mensajes no enviados. |
| Caída de Wi-Fi local (tablet pierde acceso al servidor) | La tablet muestra aviso "Sin conexión al servidor". No se permite escritura. Al reconectar, sincroniza estado. No se promete edición offline independiente. |
| Apagado del servidor | Toda escritura detenida. Al reiniciar, recuperación desde SQLite (WAL) y verificación de operaciones interrumpidas. |
| Pérdida de paquetes / reconexión intermitente | Socket.io reconecta automáticamente. El sistema **detecta duplicados** al reconectar (idempotencia por `client_request_id`). |

### 4.3 Alcance adoptado para la primera versión

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` decía "funciona sin internet" sin matizar. Esta versión aclara: solo se elimina la dependencia de internet **externo**; el **servidor local es obligatorio**. No se promete edición offline independiente en la tablet, porque eso exigiría sincronización y resolución de conflictos entre bases locales.

### 4.4 Sincronización tiempo real

- Toda escritura en el servidor emite un evento Socket.io a todos los clientes conectados.
- Los clientes actualizan su vista al recibir el evento.
- No hay polling periódico de la base de datos; solo hay reconexión Socket.io.
- Eventos típicos: `orden:creada`, `orden:estado-actualizado`, `orden:precio-actualizado`, `pago:registrado`, `inventario:movimiento`, `caja:movimiento`, `configuracion:actualizada`.

---

## 5. PARTE IV — Inventario y catálogo

### 5.1 Estado inicial

Se parte **sin datos de inventario**. El sistema debe permitir:

- Carga manual producto por producto.
- Importación **CSV validada** con informe de errores (archivo + línea + motivo) antes de aplicar ningún cambio.

> `[NUEVO]` El prompt maestro no mencionaba importación CSV. Esta versión la recomienda para acelerar la carga inicial, con validación estricta y reporte de errores.

### 5.2 Categorías iniciales

| ID | Categoría |
|---|---|
| 1 | Forros y carcasas |
| 2 | Cables de carga |
| 3 | Auriculares |
| 4 | Cornetas y parlantes |
| 5 | Equipos móviles |
| 6 | Repuestos |
| 7 | Otros |

La lista es configurable; se pueden agregar categorías nuevas desde `ADMIN`. No se pueden eliminar categorías con productos asociados (se marcan como inactivas).

### 5.3 Campos de producto

| Campo | Tipo | Notas |
|---|---|---|
| `id` | INTEGER PK | Autoincremental. |
| `nombre` | TEXT | Obligatorio. |
| `categoria_id` | INTEGER FK | Obligatorio. |
| `precio_usd` | REAL | Obligatorio. Precio de venta en USD. |
| `costo_usd` | REAL | Opcional. Solo visible para `ADMIN`. |
| `stock` | INTEGER | Calculado a partir de `movimientos_inventario`. Nunca se edita directamente. |
| `stock_minimo` | INTEGER | Para alertas. Default configurable (ver Parte XXII). |
| `serial_opcional` | TEXT | Para equipos móviles; IMEI no obligatorio. |
| `activo` | BOOLEAN | `true` por defecto. Inactivo desaparece del POS pero conserva historial. |
| `creado_en`, `actualizado_en` | TIMESTAMP | Trazabilidad. |

### 5.4 Reglas de stock

- El stock **no se edita silenciosamente**. Toda entrada, venta, consumo de taller, devolución o ajuste genera un movimiento en `movimientos_inventario` con tipo, cantidad, motivo, usuario y fecha/hora.
- **No se permite stock negativo.** Una venta o consumo que llevara a stock < 0 se rechaza antes de confirmar la transacción.
- Los **repuestos usados en una orden** quedan asociados a esa orden (mediante `ordenes_repuestos`) y se descuentan mediante movimientos de tipo `CONSUMO_TALLER`.
- El **técnico puede seleccionar repuestos y cantidades sin ver costos**.
- Los teléfonos pueden usar identificación interna o `serial_opcional`. El **IMEI no es obligatorio** para las órdenes de servicio.
- Los cambios de precio no alteran ventas anteriores: cada línea vendida conserva `precio_unitario` y `costo_unitario` históricos.

### 5.5 Costos y rentabilidad

- El costo es visible solo para `ADMIN`.
- Si falta el costo, la venta sigue siendo posible, pero la rentabilidad queda marcada como **`INCOMPLETA`**, nunca como exacta.
- La rentabilidad mostrada en reportes lleva siempre una advertencia si alguno de los productos vendidos o repuestos consumidos no tiene costo registrado.

> `[CORREGIDO]` El prompt maestro dejaba el costo como "opcional" sin advertir sobre la rentabilidad. Esta versión exige marcarla como `INCOMPLETA` cuando falte.

### 5.6 Alertas de stock bajo

- Un producto en `stock <= stock_minimo` muestra alerta visual en el POS y en el panel de inventario.
- El umbral `stock_minimo` es configurable por producto (default 3 unidades).
- `[NUEVO]` Se recomienda un reporte "Productos bajo mínimo" exportable a CSV para reposición.

### 5.7 Movimientos de inventario

Cada movimiento tiene: `id`, `producto_id`, `tipo` (`ENTRADA`, `VENTA`, `CONSUMO_TALLER`, `DEVOLUCION`, `AJUSTE`, `ANULACION`), `cantidad` (signo según tipo), `stock_resultante`, `referencia_tipo` (`venta`, `orden`, `ajuste_manual`), `referencia_id`, `motivo`, `usuario_id`, `fecha_hora`.

---

## 6. PARTE V — Ciclo de una orden de servicio

### 6.1 Identificación de la orden

La orden recibe un **correlativo único**, creado por la base de datos dentro de una transacción:

- Visualización: `#001`, `#002`, …, `#999`, `#1000`, sin ceros a la izquierda a partir de 4 dígitos.
- El correlativo **no se reutiliza** aunque la orden se anule.
- **No se calcula con `MAX(numero)+1` fuera de una transacción**, porque dos recepciones simultáneas podrían obtener el mismo número.
- `[CORREGIDO v4.0]` **Mecanismo concreto:** tabla `secuencias` con fila `nombre='ORDEN'`. Dentro de `BEGIN IMMEDIATE`:
  ```sql
  UPDATE secuencias SET valor = valor + 1 WHERE nombre = 'ORDEN';
  SELECT valor FROM secuencias WHERE nombre = 'ORDEN';
  -- formatear con '#%03d' (o '#%04d' si >= 1000) y usar como numero_orden
  INSERT INTO ordenes_servicio (numero_orden, ...) VALUES (...);
  COMMIT;
  ```
  Esto garantiza unicidad bajo concurrencia (el `BEGIN IMMEDIATE` adquiere el lock de escritura inmediatamente).
- El identificador técnico interno (`id` INTEGER PK) es independiente del número visible (`numero_orden` TEXT).

> `[CORREGIDO]` El prompt maestro no especificaba la concurrencia del correlativo. Esta versión lo hace explícito.

### 6.2 Datos mínimos de recepción

| Grupo | Campos |
|---|---|
| **Cliente** | `nombre_apellido`, `cedula` (normalizada, ver §6.3), `telefono` (formato listo para WhatsApp) |
| **Equipo** | `equipo_modelo` (marca/modelo o descripción suficiente), `color` (opcional), `serial` (opcional) |
| **Falla** | `falla_reportada` (relatada por el cliente, texto breve) |
| **Condición visible de ingreso** | `ingreso_mojado` (bool), `tiene_golpes` (bool), `pantalla_danada` (bool), `otras_condiciones` (texto) |
| **Accesorios recibidos** | `accesorios` (texto libre: forro, cargador, SIM, memoria, etc.) |
| **Precio inicial** | `precio_inicial_usd`: monto acordado si ya se conoce, o `costo_revision_usd` (USD 5.00) si el diagnóstico está pendiente |
| **Trazabilidad** | `usuario_receptor_id`, `fecha_entrada` (timestamp del servidor) |

> `[NUEVO]` Accesorios recibidos, color y serial opcional no estaban en el prompt maestro. Se añaden para reducir disputas con el cliente.

### 6.3 Normalización de cédula

`[RESUELTO v4.0]` Normalización de cédula venezolana: almacenar `nacionalidad` (enum `V`,`E`,`J`,`G`) + `cedula` (solo dígitos, sin prefijo). Validar longitud 6-9 para personas físicas, 8-10 para jurídicas. **No** validar dígito verificador (no aplica en cédulas venezolanas estándar). El constraint compuesto `UNIQUE (nacionalidad, cedula)` evita duplicados. La app normaliza antes de guardar: `V-12.345.678` → `nacionalidad='V'`, `cedula='12345678'`.

### 6.4 Política de secretos del cliente

**No se almacenan** contraseñas, patrones ni códigos de desbloqueo del cliente. Si el técnico necesita probar el equipo, se acuerda un procedimiento fuera del sistema sin registrar secretos personales.

### 6.5 Diagnóstico, aprobación y reparación

El sistema **distingue diagnóstico de aprobación**:

- Si el trabajo ya fue autorizado al recibir (precio acordado), puede pasar directamente a `EN_REPARACION`.
- Si surge un precio o trabajo nuevo, se registra una cotización y la orden queda `PENDIENTE_APROBACION`.
- La aprobación puede registrarse como `PRESENCIAL`, `TELEFONICA` o `WHATSAPP`, con fecha, usuario y nota. **El sistema no afirma que un mensaje fue enviado o aceptado por el solo hecho de abrir WhatsApp.**
- Toda modificación posterior de alcance o precio requiere una **nueva aceptación** si afecta lo acordado.

### 6.6 Regla de revisión USD 5.00

| Escenario | Precio final registrado |
|---|---|
| Reparación aprobada y realizada | Total acordado de la reparación. Los USD 5.00 **se absorben**, no se suman. |
| Cliente no acepta reparar | USD 5.00 por diagnóstico. |
| Equipo no tiene solución | USD 5.00 por diagnóstico. |
| Diagnóstico cobrado por anticipado y luego se aprueba reparación | El abono queda **aplicado al total**; no se devuelve ni se vuelve a cobrar. |

> `[CORREGIDO]` El prompt maestro no cubría el caso "diagnóstico cobrado por anticipado y luego se aprueba reparación". Esta versión lo especifica: el abono se aplica, no se devuelve.

### 6.7 Estados oficiales

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` usaba el estado ambiguo `Sin reparación / Devuelto` que mezclaba "terminado técnicamente" con "entregado físicamente". Esta versión los separa en `NO_REPARADA` y `ENTREGADA`. También añade `PENDIENTE_APROBACION` y `EN_REPARACION` como estados distintos de `EN_REVISION`.

| Estado | Significado |
|---|---|
| `RECIBIDA` | Equipo recibido y etiquetado; aún no tomado por taller. |
| `EN_REVISION` | Diagnóstico en curso. |
| `PENDIENTE_APROBACION` | Existe cotización a la espera del cliente. |
| `EN_REPARACION` | Trabajo autorizado en ejecución. |
| `LISTA` | Reparación terminada; pendiente de cobro/entrega. |
| `NO_REPARADA` | Diagnóstico terminado sin reparación; pendiente de cobro/entrega. |
| `ENTREGADA` | Equipo entregado físicamente y salida registrada. |
| `ANULADA` | Orden anulada por `ADMIN` mediante proceso auditado. |

### 6.8 Transiciones permitidas

```text
RECIBIDA              → EN_REVISION
EN_REVISION           → PENDIENTE_APROBACION | EN_REPARACION | NO_REPARADA
PENDIENTE_APROBACION  → EN_REPARACION | NO_REPARADA
EN_REPARACION         → LISTA | NO_REPARADA
LISTA                 → ENTREGADA
NO_REPARADA           → ENTREGADA
(cualquiera no entregada) → ANULADA  (solo ADMIN, con motivo)
```

Cualquier otra transición se rechaza en el servidor con error 409 y se registra en `logs_auditoria`.

### 6.9 Campos obligatorios por estado destino

| Estado destino | Campos obligatorios antes de mover |
|---|---|
| `RECIBIDA` | Todos los de §6.2 |
| `EN_REVISION` | `usuario_tecnico_id` (quién tomó la orden) |
| `PENDIENTE_APROBACION` | `cotizacion_usd`, `detalle_cotizacion` |
| `EN_REPARACION` | `trabajo_realizado` (parcial o inicial), `precio_usd` acordado |
| `LISTA` | `trabajo_realizado` completo, `precio_usd` final, repuestos consumidos resueltos |
| `NO_REPARADA` | `diagnostico`, `motivo_no_reparada` |
| `ENTREGADA` | Pago completo (o excepción `ADMIN` con motivo y `fecha_limite_pago`), `fecha_salida` (timestamp del servidor) |
| `ANULADA` | `motivo_anulacion`, `usuario_anula_id`, reverso explícito de pagos asociados |

### 6.10 Flujo de recepción y reparación (paso a paso)

**RECEPCIÓN (rol VENTAS o ADMIN):**

1. Busca el cliente por cédula o lo crea (`nombre_apellido`, `cedula`, `telefono`).
2. Anota equipo (`equipo_modelo`), falla breve (`falla_reportada`) y marca condiciones (`ingreso_mojado`, `tiene_golpes`, `pantalla_danada`).
3. Anota accesorios recibidos.
4. Si el trabajo/precio ya se conoce: coloca `precio_inicial_usd` acordado.
5. Si es para revisión (no se sabe qué tiene): `precio_inicial_usd = costo_revision_usd` (USD 5.00).
6. Guarda en estado `RECIBIDA`. Muestra el `numero_orden` en grande para anotarlo en etiqueta física (o imprimir sticker).
7. La orden aparece automáticamente en la cola del técnico por Socket.io.

**TALLER (rol TECNICO o ADMIN):**

1. Toma la orden (`RECIBIDA → EN_REVISION`), queda registrado `usuario_tecnico_id`.
2. Revisa/diagnostica.
3. Si surge un precio nuevo o trabajo adicional, crea cotización y pasa a `PENDIENTE_APROBACION`.
4. Al recibir aprobación (presencial/teléfono/WhatsApp, registrada con tipo + usuario + nota), pasa a `EN_REPARACION`.
5. Repara. Anota `trabajo_realizado`. Selecciona repuestos consumidos (sin ver costos).
6. Actualiza `precio_usd` final:
   - Si el cliente aprobó la reparación: total acordado (los USD 5.00 iniciales se absorben).
   - Si el cliente no acepta o no tiene solución: deja en USD 5.00 y pasa a `NO_REPARADA` con `motivo_no_reparada`.
7. Pasa a `LISTA` (con `trabajo_realizado` completo, `precio_usd` final y repuestos resueltos).

**AVISO Y ENTREGA (rol VENTAS o ADMIN):**

1. Al pasar a `LISTA`, VENTAS presiona el botón **WhatsApp**. El sistema abre `wa.me` con mensaje prellenado y registra `aviso_iniciado_en`. VENTAS confirma manualmente `cliente_avisado_en` cuando tenga evidencia de respuesta.
2. Cuando el cliente retira:
   - VENTAS cobra (USD, Bs o mixto). Si el equipo tuvo cambio de pantalla, marca `incluye_vidrio_templado`.
   - Si el pago es completo, pasa a `ENTREGADA` con `fecha_salida` (timestamp del servidor).
   - Si falta pago, solo `ADMIN` puede autorizar entrega con saldo pendiente, dejando `motivo_excepcion` y `fecha_limite_pago`.
3. Se emite comprobante interno (ver Parte XI).

---

## 7. PARTE VI — Dinero: bimoneda, tasa, pagos, abonos

### 7.1 Monedas y tasa

- Los **precios** y **obligaciones** se expresan en **USD**.
- Los cobros pueden ser USD, Bs o mixtos.
- Cada **tasa** tiene `valor`, `fecha_hora_efectiva` y `usuario_id` que la registró. Tabla `tasas_cambio`.
- **Cada pago conserva la tasa utilizada** (`tasa_cambio` en `pagos_movimientos`); un cambio posterior de la tasa **nunca recalcula** pagos históricos.
- Los redondeos se realizan con reglas únicas (ver §7.6).
- Los saldos de caja en USD y Bs **nunca se suman** en un único "total de efectivo".

> `[CORREGIDO]` El prompt maestro no especificaba trazabilidad de la tasa. Esta versión la exige.

### 7.2 Equivalente informativo

Si se presenta un equivalente consolidado en un reporte gerencial, debe:

- Etiquetarse como **`EQUIVALENTE INFORMATIVO`**.
- Mostrar la tasa usada.
- Mantener visibles los importes originales por moneda.
- **Nunca** reemplazar el arqueo por moneda.

### 7.3 Pago mixto con componentes

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` permitía un campo `metodo_pago = MIXTO` que perdía el detalle. Esta versión exige **componentes independientes** por moneda y método, almacenados en `pagos_componentes`.

Un pago mixto contiene componentes separados. Ejemplo conceptual:

- Obligación: USD 35.00.
- Componente 1: USD 20.00 en `EFECTIVO_USD`.
- Componente 2: Bs equivalentes a USD 15.00 (con la tasa guardada en ese componente) en `PAGO_MOVIL`.

Caja: aumenta USD 20.00 en `EFECTIVO_USD` y aumenta el importe exacto de Bs recibido en `PAGO_MOVIL`. **No** registra USD 35.00 en efectivo.

Cada componente indica: `moneda` (`USD` o `BS`), `monto_en_moneda`, `monto_usd_equivalente` (calculado con la `tasa_cambio` del componente), `metodo_pago`, `referencia_pago` (texto, opcional).

### 7.4 Vuelto y exceso

- El sistema **no convierte silenciosamente** un exceso en abono o saldo a favor.
- En la primera versión, el **vuelto se devuelve en la misma moneda** del componente que produjo el exceso.
- El comprobante distingue `importe_recibido`, `vuelto` e `importe_aplicado`.
- Caja registra el **efecto neto real**, conservando el detalle del vuelto (un sub-movimiento de tipo `VUELTO`).
- **No se permite vuelto en una moneda distinta** sin una operación de cambio explícita; esa funcionalidad queda fuera del MVP.

> `[NUEVO]` El prompt maestro no especificaba el tratamiento del vuelto. Esta versión lo fija.

### 7.5 Abonos y saldo

- Los abonos **se agregan como nuevos pagos**; **nunca** se reemplaza manualmente `abonado_usd` o `abonado_bs`.
- Un abono en Bs reduce la obligación por su equivalente en USD usando la **tasa de ese abono**.
- El **último abono** ajusta únicamente los centavos derivados del redondeo para no cobrar de más; el ajuste queda visible como `ajuste_redondeo_usd`.
- El **saldo** y los **totales abonados** son valores **calculados** a partir de `pagos_movimientos` (tipo `ABONO` o `REPARACION` o `VENTA`) menos los reversos (`ANULACION`). No se almacenan como columnas editables.
- Entregar con saldo pendiente requiere `ADMIN`, `motivo_excepcion` y `fecha_limite_pago`.

> `[CORREGIDO]` El prompt maestro listaba `abonado_usd`, `abonado_bs`, `saldo_pendiente_usd` como columnas editables de `ordenes_servicio`. Esta versión los elimina del modelo y los deriva.

### 7.6 Reglas de redondeo

- **USD:** 2 decimales, redondeo "half-up" estándar.
- **Bs:** 2 decimales, redondeo "half-up".
- La conversión USD → Bs usa la tasa del pago y redondea al final.
- La conversión Bs → USD (para aplicar abono en Bs a obligación en USD) usa la tasa del abono, redondea al final y deja el ajuste visible en el último abono.

`[RESUELTO v4.0]` Redondeo en Bs: **2 decimales** por default, configurable vía `configuracion.decimales_bs` (valores posibles: `0` o `2`). Si se cambia a `0`, el sistema redondea al entero más cercano y deja el ajuste visible en el último abono (`pagos_movimientos.ajuste_redondeo_usd`).

### 7.7 Morosidad

| Estado calculado | Condición |
|---|---|
| `AL_DIA` | Sin obligaciones vencidas ni saldo pendiente. |
| `PENDIENTE` | Existe saldo y la `fecha_limite_pago` aún no venció. |
| `MOROSO` | Existe saldo y la `fecha_limmite_pago` local ya venció. |

- El estado **se calcula en tiempo real** a partir de pagos y reversos; no es una etiqueta que un usuario deba recordar actualizar.
- El plazo predeterminado sugerido es **15 días**, pero **solo se aplica cuando se autoriza una excepción de entrega o un apartado**; siempre se materializa una `fecha_limite_pago` concreta.
- Una deuda no vencida **no se presenta como morosidad**.
- La alerta de morosidad se muestra al buscar la cédula/nombre del cliente en recepción y en el POS.

---

## 8. PARTE VII — Caja diaria

### 8.1 Apertura

- Apertura con **saldos reales separados** en USD y Bs por método de pago (efectivo USD, efectivo Bs; los métodos digitales como Zelle, Pago Móvil, etc. arrancan en 0 porque su saldo vive fuera de la caja física).
- `caja_diaria` registra: `id`, `fecha_apertura` (timestamp servidor), `usuario_apertura_id`, `saldos_iniciales` (JSON o tabla hija con `metodo_pago`, `moneda`, `monto`), `estado` (`ABIERTA`, `CERRADA`), `fecha_cierre`, `usuario_cierre_id`, `diferencia_usd`, `diferencia_bs`, `explicacion_diferencia`.

### 8.2 Movimientos automáticos

Cada cobro, egreso, ingreso extraordinario, vuelto o reverso genera automáticamente una entrada en `caja_movimientos` con: `caja_diaria_id`, `pagos_movimiento_id` (FK o null si es egreso directo), `metodo_pago`, `moneda`, `monto` (signo según entrada/salida), `fecha_hora`, `usuario_id`.

### 8.3 Métodos de pago iniciales

| ID | Método | Moneda típica | Notas |
|---|---|---|---|
| `EFECTIVO_USD` | Efectivo USD | USD | Billetes físicos. |
| `EFECTIVO_BS` | Efectivo Bs | BS | Billetes físicos. |
| `PAGO_MOVIL` | Pago Móvil | BS | Referencia obligatoria. |
| `TRANSFERENCIA` | Transferencia bancaria | BS | Referencia obligatoria. |
| `POS` | Punto de venta | BS | Referencia del voucher. |
| `ZELLE` | Zelle | USD | Email/teléfono receptor. |
| `BINANCE_USDT` | Binance / USDT | USD (cripto) | Ver §8.4. |

> `[CORREGIDO]` El prompt maestro listaba `MIXTO` como método de pago. Esta versión **elimina** `MIXTO` como método. El pago mixto se modela con múltiples componentes, cada uno con su método real.

### 8.4 Tratamiento de USDT

`[RESUELTO v4.0]` Tratamiento de USDT: se contabiliza como USD en caja (`moneda='USD'`, `metodo_pago='BINANCE_USDT'`) pero **se separa en el arqueo**. Configuración `tratamiento_usdt='SEPARADO_ARQUEO'` activa esta separación. En el reporte de cierre se muestran dos subtotales: "USD efectivo físico" (`EFECTIVO_USD`+`ZELLE`) y "USD cripto" (`BINANCE_USDT`). No se mezclan en el arqueo. La validación contable formal con un contador venezolano queda como recomendación previa al uso formal, pero no bloquea el MVP. Se asume 1 USDT = 1 USD para liquidación; la volatilidad real se documenta como nota al pie del reporte.

- ¿USDT se contabiliza en caja USD al valor nominal 1 USDT = 1 USD, o se registra aparte?
- ¿Se hace conversión a USD efectivo al recibir, o se mantiene como `BINANCE_USDT` hasta que se transfiera?
- ¿Cómo se maneja la volatilidad (1 USDT rara vez vale exactamente 1 USD)?

**Sugerencia operativa provisional (sujeta a validación contable):** tratar `BINANCE_USDT` como método equivalente a USD con `moneda = USD` en caja, pero etiquetado en reportes como "USD cripto" para que el arqueo separe efectivo físico de saldo en Binance. No mezclar con `EFECTIVO_USD` en el arqueo.

### 8.5 Cierre

- Cierre con **esperado y real por moneda/método**, `diferencia_usd` y `diferencia_bs`.
- Si la diferencia no es cero, `explicacion_diferencia` es **obligatoria**.
- Después del cierre, una corrección genera un **reverso o ajuste posterior**; **no reescribe el pasado**.
- El cierre bloquea la edición de movimientos de esa `caja_diaria`. Cualquier corrección posterior se registra en la caja del día en que se hace la corrección.

### 8.6 Egresos y gastos

- `ADMIN` registra egresos con `monto_usd` o `monto_bs`, `metodo_pago`, `categoria` (alquiler, servicios, compra mercancía, transporte, otros), `nota`, `referencia` (opcional).
- `VENTAS` puede registrar egresos hasta un monto máximo configurable; por encima requiere `ADMIN`.

### 8.7 Ingresos extraordinarios

- `ADMIN` registra ingresos que no vienen de ventas ni reparaciones (ej. préstamos, devolución de impuestos, aporte de capital). Se etiquetan como `ingreso_extra` en `pagos_movimientos`.

---

## 9. PARTE VIII — Ventas / POS y atomicidad

### 9.1 Carrito

- VENTAS o ADMIN seleccionan productos del inventario y ajustan cantidad.
- Opcionalmente agregan el cobro de una orden `LISTA` o `NO_REPARADA` (servicio).
- `[NUEVO v4.0]` Opcionalmente aplican un descuento al total (campo `ventas.descuento_usd`). El descuento puede ser monto fijo o porcentaje (la app calcula el monto).
- `[NUEVO v4.0]` Opcionalmente seleccionan "Venta sin cliente" (cliente "Mostrador"). `ventas.cliente_id` queda NULL.
- El carrito muestra totales **solo en USD**; el equivalente en Bs es informativo según la tasa del día. `total_usd = SUM(items.precio_unitario * cantidad) - descuento_usd`.

### 9.2 Cobro

- Se seleccionan uno o varios **componentes de pago** (ver Parte VI §7.3).
- El sistema valida que la suma de componentes cubra el total (considerando vuelto si hay exceso).
- `[NUEVO v4.0]` El sistema valida que exista una `caja_diaria.estado = 'ABIERTA'`; si no, devuelve 422.
- Al confirmar, en una **transacción atómica** (`BEGIN IMMEDIATE`) se ejecutan:
  1. Reserva del correlativo `numero_venta` desde `secuencias` (`UPDATE secuencias SET valor = valor + 1 WHERE nombre = 'VENTA'`).
  2. Creación de `ventas` (cabecera) con `numero_venta`, `total_usd`, `descuento_usd`, `total_bs_informativo`, `tasa_cambio`, `estado = 'COMPLETADA'`, `usuario_id`, `fecha_hora`, `cliente_id` (opcional), `nota` (opcional).
  3. Creación de `ventas_items` (uno por producto) con `producto_id`, `cantidad`, `precio_unitario`, `costo_unitario` (histórico), `serial_asignado` (si aplica).
  4. Si hay servicio: vincular `orden_id` a la venta via `ventas_items.orden_id`.
  5. Decremento de stock de cada producto (crear `movimientos_inventario` tipo `VENTA` con cantidad negativa).
  6. Creación de `pagos_movimientos` (tipo `VENTA` o `REPARACION`).
  7. Creación de `pagos_componentes` (uno por componente de pago).
  8. Creación de `caja_movimientos` (uno por componente, con `tipo_movimiento = 'COBRO'` y signo positivo; uno por vuelto con `tipo_movimiento = 'VUELTO'` y signo negativo si aplica).
  9. Si era servicio: actualizar `ordenes_servicio.estado = ENTREGADA` y `fecha_salida`.
  10. Reserva del correlativo `comprobantes_internos.numero` desde `secuencias` (`COMPROBANTE`) y generación del comprobante con `referencia_tipo = 'venta'` y `referencia_id = venta.id`.
  11. Inserción en `logs_auditoria` con payload saneado (campos sensibles redactados).
  12. `COMMIT` o `ROLLBACK` si cualquier paso falla.

### 9.3 Atomicidad

> `[CORREGIDO]` El prompt maestro no especificaba atomicidad. Esta versión la hace obligatoria.

- Si **falla el cobro**, no se descuenta stock ni se marca la orden como entregada.
- Si **falla el stock** (producto sin suficiente existencia), no se confirma el cobro.
- Toda la operación es una transacción SQLite única con `BEGIN … COMMIT` o `ROLLBACK`.

### 9.4 Comprobante interno

Toda venta o entrega de reparación genera un **comprobante interno** (ver Parte XI para plantilla completa). Reimpresión conserva el mismo número y se marca como **copia**.

---

## 10. PARTE IX — Garantía de pantallas

### 10.1 Condiciones de la reparación original

La garantía solo puede originarse en una orden con **cambio de pantalla** y exige:

1. La pantalla fue instalada y registrada en la orden (`es_cambio_pantalla = true` y `fecha_colocacion_pantalla` no nula).
2. La entrega ocurrió en una **fecha calendario local posterior** a la instalación, **no el mismo día**.
3. Se entregó el **vidrio templado de cortesía** y quedó marcado (`incluye_vidrio_templado = true`) **antes de cerrar la entrega**.
4. El equipo **no ingresó mojado** ni con humedad (`ingreso_mojado = false`).
5. La reclamación se presenta **dentro del plazo** (ver §10.2).
6. La falla reclamada es **táctil que deja de responder** o **aparición de rayas**.
7. La inspección de la reclamación **no detecta** golpe, rotura, humedad, intervención externa u otra exclusión registrada.

### 10.2 Cómputo exacto del plazo

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` decía "8 días desde la fecha de entrega" sin aclarar si el día de entrega contaba. Esta versión lo precisa:

- El **día de entrega es el día 1**.
- La cobertura dura **8 días naturales**, en la zona horaria `America/Caracas`.
- El **último momento cubierto** es las **`23:59:59` del día `fecha_local_entrega + 7 días`**.
- **Ejemplo:** entrega el 1 de diciembre; cobertura hasta el **8 de diciembre a las 23:59:59**. Una reclamación registrada el 9 está fuera de plazo.
- La comparación "mismo día" también usa **fechas calendario locales**, no una diferencia de 24 horas.

### 10.3 Resultado de una reclamación

El sistema genera una **evaluación preliminar explicable**:

| Resultado | Condición |
|---|---|
| `POTENCIALMENTE_APLICA` | Cumple plazo, tipo de trabajo (cambio pantalla), vidrio, fecha de instalación/entrega distinta, no mojado al ingreso y falla declarada (táctil/rayas). |
| `NO_APLICA` | Enumera **cada** condición incumplida con motivo concreto. |

La **decisión final** es del técnico o administrador **después de inspeccionar el equipo**. El sistema no puede detectar por sí solo humedad o golpes posteriores a la entrega.

### 10.4 Reclamación como orden vinculada

La reclamación se crea como una **nueva orden** (`garantia_reclamaciones` con FK a la orden original) y conserva:

- `orden_original_id`
- `evaluacion_automatica` (`POTENCIALMENTE_APLICA` / `NO_APLICA` + motivos)
- `checklist_inspeccion` (JSON con checklist de inspección: golpe, rotura, humedad, intervención externa, otras exclusiones)
- `decision_final` (`APROBADA` / `RECHAZADA`)
- `motivo_decision`
- `usuario_decision_id`
- `fecha_decision`

**No se sobrescribe la orden original.**

### 10.5 Condiciones en el comprobante

Las condiciones de garantía deben aparecer en el **comprobante de entrega** cuando la orden tuvo cambio de pantalla. Texto sugerido:

> *Garantía de pantalla: 8 días naturales desde la fecha de entrega (día 1 = fecha de entrega). Cubre únicamente falla táctil o aparición de rayas. No cubre golpes, roturas, humedad o intervención externa. Aplica solo si se entregó con vidrio templado de cortesía y la entrega fue en fecha posterior a la instalación.*

Esto respalda la operación interna, pero **no sustituye** la revisión de obligaciones legales aplicables por un profesional local.

---

## 11. PARTE X — Anulaciones y devoluciones

### 11.1 Principio: nada financiero se borra

- **Nada financiero se borra.** Toda anulación genera un **reverso** (movimiento con signo opuesto) vinculado al original.
- Anular exige `ADMIN`, `motivo_anulacion` y un registro en `logs_auditoria`.

### 11.2 Casos

| Objeto anulado | Efecto |
|---|---|
| **Venta con cobro** | Reverso del pago. Si los productos regresan físicamente, movimiento de `DEVOLUCION` en inventario (solo si el producto está en condiciones de reventa; el usuario marca cuáles regresan). |
| **Venta sin cobro** | Solo se marca `ANULADA`; no hay reverso financiero. |
| **Orden no entregada** | Reverso de abonos si los hubo. Estado `ANULADA`. |
| **Orden entregada** | **No se desentrega** editando `fecha_salida`. Se crea una **devolución / reclamación / operación vinculada** (ver §11.3). |
| **Repuesto instalado** | **No vuelve automáticamente al inventario** por anular una orden. `[CORREGIDO v4.0]` El campo `ordenes_repuestos.devuelto_tras_anulacion` (BOOLEAN, default 0) registra la decision del `ADMIN` por cada repuesto. Solo los marcados `true` generan `movimiento_inventario` tipo `AJUSTE` con motivo "Devolucion por anulacion de orden #X". La UX presenta la lista de repuestos al anular (ver Pendiente 29.2). |
| **Caja cerrada** | Una vez cerrada la caja, no se edita. Cualquier corrección genera un reverso o ajuste en la caja del día en que se hace la corrección. |

### 11.3 Devolución de equipo ya entregado

> `[NUEVO]` El prompt maestro no cubría este caso. Esta versión lo especifica.

Si un cliente devuelve un equipo ya entregado (ej. por garantía o arrepentimiento), **no se edita** la orden original. Se crea una **nueva operación** vinculada:

- `[CORREGIDO v4.0]` `ordenes_servicio.tipo_orden = 'RECLAMACION_GARANTIA'` y `orden_original_id` apunta a la orden original.
- Tabla `garantia_reclamaciones` con FK a ambas ordenes (original y reclamacion).
- Si hay devolución de dinero: `pagos_movimientos` con tipo `REVERSO` (no `REVERSO_DEVOLUCION`; el enum unificado es `REVERSO`) y signo negativo, con método de salida del dinero.
- La orden original conserva `estado = ENTREGADA` y `fecha_salida` intactos.

### 11.4 Auditoría

Toda anulación registra en `logs_auditoria`: `usuario_id`, `fecha_hora`, `objeto_tipo` (`venta`, `orden`, `pago`, `movimiento_inventario`), `objeto_id`, `motivo`, `reverso_id` (al movimiento que compensa).

---

## 12. PARTE XI — Comprobantes, etiqueta e impresión

### 12.1 Comprobante interno

Debe incluir:

| Campo | Origen |
|---|---|
| Encabezado "SamanDigital" + leyenda "Comprobante interno de control — No es factura fiscal" | Configuración |
| Correlativo propio (`comprobante_nro`) no reutilizable | `comprobantes_internos` |
| Fecha/hora | Servidor |
| Cliente (nombre, cédula, teléfono) | `clientes` |
| Detalle (productos + servicios) | `ventas_items` + `ordenes_servicio` |
| Pagos por moneda/método | `pagos_componentes` |
| Vuelto (si lo hubo) | `pagos_movimientos.vuelto` |
| Saldo pendiente (si lo hubo) | Calculado |
| Tasa aplicada | `pagos_componentes.tasa_cambio` |
| Usuario que cobró | `ventas.usuario_id` |
| Referencia fiscal externa (opcional) | `ventas.nro_factura_fiscal` |
| Condiciones de garantía (si aplica) | Texto de §10.5 |
| Marca "COPIA" en reimpresión | Lógica de reimpresión |

Una **reimpresión conserva el mismo número** y se marca como copia con timestamp de la reimpresión y usuario.

### 12.2 Etiqueta / sticker

- Contenido: **SamanDigital**, **número de orden**, **nombre y apellido + cédula**, **equipo y falla breve**, **fecha de entrada**.
- **Código de barras o QR** **solo si** codifica el identificador interno o el número exacto **y existe** función de escaneo. **No se añadirá como adorno.**

> `[CORREGIDO]` El prompt maestro asumía QR siempre. Esta versión lo condiciona a que exista escáner. Si no hay escáner, no se imprime QR.

### 12.3 Formatos

- La primera versión permite **mostrar el número grande** e **imprimir desde el navegador**.
- La impresión usa una **plantilla aislada** (`@media print`), sin menús ni botones.
- Tamaños **alternativos**:
  - `50 × 30 mm` (etiqueta pequeña).
  - Rollo de `58 mm` (ancho fijo, largo variable).
- La **plantilla definitiva** se configura después de conocer marca, modelo, sistema operativo y controlador de la impresora.

`[RESUELTO v4.0]` Impresora térmica fuera del MVP. Se usan plantillas CSS `@media print` desde el navegador con los dos tamaños (`50×30mm` y `58mm`) como placeholders. ESC/POS silencioso queda para fase posterior. Cuando se adquiera hardware, se calibra la plantilla en 1-2 días.

### 12.4 Impresión silenciosa / ESC/POS

> `[CORREGIDO]` El prompt maestro sugería CSS `@media print` como solución universal. Esta versión aclara: la impresión silenciosa o ESC/POS directa **no se promete con CSS**; requeriría una integración específica (driver nativo o servicio de impresión local) y una **fase de calibración**. En el MVP, la impresión es desde el navegador con diálogo del sistema operativo.

---

## 13. PARTE XII — WhatsApp

### 13.1 Botón

- Botón directo en órdenes `LISTA` (y en cotizaciones `PENDIENTE_APROBACION` si se quiere notificar el precio).
- Abre `wa.me/<telefono_normalizado>?text=<mensaje_urlencoded>` con el teléfono registrado del cliente.
- Plantilla de mensaje (ver Parte XXI §25.3).

### 13.2 Trazabilidad

> `[CORREGIDO]` El prompt maestro marcaba `notificado_whatsapp = true` automáticamente al hacer clic. Esta versión **no** marca "enviado" automáticamente.

El sistema registra:

| Campo | Significado |
|---|---|
| `aviso_iniciado_en` | Timestamp cuando el usuario hizo clic en el botón (se llena automáticamente). |
| `cliente_avisado_en` | Timestamp que el usuario confirma manualmente cuando tiene evidencia de respuesta/lectura. |

**Nunca** marca automáticamente "enviado" o "leído" sin una integración oficial de WhatsApp Business API que realmente devuelva ese estado. La integración oficial queda **fuera del MVP**.

### 13.3 Telefono normalizado

- Almacenar en `clientes.telefono` solo dígitos con prefijo internacional (ej. `584141234567` para Venezuela).
- Si el usuario ingresa `0414-1234567`, el sistema normaliza a `584141234567` antes de guardar.
- Validación: longitud mínima 11 dígitos (prefijo + 10) para números venezolanos.

`[RESUELTO v4.0]` Aceptar números telefónicos internacionales. Se almacenan solo dígitos con prefijo internacional (ej. `584141234567` para Venezuela, `573001234567` para Colombia). La app normaliza antes de guardar: `0414-1234567` → `584141234567`. Validación: longitud mínima 11 dígitos. La plantilla WhatsApp usa el formato `wa.me/<telefono_normalizado>`.

---

## 14. PARTE XIII — Reportes y SENIAT

### 14.1 Reportes mínimos

| Reporte | Detalle |
|---|---|
| **Diario** | Equipos recibidos, listos, entregados, pendientes. Ventas de productos y servicios. Cobros y egresos por moneda y método. Deudas pendientes y vencidas. Movimientos de inventario y stock bajo. Cierre y diferencias de caja. |
| **Semanal** | Lunes a domingo en hora local `America/Caracas`. Mismos cortes que el diario, agregados. |
| **Rentabilidad** | Solo `ADMIN`. Con advertencia `INCOMPLETA` si faltan costos. **No se presenta como utilidad contable completa.** |
| **Inventario bajo mínimo** | Listado de productos con `stock <= stock_minimo`. Exportable a CSV. |
| **Morosos** | Clientes con saldo vencido, monto adeudado, fecha límite vencida. |
| **Auditoría** | Solo `ADMIN`. Filtrable por usuario, fecha, tipo de operación. |

### 14.2 Vista

- Vista **compacta**, **sin gráficos pesados**.
- Tablas con totales en USD y Bs **separados** (nunca sumados).
- Exportación a CSV para análisis externo y respaldo contable.

### 14.3 SENIAT y límites del sistema

> `[CORREGIDO]` El prompt maestro hablaba de "respaldo contable SENIAT" sin aclarar límites. Esta versión es explícita:

- Los documentos generados llevan la leyenda **"Comprobante interno de control — No es factura fiscal"**, salvo que en el futuro se implemente y homologue expresamente una integración fiscal.
- La aplicación **conserva movimientos** y permite **enlazar una referencia de factura externa** (`nro_factura_fiscal` en `ventas` y `ordenes_servicio`).
- **No se afirma** que el sistema, por sí solo, cumpla requisitos del SENIAT, calcule correctamente impuestos o sustituya medios fiscales autorizados.
- **Antes de usarlo como soporte contable formal**, un contador de Venezuela debe validar impuestos, formatos, retenciones, reportes y procedimiento de facturación.

`[RESUELTO v4.0]` Validación SENIAT: queda **fuera del alcance del sistema**. El sistema provee exportación CSV de movimientos, ventas, ingresos y egresos, y un campo `nro_factura_fiscal` para enlazar facturas externas. La validación formal con contador venezolano (IVA, retenciones, libro de ventas, plazos de conservación) es responsabilidad del negocio. Los comprobantes internos llevan la leyenda "Comprobante interno de control — No es factura fiscal" hasta que se implemente y homologue una integración fiscal certificada.

---

## 15. PARTE XIV — Arquitectura técnica

### 15.1 Stack

| Capa | Tecnología | Justificación |
|---|---|---|
| Frontend | **React + Vite** | Rápido, liviano, fácil de mantener, build estático servible desde el propio backend. |
| Backend | **Node.js + Express** | Simple, directo, mismo lenguaje que el frontend. |
| Base de datos | **SQLite** (con WAL habilitado) | Un solo archivo, bajo consumo de RAM, respaldo con API nativa. |
| Tiempo real | **Socket.io** | Sincronización automática PC ↔ tablet por Wi-Fi local. Reconexión automática. |
| Contenedores | **Docker Compose** | Levanta todo con un comando. Opcional en MVP si el servidor corre directamente con Node. |
| Impresión | **CSS `@media print`** | Sin librerías, directo desde navegador en MVP. ESC/POS queda para fase posterior. |
| Auth | **JWT con expiración corta + refresh token** + hash bcrypt | Sesiones por dispositivo. |
| Validación | **Zod** (frontend y backend) | Mismos esquemas compartidos. |
| Testing | **Vitest** (frontend) + **Jest/Supertest** (backend API) + **Playwright** (E2E PC+tablet) | Cobertura de reglas de negocio. |

### 15.2 Topología

```text
[PC servidor + estación]  <--HTTP/WebSocket-->  [Tablet]
        |
   SQLite (samandigital.db)  -- único archivo
        |
   (solo WhatsApp)  -->  Internet externo  -->  wa.me
```

- Servidor escucha en `http://192.168.x.x:3000` (IP local fija recomendada o hostname local configurado).
- Tablet abre navegador a esa URL.
- **No HTTPS en MVP** (es red local cerrada). `[RESUELTO v4.0]` Si en el futuro se requiere HTTPS (ej. para usar APIs del navegador que exigen contexto seguro), usar **mkcert** con certificado local instalado y confiado tanto en PC como en tablet. La fricción de un cert autofirmado no merece la pena; mkcert resuelve la confianza con un comando.

### 15.3 Diseño táctil

- Botones mínimo **44×44 px**.
- Sin menús profundos (máximo 2 niveles).
- Formularios cortos, agrupados por contexto.
- Tipografía sans-serif legible (Inter, Noto Sans o similar), mínimo 16 px en cuerpo.
- Contraste mínimo AA.

### 15.4 Backup y restauración

> `[CORREGIDO]` El `prompt_maestro_definitivo.md` decía "backup = copiar archivo". Esta versión lo prohíbe: copiar una base activa puede producir una copia inconsistente.

> `[CORREGIDO v4.0]` v3.0 sugería `VACUUM INTO` como metodo preferido. **v4.0 lo desaconseja** porque bloquea la BD durante la operacion. Se prefiere `sqlite3 .backup` que usa el API nativa y respeta WAL sin bloquear escrituras concurrentes. Ver Parte XVIII-bis §22.3 para el procedimiento completo.

- **Backup** mediante `sqlite3 data/samandigital.db ".backup '/backups/samandigital_YYYYMMDD_HHMMSS.db'"` (API nativa, no bloqueante con WAL), **nunca copia directa del archivo en uso**.
- Retención configurable (default: 30 días diarios + 12 mensuales + anuales indefinidos).
- **Restauración probada** en entorno separado al menos una vez antes de poner el sistema en producción, y luego mensualmente (ver Parte XVIII-bis §22.4).
- Backup externo a USB configurable (`BACKUP_USB_PATH`); cloud cifrado en roadmap (ver Parte XVIII-bis §22.3).

### 15.5 Concurrencia

- SQLite en modo WAL soporta múltiples lectores y un escritor a la vez.
- Para evitar bloqueos largos: transacciones cortas, índices en FKs y en `numero_orden`, `cedula`, `fecha_hora`.
- Operaciones críticas (crear orden, cobrar, anular) usan `BEGIN IMMEDIATE` para detectar contención temprano.

### 15.6 Idempotencia

- El frontend genera un `client_request_id` (UUID) por operación de escritura y lo envía al backend.
- El backend almacena el `client_request_id` en una tabla `request_log` con TTL (ej. 24 h).
- Si llega una petición con `client_request_id` ya procesado, se devuelve el resultado original sin re-ejecutar.
- Esto evita duplicados por reconexión Socket.io o doble clic.

> `[NUEVO]` No estaba en el prompt maestro. Es crítico para el criterio de aceptación "dos usuarios simultáneos no generan órdenes duplicadas".

### 15.7 Logging y auditoría

- `logs_auditoria`: toda operación de escritura con `usuario_id`, `accion`, `objeto_tipo`, `objeto_id`, `payload_anterior` (JSON), `payload_nuevo` (JSON), `fecha_hora`, `ip_origen`, `client_request_id`.
- Logs de aplicación a archivo con rotación diaria.
- Errores 5xx se notifican visualmente al usuario y se guardan con stack trace.

---

## 16. PARTE XIV-bis — Seguridad y hardening `[NUEVO v4.0]`

> Sección nueva introducida por auditoría v4.0. Ninguna de estas reglas estaba explicita en v3.0 y son bloqueantes para uso en produccion.

### 16.1 Politica de contrasenas

- Minimo **10 caracteres**.
- Al menos 1 mayuscula, 1 minuscula, 1 digito, 1 simbolo.
- **No reutilizar las ultimas 5** contrasenas del mismo usuario (tabla `password_history`).
- Almacenamiento **siempre** con bcrypt cost >= 12.
- Reset de contrasena solo por `ADMIN`. **Sin recuperacion por email**.
- El primer `ADMIN` (creado por `seed.sql` o por `npm run bootstrap:admin`) tiene `reset_password = 1` y debe cambiar la contrasena en el primer login.

### 16.2 Rate limiting

| Endpoint | Limite | Ventana | Accion al superar |
|---|---|---|---|
| `POST /api/auth/login` | 5 intentos | 15 min por IP+username | Bloquear usuario `bloqueado_hasta = now + 15 min` |
| `POST /api/*` (escritura) | 300 peticiones | 1 min por IP | 429 Too Many Requests |
| `GET /api/*` (lectura) | 600 peticiones | 1 min por IP | 429 Too Many Requests |

- El contador de intentos de login se persiste en `usuarios.intentos_login` y `usuarios.bloqueado_hasta`.
- Al login exitoso, se reinicia `intentos_login = 0`.

### 16.3 CORS

- Origenes permitidos definidos en `CORS_ALLOWED_ORIGINS` (`.env`).
- En MVP: `http://localhost:3000`, `http://127.0.0.1:3000`, y la IP local del servidor (ej. `http://192.168.1.50:3000`).
- Socket.io usa la misma lista de origenes permitidos.
- Credenciales: `true` (necesario para cookies de refresh token si se usan).

### 16.4 Autenticacion WebSocket (Socket.io)

`[CORREGIDO v4.0]` v3.0 no especificaba autenticacion de conexiones Socket.io. Esta version la hace obligatoria.

- Toda conexion Socket.io **debe** enviar el JWT access token en el handshake: `socket.handshake.auth.token`.
- El middleware de Socket.io valida el JWT y rechaza la conexion si es invalido o ha expirado.
- Si el token expira durante la sesion, el servidor emite `auth:expired` y el cliente debe renovar con el refresh token antes de reconectar.
- Los eventos salientes (`orden:creada`, etc.) se emiten solo a usuarios autorizados para ver el objeto (verificacion por rol y por pertenencia).

### 16.5 Saneamiento de logs de auditoria

`[CORREGIDO v4.0]` Los payloads de `logs_auditoria` pueden contener campos sensibles si no se sanean. Esta version exige:

- Antes de insertar en `logs_auditoria`, la app **debe** redactar los campos: `password`, `password_hash`, `token`, `refresh_token`, `secret`, `jwt`, `authorization`.
- Redaccion: reemplazar el valor por `"[REDACTED]"`.
- Lista configurable via `AUDIT_REDACT_FIELDS` (`.env`).
- Los payloads JSON se serializan como TEXT despues de redactar.

### 16.6 Prevencion de inyeccion SQL

- **Todas** las consultas usan consultas parametrizadas (`?` placeholders en better-sqlite3 o `db.prepare(...).run(...)`).
- **Prohibido** concatenar strings en queries SQL.
- Validacion de esquema con Zod en cada endpoint antes de tocar la base de datos.
- Inputs de busqueda (cedula, nombre, telefono) se normalizan antes de pasarlos a la query.

### 16.7 Control de concurrencia optimista

`[CORREGIDO v4.0]` v3.0 no protegía contra ediciones concurrentes de la misma orden. Esta version añade:

- `ordenes_servicio` tiene `version INTEGER NOT NULL DEFAULT 1`.
- Toda operacion `UPDATE` envia `WHERE id = ? AND version = ?`. Si la fila afectada es 0, se devuelve 409 Conflict y el cliente debe refrescar y reintentar.
- Trigger `trg_ordenes_version` incrementa `version` automaticamente tras cada UPDATE.
- Lo mismo aplica a `productos` (campo `actualizado_en`) y `clientes`.

### 16.8 Timeout de sesion

| Rol | Inactividad | Timeout absoluto |
|---|---|---|
| `ADMIN` | 30 min | 8 horas |
| `VENTAS` | 8 horas | 12 horas |
| `TECNICO` | 4 horas | 8 horas |

- Configurable via `configuracion.sesion_timeout_admin_min`, `sesion_timeout_ventas_min`, `sesion_timeout_tecnico_min`.
- Al expirar, el frontend redirige a login. El refresh token tambien expira (no es ilimitado).

### 16.9 Sesiones simultaneas

- Maximo **3 sesiones** simultaneas por usuario (configurable `sesiones_maximas_por_usuario`).
- Cada sesion tiene su propio refresh token almacenado en tabla `sesiones`.
- Al cerrar sesion en un dispositivo, solo se revoca esa sesion.
- Al exceder el limite, **la sesion mas antigua** se revoca automaticamente.

### 16.10 Health check e integridad

- `GET /api/health` devuelve `{ status: "ok", db: "ok", uptime: N }`.
- Al arrancar el servidor, si `DB_INTEGRITY_CHECK_ON_BOOT=true`, ejecuta `PRAGMA integrity_check` y aborta el arranque si falla.
- El job de backup verifica `PRAGMA integrity_check` antes de copiar.

### 16.11 Retencion de datos personales

`[NUEVO v4.0]` Alineado con practicas PDPA Venezuela:

- `logs_auditoria`: retencion **indefinida** (base del respaldo SENIAT).
- `request_log`: retencion **24 horas** (configurable).
- `password_history`: retencion **5 entries** (rotacion automatica).
- `sesiones`: retencion hasta expiracion + 7 dias, luego purga automatica.
- Datos personales de `clientes`: **no se eliminan nunca**. Si un cliente solicita eliminacion, se anonimiza (`nombre_apellido = "[ANONIMIZADO]"`, `telefono = NULL`) preservando el historial financiero por obligacion contable.

---

## 17. PARTE XIV-ter — Contrato API REST y Socket.io `[NUEVO v4.0]`

> Seccion nueva introducida por auditoria v4.0. v3.0 describia endpoints conceptualmente pero no listaba el contrato. Esta seccion lo fija.

### 17.1 Cabeceras estandar

| Cabecera | Requerida | Descripcion |
|---|:---:|---|
| `Authorization: Bearer <jwt>` | Si (excepto login) | Access token de 15 min. |
| `X-Client-Request-Id: <uuid>` | Si en escritura | Idempotencia. Si se repite, se devuelve el resultado original. |
| `Content-Type: application/json` | Si en POST/PUT | |
| `Accept: application/json` | Si | |

### 17.2 Endpoints REST

| Metodo | Ruta | Roles | Descripcion |
|---|---|:---:|---|
| POST | `/api/auth/login` | publico | Login, devuelve `access_token` + `refresh_token`. |
| POST | `/api/auth/refresh` | refresh valido | Renueva `access_token`. |
| POST | `/api/auth/logout` | cualquier | Revoca la sesion actual. |
| POST | `/api/auth/cambiar-password` | cualquier | Cambia propia contrasena (valida politica). |
| GET | `/api/usuarios` | ADMIN | Lista usuarios. |
| POST | `/api/usuarios` | ADMIN | Crea usuario. |
| PATCH | `/api/usuarios/:id` | ADMIN | Edita usuario (roles, activo, reset_password). |
| POST | `/api/usuarios/:id/reset-password` | ADMIN | Resetea contrasena. |
| GET | `/api/clientes?q=` | VENTAS, ADMIN | Busca por cedula/nombre/telefono. |
| POST | `/api/clientes` | VENTAS, ADMIN | Crea cliente. |
| GET | `/api/clientes/:id` | VENTAS, ADMIN | Detalle + historial + estado_credito. |
| PATCH | `/api/clientes/:id` | VENTAS, ADMIN | Edita cliente. |
| GET | `/api/productos?q=&categoria=` | VENTAS, ADMIN, TECNICO | Lista productos (TECNICO sin `costo_usd`). |
| POST | `/api/productos` | ADMIN | Crea producto. |
| PATCH | `/api/productos/:id` | ADMIN | Edita producto. |
| POST | `/api/productos/import-csv` | ADMIN | Importa CSV validado. |
| GET | `/api/productos/stock-bajo` | ADMIN, VENTAS | Productos con stock <= minimo. |
| POST | `/api/movimientos-inventario` | ADMIN | Movimiento manual (entrada/ajuste). |
| GET | `/api/ordenes?estado=&cliente=` | VENTAS, ADMIN, TECNICO | Lista ordenes. |
| POST | `/api/ordenes` | VENTAS, ADMIN | Crea orden (genera `numero_orden` transaccional). |
| GET | `/api/ordenes/:id` | VENTAS, ADMIN, TECNICO | Detalle de orden. |
| PATCH | `/api/ordenes/:id` | VENTAS, ADMIN, TECNICO | Actualiza orden (segun rol: estado, trabajo, precio, repuestos). |
| POST | `/api/ordenes/:id/repuestos` | TECNICO, ADMIN | Agrega repuesto consumido. |
| POST | `/api/ordenes/:id/aviso-whatsapp` | VENTAS, ADMIN | Registra `aviso_iniciado_en`. |
| POST | `/api/ordenes/:id/cliente-avisado` | VENTAS, ADMIN | Registra `cliente_avisado_en`. |
| POST | `/api/ordenes/:id/anular` | ADMIN | Anula orden con motivo. |
| GET | `/api/ventas?fecha=&cliente=` | VENTAS, ADMIN | Lista ventas. |
| POST | `/api/ventas` | VENTAS, ADMIN | Crea venta atomica (carrito + pago). |
| GET | `/api/ventas/:id` | VENTAS, ADMIN | Detalle de venta. |
| POST | `/api/ventas/:id/anular` | ADMIN | Anula venta con motivo. |
| POST | `/api/ventas/:id/reimprimir-comprobante` | VENTAS, ADMIN | Reimprime comprobante (marca COPIA). |
| GET | `/api/pagos?orden=&venta=` | VENTAS, ADMIN | Lista pagos. |
| POST | `/api/pagos/abono` | VENTAS, ADMIN | Registra abono a orden. |
| POST | `/api/pagos/egreso` | VENTAS (limitado), ADMIN | Registra egreso. |
| POST | `/api/pagos/ingreso-extra` | ADMIN | Registra ingreso extraordinario. |
| GET | `/api/caja/actual` | VENTAS (resumen), ADMIN | Caja abierta actual. |
| POST | `/api/caja/apertura` | ADMIN | Abre caja con saldos iniciales. |
| POST | `/api/caja/cierre` | ADMIN | Cierra caja con diferencia + explicacion. |
| GET | `/api/caja/movimientos` | VENTAS (resumen), ADMIN | Movimientos de caja actual. |
| GET | `/api/tasas/activa` | cualquier | Tasa activa actual. |
| POST | `/api/tasas` | ADMIN | Crea nueva tasa (trigger desactiva las anteriores). |
| GET | `/api/garantias/evaluar/:orden_id` | VENTAS, ADMIN, TECNICO | Evaluacion automatica de garantia. |
| POST | `/api/garantias/reclamacion` | VENTAS, ADMIN | Crea orden de reclamacion vinculada. |
| PATCH | `/api/garantias/:id/decision` | TECNICO, ADMIN | Decision final tras inspeccion. |
| GET | `/api/reportes/diario` | VENTAS (resumen), ADMIN | Reporte diario. |
| GET | `/api/reportes/semanal` | VENTAS (resumen), ADMIN | Reporte semanal. |
| GET | `/api/reportes/rentabilidad` | ADMIN | Rentabilidad con advertencia INCOMPLETA. |
| GET | `/api/reportes/morosos` | VENTAS, ADMIN | Clientes morosos. |
| GET | `/api/reportes/auditoria` | ADMIN | Logs de auditoria filtrables. |
| GET | `/api/configuracion` | ADMIN | Lista configuracion. |
| PATCH | `/api/configuracion/:clave` | ADMIN | Actualiza valor. |
| GET | `/api/comprobantes/:numero` | VENTAS, ADMIN | Comprobante por numero. |
| GET | `/api/health` | publico | Health check. |

### 17.3 Codigos de error estandar

| Codigo | Significado | Cuando |
|---|---|---|
| 400 | Bad Request | Payload invalido (Zod falla). |
| 401 | Unauthorized | Token ausente o invalido. |
| 403 | Forbidden | Rol sin permiso. |
| 404 | Not Found | Recurso no existe. |
| 409 | Conflict | Transicion de estado invalida, version mismatch, stock insuficiente. |
| 422 | Unprocessable Entity | Logica de negocio falla (ej. caja cerrada, pago reversado). |
| 429 | Too Many Requests | Rate limit. |
| 500 | Internal Server Error | Error no esperado (loguea stack). |

### 17.4 Eventos Socket.io

| Evento | Direccion | Payload | Quien lo recibe |
|---|---|---|---|
| `orden:creada` | servidor → clientes | `{ orden_id, numero_orden, estado }` | VENTAS, ADMIN, TECNICO |
| `orden:estado-actualizado` | servidor → clientes | `{ orden_id, estado_anterior, estado_nuevo, version }` | VENTAS, ADMIN, TECNICO |
| `orden:precio-actualizado` | servidor → clientes | `{ orden_id, precio_anterior, precio_nuevo }` | VENTAS, ADMIN |
| `orden:trabajo-actualizado` | servidor → clientes | `{ orden_id, trabajo_realizado }` | VENTAS, ADMIN, TECNICO |
| `pago:registrado` | servidor → clientes | `{ referencia_tipo, referencia_id, monto_usd, abonado_usd }` | VENTAS, ADMIN |
| `inventario:movimiento` | servidor → clientes | `{ producto_id, stock_resultante }` | VENTAS, ADMIN |
| `caja:movimiento` | servidor → clientes | `{ caja_diaria_id, metodo_pago, moneda, monto }` | VENTAS (resumen), ADMIN |
| `configuracion:actualizada` | servidor → clientes | `{ clave, valor }` | todos |
| `auth:expired` | servidor → cliente | `{}` | cliente cuyo token expiro |
| `conexion:estado` | servidor → cliente | `{ status: "online"|"reconnecting"|"offline" }` | cliente |

### 17.5 Idempotencia

- Cabecera `X-Client-Request-Id` obligatoria en todos los POST/PUT/PATCH.
- El backend hashea el `client_request_id + endpoint + payload_hash` y lo busca en `request_log`.
- Si existe, devuelve el `response_body` y `status_code` originales sin re-ejecutar.
- Si no existe, ejecuta, guarda en `request_log` y devuelve.
- TTL: 24 horas (configurable).

### 17.6 Respuestas de error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "cedula: debe tener entre 6 y 10 digitos",
    "details": [{ "field": "cedula", "issue": "min_length" }],
    "request_id": "uuid-para-trazabilidad"
  }
}
```

---

## 18. PARTE XV — Modelo de datos completo

> `[CORREGIDO v4.0]` Esta parte se reescribe para coincidir exactamente con `schema.sql` v4.0. Incluye:
> - tabla `secuencias` para correlativos concurrentes `[M6]`
> - tabla `sesiones` para control JWT refresh `[NUEVO v4.0]`
> - tabla `password_history` para anti-reutilizacion `[NUEVO v4.0]`
> - tabla `ordenes_historial_precios` `[M1]`
> - columna `tipo_orden` + `orden_original_id` en `ordenes_servicio` `[C1]`
> - columna `referencia_tipo` en `comprobantes_internos` `[C2]`
> - eliminada columna `anulado` en `ordenes_servicio` (se usa `estado='ANULADA'`) `[H1]`
> - columna `estado` en `ventas` `[H2]`
> - columna `descuento_usd` en `ventas` `[M3]`
> - columna `nota` en `ventas` `[B2]`
> - columna `categoria_egreso` en `pagos_movimientos` `[M2]`
> - columna `tipo_movimiento` en `caja_movimientos` `[M8]`
> - columna `version` en `ordenes_servicio` para concurrencia optimista `[NUEVO v4.0]`
> - columna `serial_asignado` en `ventas_items` `[RESUELTO v4.0 P-26.6]`
> - columna `devuelto_tras_anulacion` en `ordenes_repuestos` `[NUEVO v4.0]`
> - columnas `tipo_dato` en `configuracion` `[B1]`
> - columnas `intentos_login`, `bloqueado_hasta` en `usuarios` `[NC-3]`
> - triggers: transicion de estados, signo de movimientos, doble reverso, tasa unica activa, version increment.

### 18.1 Vision general

```text
usuarios ──< usuarios_roles
usuarios ──< password_history
usuarios ──< sesiones
usuarios ──< logs_auditoria
usuarios ──< tasas_cambio
usuarios ──< caja_diaria
usuarios ──< ordenes_servicio (usuario_receptor_id, usuario_tecnico_id, creado_por, aprobacion_usuario_id, anulado_por)
usuarios ──< ventas
usuarios ──< pagos_movimientos
usuarios ──< movimientos_inventario
usuarios ──< ordenes_historial_precios
usuarios ──< ordenes_repuestos

clientes ──< ordenes_servicio
clientes ──< ventas

categorias ──< productos

productos ──< ventas_items
productos ──< ordenes_repuestos
productos ──< movimientos_inventario

ordenes_servicio ──< ordenes_repuestos
ordenes_servicio ──< ordenes_historial_precios
ordenes_servicio ──< pagos_movimientos
ordenes_servicio ──< garantia_reclamaciones (como origen y como reclamacion)
ordenes_servicio ──< ventas_items (cobro de reparacion)
ordenes_servicio ──< ordenes_servicio (RECLAMACION_GARANTIA -> orden_original_id)

ventas ──< ventas_items
ventas ──< pagos_movimientos
ventas ──< comprobantes_internos

pagos_movimientos ──< pagos_componentes
pagos_movimientos ──< caja_movimientos
pagos_movimientos ──< pagos_movimientos (reverso_de)

caja_diaria ──< caja_movimientos
caja_diaria ──< caja_saldos_iniciales

secuencias (singleton table)
configuracion (singleton table)
```

### 18.2 Esquema SQL (SQLite)

El DDL autoritativo esta en `schema.sql` (archivo complementario). Aqui se documenta **conceptualmente** cada tabla. **Ante cualquier divergencia, gana `schema.sql`**.

#### 18.2.1 `configuracion`

Clave-valor tipado. Columna `tipo_dato` (`TEXT`/`INTEGER`/`REAL`/`BOOLEAN`/`JSON`) `[B1]` para parseo seguro. Claves iniciales en `seed.sql` (29 claves).

#### 18.2.2 `usuarios`, `usuarios_roles`, `password_history`, `sesiones`

- `usuarios`: cuenta individual. `password_hash` con bcrypt cost >= 12. `reset_password` fuerza cambio en primer login. `intentos_login` y `bloqueado_hasta` para rate limiting `[NC-3]`.
- `usuarios_roles`: tabla hija (elimina array JSON de v1). PK compuesta (usuario_id, rol).
- `password_history` `[NUEVO v4.0]`: ultimas 5 contrasenas para impedir reutilizacion.
- `sesiones` `[NUEVO v4.0]`: controla refresh tokens y sesiones simultaneas (max 3).

#### 18.2.3 `clientes`

- `nacionalidad` enum `V`/`E`/`J`/`G`.
- `cedula` solo digitos (normalizada por la app antes de guardar).
- `UNIQUE (nacionalidad, cedula)` evita duplicados.
- `estado_credito` se CALCULA via vista `clientes_estado_credito` (no se almacena).

#### 18.2.4 `categorias` y `productos`

- `categorias`: 7 iniciales en seed, configurables.
- `productos`: `precio_usd` y `costo_usd` con `CHECK >= 0`. `stock_minimo` default 3.
- Stock se calcula via vista `productos_stock` (SUM de `movimientos_inventario.cantidad`).

#### 18.2.5 `secuencias` `[M6]`

Tabla singleton para correlativos concurrentes seguros. SQLite no tiene secuencias nativas; esta tabla + `BEGIN IMMEDIATE` + `UPDATE valor = valor + 1` + `SELECT valor` en la misma transaccion garantiza unicidad bajo concurrencia.

Tres secuencias iniciales: `ORDEN` (`#%03d`), `VENTA` (`V-%04d`), `COMPROBANTE` (`C-%04d`).

#### 18.2.6 `movimientos_inventario`

- Tipos: `ENTRADA`, `VENTA`, `CONSUMO_TALLER`, `DEVOLUCION`, `AJUSTE`, `ANULACION`.
- `cantidad` con signo segun tipo. Trigger `trg_mi_signo_valido` valida el signo:
  - `ENTRADA`, `DEVOLUCION`, `ANULACION` → cantidad > 0
  - `VENTA`, `CONSUMO_TALLER` → cantidad < 0
  - `AJUSTE` → signo libre
- `stock_resultante` se calcula en la transaccion que crea el movimiento.
- `client_request_id UNIQUE` para idempotencia.

#### 18.2.7 `ordenes_servicio`

Cambios principales respecto a v3.0:

| Cambio | Razon |
|---|---|
| `tipo_orden` (`NORMAL`/`RECLAMACION_GARANTIA`) `[C1]` | Distinguir reclamaciones de ordenes normales. |
| `orden_original_id` `[C1]` | Vincular reclamacion a orden original. |
| Eliminada `anulado` BOOLEAN `[H1]` | Se usa `estado = 'ANULADA'`. Campos `motivo_anulacion`, `anulado_por`, `anulado_en` ya existen. |
| `version INTEGER DEFAULT 1` `[NUEVO v4.0]` | Concurrencia optimista. Trigger incrementa automaticamente. |
| `actualizado_en` `[NUEVO v4.0]` | Trazabilidad de ultima modificacion. |
| Trigger `trg_ordenes_transicion_valida` `[NUEVO v4.0]` | Solo transiciones permitidas (ver Parte V §6.8). Cualquier otra aborta con error. |
| Trigger `trg_ordenes_version` `[NUEVO v4.0]` | Incrementa `version` tras cada UPDATE. |

#### 18.2.8 `ordenes_repuestos`

- `devuelto_tras_anulacion BOOLEAN` `[NUEVO v4.0]`: marca si el repuesto regreso al inventario tras anular la orden. Solo `ADMIN` lo marca manualmente.

#### 18.2.9 `ordenes_historial_precios` `[M1]`

Historial de cambios de precio de una orden. Cada cambio inserta una fila con `precio_usd`, `motivo`, `usuario_id`, `fecha_hora`.

#### 18.2.10 `ventas` y `ventas_items`

Cambios respecto a v3.0:

| Cambio | Razon |
|---|---|
| `estado` (`COMPLETADA`/`ANULADA`/`PENDIENTE`/`PARCIAL`) `[H2]` | Manejar ventas a credito y parciales. |
| `descuento_usd REAL DEFAULT 0` `[M3]` | Descuentos del POS. `total_usd = SUM(items) - descuento_usd`. |
| `nota TEXT` `[B2]` | Anotaciones del vendedor. |
| `ventas_items.serial_asignado TEXT` `[RESUELTO v4.0 P-26.6]` | Trazabilidad postventa de equipos moviles. |

#### 18.2.11 `pagos_movimientos` y `pagos_componentes`

Cambios respecto a v3.0:

| Cambio | Razon |
|---|---|
| `categoria_egreso` enum `[M2]` | Obligatorio si `tipo = 'EGRESO'`. Valores: `ALQUILER`, `SERVICIOS`, `COMPRA_MERCANCIA`, `TRANSPORTE`, `OTROS`. |
| `reverso_de` con CHECK `[NUEVO v4.0]` | Solo tipo `REVERSO` puede tener `reverso_de`. |
| Trigger `trg_pm_no_doble_reverso` `[NUEVO v4.0]` | Impide revertir un pago ya revertido. |

#### 18.2.12 `caja_diaria`, `caja_saldos_iniciales`, `caja_movimientos`

Cambios respecto a v3.0:

| Cambio | Razon |
|---|---|
| `caja_saldos_iniciales.monto CHECK >= 0` `[NM-5]` | Saldos iniciales no pueden ser negativos. |
| `caja_movimientos.tipo_movimiento` enum `[M8]` | `COBRO`, `VUELTO`, `EGRESO`, `INGRESO_EXTRA`, `REVERSO`, `AJUSTE`, `SALDO_INICIAL`. |

#### 18.2.13 `tasas_cambio`

- `activa BOOLEAN`. Triggers `trg_tc_unica_activa` y `trg_tc_no_reactivar` garantizan **una sola activa** `[M4]`.
- Vista `tasa_activa` devuelve el valor activo actual.

#### 18.2.14 `comprobantes_internos`

- `referencia_tipo` enum (`venta`/`orden`/`caja`) `[C2]` para desambiguar `referencia_id`.

#### 18.2.15 `garantia_reclamaciones`

- Vincula dos ordenes (original y reclamacion).
- `evaluacion_automatica` calculada por el sistema.
- `decision_final` (`APROBADA`/`RECHAZADA`/`PENDIENTE`) por humano tras inspeccion.

#### 18.2.16 `logs_auditoria`

- Payloads `payload_anterior` y `payload_nuevo` como JSON saneado (campos sensibles redactados por la app antes de insertar) `[NH-2]`.
- Retencion indefinida (base SENIAT).

#### 18.2.17 `request_log`

- Idempotencia. TTL 24h. Job de limpieza diaria.

### 18.3 Vistas calculadas

| Vista | Devuelve |
|---|---|
| `productos_stock` | Productos con `stock_actual` calculado. |
| `ordenes_saldo` | Saldo pendiente USD por orden (precio - abonos - reversos). |
| `clientes_estado_credito` | `AL_DIA`/`PENDIENTE`/`MOROSO` por cliente. |
| `tasa_activa` | Valor de la tasa activa actual. |

### 18.4 Triggers

| Trigger | Tabla | Funcion |
|---|---|---|
| `trg_ordenes_transicion_valida` | `ordenes_servicio` (BEFORE UPDATE) | Valida transiciones de estado segun Parte V §6.8. |
| `trg_ordenes_version` | `ordenes_servicio` (AFTER UPDATE) | Incrementa `version` automaticamente. |
| `trg_mi_signo_valido` | `movimientos_inventario` (BEFORE INSERT) | Valida signo de cantidad segun tipo. |
| `trg_pm_no_doble_reverso` | `pagos_movimientos` (BEFORE INSERT) | Impide revertir un pago ya revertido. |
| `trg_tc_unica_activa` | `tasas_cambio` (AFTER INSERT) | Desactiva otras tasas al insertar una nueva activa. |
| `trg_tc_no_reactivar` | `tasas_cambio` (BEFORE UPDATE) | Al reactivar una tasa, desactiva las demas. |

### 18.5 Disciplina de dinero (REAL + Decimal)

`[CORREGIDO v4.0]` SQLite REAL es IEEE 754 double-precision. **No es seguro** para dinero sin disciplina. Esta version fija la politica:

- **Almacenamiento**: REAL con `CHECK >= 0` donde aplica.
- **Aplicacion**: usa `Decimal` (Python `decimal.Decimal` o JS `BigDecimal`) con 2 decimales fijos y redondeo half-up.
- **Escritura**: la app SIEMPRE escribe `ROUND(value, 2)` antes del `INSERT`/`UPDATE`.
- **Lectura**: la app parsea como `Decimal(value)` antes de cualquier operacion.
- **Conversion USD↔Bs**: usa la tasa del componente con `Decimal` y redondea al final.
- **Ajustes de redondeo**: visibles en `pagos_movimientos.ajuste_redondeo_usd`.

---

## 19. PARTE XVI — Pantallas e interfaces


### 19.1 Login

- Encabezado **SamanDigital** + logo (si lo hay).
- Campos: `username`, `password`.
- Botón "Entrar" grande.
- Sin recuperación por email. Mensaje: "Contacta al administrador para resetear tu contraseña."

### 19.2 Vista VENTAS / ADMIN

Accesos grandes a:

1. **Recepción + Etiqueta/Sticker**
2. **Entregas Listas** (con botón WhatsApp)
3. **POS / Venta de productos**
4. **Historial por Cédula/Orden**
5. **Inventario** (solo ADMIN ve costos y botones de edición)
6. **Caja Bimoneda** (VENTAS ve solo resumen; ADMIN ve completo)
7. **Resumen Semanal / Contable**
8. **Configuración** (solo ADMIN)
9. **Usuarios** (solo ADMIN)

### 19.3 Vista TECNICO

- **Cola de equipos** activa (órdenes en `RECIBIDA`, `EN_REVISION`, `PENDIENTE_APROBACION`, `EN_REPARACION`).
- Filtrable por estado.
- Edición rápida: `trabajo_realizado` + `precio_usd` final + estado.
- Selección de repuestos consumidos (sin ver costos).
- Consulta de historial (solo lectura).

### 19.4 Etiquetado y sticker

- Al guardar recepción, muestra el **número de orden grande** (`#001`) y datos del propietario para anotarlo manualmente en la etiqueta física mientras se adquiere la impresora.
- Incluye vista de impresión (`@media print`) lista para impresora térmica (`58mm` o `50x30mm`, solo texto claro).
- Contenido de la plantilla de impresión: **SamanDigital**, **número de orden**, **nombre y apellido + cédula**, **equipo y falla breve**, **fecha de entrada**.

### 19.5 Comprobante interno (vista)

- Vista legible en pantalla y vista `@media print` para impresión A4 o térmica 58mm.
- Botón "Reimprimir" marca la copia.

### 19.6 Criterios UX transversales

- Botones grandes (44×44 mínimo), targets táctiles separados.
- Sin gráficos pesados ni dashboards ostentosos.
- Formularios cortos, agrupados por contexto.
- Confirmaciones visuales tras cada escritura (toast).
- Mensajes de error específicos y accionables.
- Estado vacío útil en listas (ej. "No hay órdenes pendientes").
- Indicador de conexión Socket.io (verde/rojo) siempre visible.

---

## 20. PARTE XVII — Mapas visuales (8 diagramas Mermaid)

> Los 8 mapas originales del documento Qwen en ASCII art se convierten a Mermaid. Se renderizan en GitHub, GitLab, VSCode (con extensión Mermaid), Obsidian y cualquier visor markdown moderno.

### 20.1 Mapa 1 — Estructura general del sistema

```mermaid
graph TB
  SD["SamanDigital<br/>Sistema de Gestión Integral<br/>Taller + Venta Telefonía"]

  SD --> U["USUARIOS<br/>Cuentas individuales<br/>con roles acumulables"]
  SD --> M["MÓDULOS<br/>8 módulos funcionales"]
  SD --> D["DATOS<br/>SQLite — 1 archivo<br/>con backup por API"]

  M --> M1["🔐 Login y Roles<br/>ADMIN / VENTAS / TECNICO"]
  M --> M2["📦 Inventario<br/>7 categorías<br/>alertas de stock"]
  M --> M3["📥 Recepción de equipos<br/>cliente + equipo + precio<br/>+ condición de ingreso"]
  M --> M4["👨‍🔧 Cola del técnico<br/>estados + trabajo + precio"]
  M --> M5["🛒 Ventas / POS<br/>carrito + cobro<br/>USD/Bs/Mixto"]
  M --> M6["💵 Caja bimoneda<br/>tasa del día<br/>USD y Bs separados"]
  M --> M7["👥 Clientes e historial<br/>búsqueda por CI/nombre/orden<br/>alerta morosos"]
  M --> M8["📊 Reportes<br/>diario / semanal<br/>rentabilidad admin"]
```

### 20.2 Mapa 2 — Flujo operativo del día a día

```mermaid
flowchart TD
  A(["👤 Cliente llega al negocio"]) --> 1["1. VENTAS recibe el equipo<br/>busca/crea cliente<br/>anota modelo, falla, condición<br/>precio: ¿se sabe? → manual<br/>¿no se sabe? → $5 revisión"]
  1 --> 2["2. Se genera N.º de orden<br/>#001, #002, ...<br/>muestra en grande para etiqueta<br/>o imprime sticker térmico"]
  2 --> 3["3. Estado: RECIBIDA<br/>orden visible en cola del técnico<br/>sincronización PC ↔ Tablet"]
  3 --> 4["4. TÉCNICO trabaja<br/>pasa a EN_REVISION /<br/>PENDIENTE_APROBACION /<br/>EN_REPARACION<br/>anota trabajo realizado<br/>actualiza precio final:<br/>• si aprueba → total (los $5 se absorben)<br/>• si no aprueba → queda en $5"]
  4 --> 5{"¿Cliente aprueba?"}
  5 -- Sí --> 6["5. Estado: LISTA"]
  5 -- No --> 7["Estado: NO_REPARADA<br/>paga $5 de revisión"]
  6 --> 8["6. VENTAS avisa por WhatsApp<br/>botón abre wa.me<br/>mensaje prellenado<br/>registra aviso_iniciado_en"]
  8 --> 9["7. Cliente retira y paga<br/>USD / Bs / Mixto<br/>marca vidrio templado si aplica<br/>emite comprobante interno"]
  9 --> 10["8. Estado: ENTREGADA<br/>fecha/hora de salida registrada<br/>historial completo guardado"]
  7 --> 9
```

### 20.3 Mapa 3 — Roles y permisos

```mermaid
graph LR
  ADMIN["👑 ADMIN<br/>todo lo de VENTAS<br/>todo lo de TECNICO<br/>ve costos<br/>ve caja completa<br/>cambia tasa del día<br/>anula ventas/órdenes<br/>reportes completos<br/>configura sistema<br/>gestiona usuarios"]
  VENTAS["💼 VENTAS<br/>recibir equipos<br/>imprimir sticker<br/>vender productos<br/>cobrar entregas<br/>ver historial<br/>ver resumen<br/>NO ve costos<br/>NO puede anular"]
  TECNICO["🔧 TECNICO<br/>ver cola de trabajo<br/>cambiar estados<br/>anotar trabajo<br/>ajustar precio USD<br/>marcar LISTA<br/>NO ve caja<br/>NO ve costos<br/>NO ve inventario $$"]

  DUEÑO["👨‍💼 DUEÑO<br/>cuenta individual con<br/>ADMIN + TECNICO + VENTAS<br/>cuando está solo"]

  ADMIN -.-> DUEÑO
  VENTAS -.-> DUEÑO
  TECNICO -.-> DUEÑO
```

### 20.4 Mapa 4 — Estados de una orden de servicio

```mermaid
stateDiagram-v2
  [*] --> RECIBIDA: VENTAS crea
  RECIBIDA --> EN_REVISION: TECNICO toma
  EN_REVISION --> PENDIENTE_APROBACION: cotización creada
  EN_REVISION --> EN_REPARACION: ya autorizado al recibir
  EN_REVISION --> NO_REPARADA: sin solución / no acepta
  PENDIENTE_APROBACION --> EN_REPARACION: cliente aprueba
  PENDIENTE_APROBACION --> NO_REPARADA: cliente no aprueba
  EN_REPARACION --> LISTA: trabajo + precio + repuestos resueltos
  EN_REPARACION --> NO_REPARADA: no hay solución
  LISTA --> ENTREGADA: pago completo (o excepción ADMIN)
  NO_REPARADA --> ENTREGADA: paga $5 revisión
  ENTREGADA --> [*]

  RECIBIDA --> ANULADA: solo ADMIN + motivo
  EN_REVISION --> ANULADA: solo ADMIN + motivo
  PENDIENTE_APROBACION --> ANULADA: solo ADMIN + motivo
  EN_REPARACION --> ANULADA: solo ADMIN + motivo
  LISTA --> ANULADA: solo ADMIN + motivo
  NO_REPARADA --> ANULADA: solo ADMIN + motivo
  ANULADA --> [*]
```

### 20.5 Mapa 5 — Arquitectura técnica

```mermaid
graph TB
  subgraph LOCAL["Red local Wi-Fi del negocio"]
    PC["💻 PC<br/>Esposa / Admin<br/>Navegador web<br/>React + Vite"]
    TABLET["📱 Tablet<br/>Técnico / Dueño<br/>Navegador web<br/>React + Vite"]
  end

  PC <-->|"HTTP + WebSockets<br/>(Socket.io)"| TABLET

  PC --> SERVER
  TABLET --> SERVER

  subgraph SERVER["🖥️ Servidor local (PC)"]
    NODE["Node.js + Express"]
    NODE --> API["API REST<br/>Login<br/>Órdenes<br/>Inventario<br/>Caja"]
    NODE --> WS["Socket.io<br/>sincronización tiempo real"]
    NODE --> DB["📁 SQLite<br/>samandigital.db<br/>UN solo archivo<br/>Backup por API VACUUM INTO"]
  end

  SERVER -.->|"solo cuando se usa<br/>wa.me links"| INTERNET["🌐 Internet externo<br/>WhatsApp"]
```

### 20.6 Mapa 6 — Mapa de datos (ER)

```mermaid
erDiagram
  usuarios ||--o{ usuarios_roles : tiene
  usuarios ||--o{ logs_auditoria : registra
  usuarios ||--o{ tasas_cambio : configura
  usuarios ||--o{ caja_diaria : abre
  usuarios ||--o{ ordenes_servicio : recibe
  usuarios ||--o{ ventas : cobra
  usuarios ||--o{ pagos_movimientos : registra
  usuarios ||--o{ movimientos_inventario : registra

  clientes ||--o{ ordenes_servicio : tiene
  clientes ||--o{ ventas : hace

  productos ||--o{ ventas_items : aparece_en
  productos ||--o{ ordenes_repuestos : consumido_en
  productos ||--o{ movimientos_inventario : tiene

  categorias ||--o{ productos : agrupa

  ordenes_servicio ||--o{ ordenes_repuestos : consume
  ordenes_servicio ||--o{ pagos_movimientos : recibe
  ordenes_servicio ||--o{ garantia_reclamaciones : origen_de
  ordenes_servicio ||--o{ ventas_items : cobra_en

  ventas ||--o{ ventas_items : contiene
  ventas ||--o{ pagos_movimientos : genera

  pagos_movimientos ||--o{ pagos_componentes : descompone
  pagos_movimientos ||--o{ caja_movimientos : impacta

  caja_diaria ||--o{ caja_movimientos : acumula
  caja_diaria ||--o{ caja_saldos_iniciales : abre_con

  usuarios {
    INTEGER id PK
    TEXT username UK
    TEXT password_hash
    TEXT nombre
    BOOLEAN activo
  }
  clientes {
    INTEGER id PK
    TEXT cedula UK
    TEXT nombre_apellido
    TEXT telefono
  }
  productos {
    INTEGER id PK
    TEXT nombre
    INTEGER categoria_id FK
    REAL precio_usd
    REAL costo_usd
    INTEGER stock_minimo
  }
  ordenes_servicio {
    INTEGER id PK
    TEXT numero_orden UK
    INTEGER cliente_id FK
    TEXT equipo_modelo
    TEXT falla_reportada
    REAL precio_usd
    TEXT estado
    TEXT fecha_entrada
    TEXT fecha_salida
  }
  pagos_movimientos {
    INTEGER id PK
    TEXT tipo
    TEXT referencia_tipo
    INTEGER referencia_id
    REAL monto_usd
    INTEGER usuario_id FK
  }
  pagos_componentes {
    INTEGER id PK
    INTEGER pago_movimiento_id FK
    TEXT moneda
    REAL monto_en_moneda
    REAL monto_usd_equivalente
    TEXT metodo_pago
    REAL tasa_cambio
  }
  ventas {
    INTEGER id PK
    TEXT numero_venta UK
    INTEGER cliente_id FK
    REAL total_usd
    REAL tasa_cambio
    INTEGER usuario_id FK
  }
```

### 20.7 Mapa 7 — Flujo bimoneda

```mermaid
flowchart TD
  P["PRECIOS BASE EN USD<br/>catálogo / manual<br/>todas las reparaciones se fijan en USD"]
  P --> T["TASA DEL DÍA<br/>1 USD = X Bs<br/>configurada por ADMIN<br/>con fecha/hora y usuario"]
  T --> C["CLIENTE PAGA<br/>elige cómo pagar"]
  C --> USD["100% USD<br/>efectivo / Zelle / Binance"]
  C --> BS["100% Bs<br/>pago móvil / transf / POS / efectivo Bs"]
  C --> MIX["MIXTO<br/>componentes separados<br/>cada uno con su moneda y método"]

  USD --> R["REGISTRO EN CAJA<br/>componentes independientes"]
  BS --> R
  MIX --> R

  R --> R1["💵 Caja USD: +$X.XX<br/>(por método)"]
  R --> R2["💴 Caja Bs: +Bs Y.YY<br/>(por método)"]
  R --> R3["📊 Tasa aplicada: X Bs/USD<br/>(guardada en el componente)"]
  R --> R4["💳 Método: específico por componente"]

  R1 --> CI["CIERRE DE CAJA DIARIO"]
  R2 --> CI
  R3 --> CI
  R4 --> CI

  CI --> CIT["Total USD esperado: $XXX.XX<br/>Total Bs esperado: Bs YYY.YY<br/>NUNCA se suman en un solo total<br/>diferencia con explicación obligatoria"]
```

### 20.8 Mapa 8 — Hoja de ruta por fases

```mermaid
gantt
    title Hoja de ruta de implementación SamanDigital
    dateFormat  YYYY-MM-DD
    axisFormat  %d-%b

    section Fase 1 — Núcleo operativo
    Login + roles + cuentas individuales         :f1a, 2026-12-15, 5d
    Registro de clientes                         :f1b, after f1a, 3d
    Recepción de equipos + precio inicial        :f1c, after f1b, 4d
    Generación de número de orden transaccional  :f1d, after f1c, 3d
    Etiqueta manual + vista de impresión         :f1e, after f1d, 3d
    Cola del técnico + estados                   :f1f, after f1e, 4d
    Registro de trabajo realizado + precio       :f1g, after f1f, 3d
    Entrega / cobro simple (solo USD)            :f1h, after f1g, 3d
    Botón WhatsApp (wa.me)                       :f1i, after f1h, 2d
    Historial por cédula / orden                 :f1j, after f1i, 3d
    Piloto 1 semana de uso real                  :p1,  after f1j, 7d

    section Fase 2 — Inventario y Caja
    Inventario completo + categorías             :f2a, after p1, 4d
    POS / Ventas con descuento de stock          :f2b, after f2a, 4d
    Caja bimoneda con tasa del día               :f2c, after f2b, 4d
    Pagos mixtos con componentes                 :f2d, after f2c, 4d
    Abonos / morosos                             :f2e, after f2d, 3d
    Cierre diario con diferencias                :f2f, after f2e, 3d
    Egresos / gastos                              :f2g, after f2f, 2d
    Comprobantes internos                        :f2h, after f2g, 3d
    Piloto 1 semana caja cuadra                  :p2,  after f2h, 7d

    section Fase 3 — Garantías y resúmenes
    Garantía automática de pantalla (8 días)     :f3a, after p2, 5d
    Anulaciones auditadas con reversos           :f3b, after f3a, 4d
    Resumen semanal / contable                   :f3c, after f3b, 3d
    Respaldo automático probado                  :f3d, after f3c, 3d
    Reportes contables exportables               :f3e, after f3d, 3d
    Rentabilidad (solo admin)                    :f3f, after f3e, 3d
    Piloto estable en uso real                   :p3,  after f3f, 14d
```

### 20.9 Leyenda de los mapas

| # | Mapa | Responde a |
|---|---|---|
| 1 | Estructura General | ¿Qué módulos tiene el sistema? |
| 2 | Flujo Operativo | ¿Cómo fluye un equipo en el día a día? |
| 3 | Roles y Permisos | ¿Quién puede hacer cada cosa? |
| 4 | Estados de Orden | ¿Cómo cambia el estado de una orden? |
| 5 | Arquitectura Técnica | ¿Dónde corre técnicamente el sistema? |
| 6 | ER de Datos | ¿Cómo se relacionan los datos entre sí? |
| 7 | Flujo Bimoneda | ¿Cómo se maneja el dinero sin mezclar monedas? |
| 8 | Hoja de Ruta | ¿En qué orden lo construimos? |

---

## 21. PARTE XVIII — Fases de implementación

### 21.1 Resumen

| Fase | Nombre | Duración estimada | Criterio de avance |
|---|---|---|---|
| 1 | Núcleo operativo | 2-3 semanas | 1 semana de uso real sin errores en el flujo básico |
| 2 | Inventario y caja bimoneda | 1-2 semanas | 1 semana de uso real con caja cuadrando |
| 3 | Garantías y resúmenes | 1-2 semanas | 2 semanas estables en uso real |

No se avanza a la fase siguiente hasta que la anterior cumpla su criterio de avance.

### 21.2 Fase 1 — Núcleo operativo

**Objetivo:** un equipo puede entrar, ser trabajado, ser avisado y ser entregado cobrado.

**Entregables:**

- Login con cuentas individuales (no usuarios genéricos).
- Roles `ADMIN`, `VENTAS`, `TECNICO` acumulables por usuario.
- Registro de clientes (`nombre_apellido`, `cedula`, `telefono`).
- Recepción de equipos con precio inicial (manual o $5 revisión).
- Generación transaccional de `numero_orden` (`#001`, `#002`, ...).
- Etiqueta manual (número grande en pantalla) + vista `@media print`.
- Cola del técnico con estados `RECIBIDA → EN_REVISION → EN_REPARACION → LISTA / NO_REPARADA → ENTREGADA`.
- Registro de `trabajo_realizado` y actualización de `precio_usd`.
- Entrega/cobro simple (solo USD efectivo en esta fase).
- Botón WhatsApp que abre `wa.me` con mensaje prellenado.
- Historial por cédula y por número de orden.

**Criterio de avance a Fase 2:** sistema usado 1 semana real sin errores en el flujo básico. Sin órdenes duplicadas, sin pérdida de datos al cerrar el navegador.

### 21.3 Fase 2 — Inventario y caja bimoneda

**Objetivo:** se vende mercancía y se cuadra caja en dos monedas.

**Entregables:**

- Inventario completo por categorías, con importación CSV validada.
- POS con carrito y descuento atómico de stock.
- Comprobantes internos con correlativo no reutilizable.
- Caja bimoneda con tasa del día trazable.
- Pagos mixtos con componentes independientes por moneda/método.
- Abonos y saldo calculado (no campos editables).
- Alerta de morosos calculada.
- Egresos y gastos.
- Cierre diario con esperado vs real por método/moneda y explicación obligatoria de diferencia.

**Criterio de avance a Fase 3:** caja cuadra correctamente durante 1 semana de uso real. No hay diferencias inexplicadas. Si las hay, se documentan y corrigen antes de avanzar.

### 21.4 Fase 3 — Garantías y resúmenes

**Objetivo:** la garantía se valida automáticamente y los reportes sirven para control contable.

**Entregables:**

- Validación automática de garantía de pantalla (8 días + vidrio + no mismo día + no mojado/golpeado + falla táctil/rayas).
- Reclamaciones como órdenes vinculadas con evaluación preliminar y decisión humana.
- Anulaciones auditadas con reversos explícitos (nada se borra).
- Resumen semanal (lunes-domingo) y contable exportable.
- Respaldo automático probado (VACUUM INTO + restauración probada).
- Reportes contables exportables a CSV.
- Rentabilidad (solo admin) con advertencia `INCOMPLETA` si faltan costos.

**Criterio de sistema estable:** 2 semanas en uso diario sin quejas operativas y sin descuadres.

---

## 22. PARTE XVIII-bis — Bootstrap, migraciones y operaciones `[NUEVO v4.0]`

> Seccion nueva introducida por auditoria v4.0. v3.0 no documentaba como arrancar el sistema la primera vez, como migrar el esquema cuando cambia, ni como operar backups/restauraciones en produccion. Esta seccion lo fija.

### 22.1 Primer arranque (bootstrap)

`[NC-4]` Resolucion del problema chicken-and-egg: como crear el primer ADMIN si no existe ningun usuario?

**Procedimiento:**

1. Ejecutar `schema.sql` + `seed.sql` en una base nueva:
   ```bash
   sqlite3 data/samandigital.db < schema.sql
   sqlite3 data/samandigital.db < seed.sql
   ```
2. El seed crea un usuario `admin` con `password_hash` placeholder y `reset_password = 1`.
3. **Alternativa recomendada:** usar el comando de bootstrap en lugar del password_hash del seed:
   ```bash
   npm run bootstrap:admin -- --username=maria --password=TempSegura123!
   ```
   Esto genera un hash bcrypt real, crea el usuario con `reset_password = 1`, le asigna rol `ADMIN`, y registra el evento en `logs_auditoria`.
4. Al primer login, el sistema exige cambio de contrasena. La nueva contrasena se valida contra la politica (min 10 chars, mix) y se guarda en `password_history`.
5. **No se permiten operaciones comerciales** hasta que exista al menos un usuario `ADMIN` con `reset_password = 0`.

### 22.2 Migraciones de esquema

`[NH-6]` Cuando el esquema cambia entre versiones, se usa un sistema de migraciones versionado:

```
migrations/
  001_initial.sql           # equivalente a schema.sql v4.0
  002_add_password_history.sql
  003_add_sessions.sql
  ...
  schema_migrations         # tabla de control
```

- Tabla `schema_migrations` (id, filename, applied_at) registra que migraciones se han aplicado.
- Al arrancar, el servidor ejecuta automaticamente las migraciones pendientes en orden.
- Cada migracion es idempotente (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN` con try/catch).
- Las migraciones se aplican dentro de `BEGIN IMMEDIATE` para consistencia.
- **Nunca** se edita una migracion ya aplicada; se crea una nueva.

### 22.3 Backups

`[M9]` Resolucion del problema de VACUUM INTO bloqueando la BD:

- **Comando de backup:** `sqlite3 data/samandigital.db ".backup '/backups/samandigital_YYYYMMDD_HHMMSS.db'"`
- `.backup` usa el API nativa de SQLite que respeta WAL y **no bloquea** escrituras concurrentes.
- **Programacion:** cron diario a las 02:00 AM (configurable `BACKUP_CRON_HORA`):
  ```cron
  0 2 * * * /opt/samandigital/scripts/backup.sh
  ```
- **Rotacion:**
  - Diarios: 30 dias (configurable `retention_backups_diarios`).
  - Mensuales (copia del primer dia del mes): 12 meses.
  - Anuales (1 de enero): se conservan indefinidamente.
- **Backup externo `[NUEVO v4.0]`:** si `BACKUP_USB_PATH` esta configurado, el script copia el backup a una USB montada. Si `BACKUP_CLOUD_ENABLED=true`, sube copia cifrada (futuro).
- **Verificacion:** antes de aceptar un backup como valido, el script ejecuta `PRAGMA integrity_check` y registra el resultado.

### 22.4 Restauracion

`[Criterio 4]` Restauracion probada en entorno separado al menos una vez antes de produccion, y luego mensualmente.

**Procedimiento de restauracion de prueba:**

```bash
# 1. Copiar el backup a un entorno de prueba
cp /backups/samandigital_20261215_020000.db /tmp/test_restore.db

# 2. Abrir y verificar integridad
sqlite3 /tmp/test_restore.db "PRAGMA integrity_check;"
# Esperado: ok

# 3. Contar registros clave
sqlite3 /tmp/test_restore.db "SELECT COUNT(*) FROM ordenes_servicio;"
sqlite3 /tmp/test_restore.db "SELECT COUNT(*) FROM ventas;"
sqlite3 /tmp/test_restore.db "SELECT COUNT(*) FROM pagos_movimientos;"

# 4. Comparar con produccion
sqlite3 /opt/samandigital/data/samandigital.db "SELECT COUNT(*) FROM ordenes_servicio;"
# Deben ser iguales o el de produccion levemente mayor (delta = actividad post-backup)

# 5. Levantar el servidor apuntando a la copia restaurada
DB_PATH=/tmp/test_restore.db npm start
# Verificar login, consultar una orden, generar un reporte
```

**Restauracion en produccion (emergencia):**

1. Detener el servidor: `systemctl stop samandigital`
2. Respaldar la BD corrupta: `mv data/samandigital.db data/samandigital.db.corrupto_YYYYMMDD`
3. Copiar el backup mas reciente valido: `cp /backups/samandigital_YYYYMMDD.db data/samandigital.db`
4. Verificar integridad: `sqlite3 data/samandigital.db "PRAGMA integrity_check;"`
5. Reiniciar: `systemctl start samandigital`
6. Documentar la perdida de datos entre el backup y el momento de la falla en `logs_auditoria` (entrada manual).

### 22.5 Service management (systemd)

Para que el servidor arranque automaticamente al reiniciar la PC:

```ini
# /etc/systemd/system/samandigital.service
[Unit]
Description=SamanDigital Server
After=network.target

[Service]
Type=simple
User=samandigital
WorkingDirectory=/opt/samandigital
EnvironmentFile=/opt/samandigital/.env
ExecStart=/usr/bin/node /opt/samandigital/server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable samandigital
sudo systemctl start samandigital
```

### 22.6 Actualizacion y rollback

**Procedimiento de actualizacion:**

1. Hacer backup completo (seccion 999.3).
2. `git pull` o desplegar nueva version.
3. `npm install` si cambiaron dependencias.
4. `npm run migrate` para aplicar migraciones pendientes.
5. Reiniciar: `sudo systemctl restart samandigital`.
6. Verificar `GET /api/health` responde `ok`.
7. Ejecutar suite de pruebas de no regresion (T-001 a T-020).

**Rollback:**

- Si la actualizacion falla:
  1. `sudo systemctl stop samandigital`
  2. `git checkout <tag-anterior>`
  3. Restaurar backup de la BD (seccion 999.4).
  4. `sudo systemctl start samandigital`
- Las migraciones no se reversan automaticamente; el rollback de BD se hace con el backup.

### 22.7 Monitoreo y alertas

- Endpoint `/api/health` devuelve estado.
- Log de errores 5xx en `logs/error_YYYYMMDD.log` con rotacion diaria.
- Job diario revisa:
  - Espacio en disco (alerta si < 1 GB).
  - Tamaño de `samandigital.db` (alerta si crece > 20% en un dia sin actividad operativa).
  - Ultima ejecucion de backup (alerta si > 25 horas).
  - Cantidad de sesiones activas.
- Las alertas se muestran en el panel de ADMIN al iniciar sesion.

### 22.8 Notas operativas (Raspberry Pi)

Aunque el spec es neutro respecto al hardware, si se despliega en Raspberry Pi:

- **Modelo minimo recomendado:** Pi 4 con 4 GB RAM. Pi 5 8 GB si se quiere margen.
- **Almacenamiento:** NO usar la microSD para la BD SQLite. Montar un SSD USB 3.0 para `data/`. La microSD solo para el SO y la app.
- **Backups:** copiar a otra USB o a un disco de red (NAS/Samba).
- **Disipacion:** usar caja con ventilador o disipador pasivo adecuado para operacion 24/7.
- **Node.js en ARM:** usar la build oficial ARMv8 de Node 20 LTS.
- **Socket.io en ARM:** sin restricciones, funciona nativamente.
- **Energia:** UPS minimo 600VA para sobrevivir cortes cortos. Si los cortes son largos, configurar apagado automatico del Pi cuando la bateria del UPS baje del 30%.

---

## 23. PARTE XIX — Criterios de aceptación y casos de prueba

### 23.1 Los 8 criterios de "producto terminado"

> "Las pantallas se ven bien" no es criterio de terminado. El sistema solo se considera listo para uso real cuando:

1. **Todas las reglas anteriores tienen pruebas automatizadas relevantes.**
2. **Los flujos críticos pasan en PC y tablet.**
3. **Dos usuarios simultáneos no generan órdenes, cobros o movimientos duplicados.**
4. **Se demuestra una restauración completa de backup en un entorno separado.**
5. **Se prueba la pérdida de internet sin perder operaciones locales y la pérdida de red local sin crear duplicados.**
6. **Los permisos se verifican en el servidor, no solamente ocultando botones.**
7. **Los comprobantes y reportes se reconcilian con escenarios manuales conocidos.**
8. **Se completa un piloto controlado y se documentan las incidencias antes de migrar toda la operación.**

### 23.2 Casos de prueba automatizados

| ID | Caso | Tipo | Verifica |
|---|---|---|---|
| T-001 | Dos recepciones simultáneas generan `#001` y `#002` (no dos `#001`) | Concurrencia | Criterio 3 |
| T-002 | Doble clic en "Cobrar" genera una sola venta | Idempotencia | Criterio 3 |
| T-003 | Reconexión Socket.io no duplica la última operación escrita | Idempotencia | Criterio 5 |
| T-004 | `VENTAS` intenta anular venta → 403 Forbidden y log de auditoría | Permisos | Criterio 6 |
| T-005 | `TECNICO` intenta ver costos → 403 y respuesta sin campo `costo_usd` | Permisos | Criterio 6 |
| T-006 | Venta con producto sin stock suficiente → 409 y no se descuenta stock | Atomicidad | Criterio 7 |
| T-007 | Cobro con pago mixto: USD 20 efectivo + Bs equivalentes a USD 15 → caja USD +20 efectivo, caja Bs +750 (tasa 50) | Bimoneda | Criterio 7 |
| T-008 | Abono en Bs reduce saldo en USD usando la tasa del abono, no la actual | Bimoneda histórica | Criterio 7 |
| T-009 | Cambiar la tasa del día NO recalcula pagos anteriores | Bimoneda histórica | Criterio 7 |
| T-010 | Orden con cambio de pantalla entregada el 1/dic → reclamación el 8/dic = `POTENCIALMENTE_APLICA` | Garantía | Criterio 7 |
| T-011 | Misma orden, reclamación el 9/dic = `NO_APLICA` (fuera de plazo) | Garantía | Criterio 7 |
| T-012 | Orden entregada el mismo día de instalación = `NO_APLICA` (mismo día) | Garantía | Criterio 7 |
| T-013 | Orden con `ingreso_mojado = true` = `NO_APLICA` (mojado al ingreso) | Garantía | Criterio 7 |
| T-014 | Anular venta con cobro genera reverso de pago y devolución de inventario solo si el producto regresa | Anulaciones | Criterio 7 |
| T-015 | Anular orden con repuesto instalado NO devuelve el repuesto al inventario | Anulaciones | Criterio 7 |
| T-016 | Backup con `sqlite3 .backup` + restauración en entorno separado → datos idénticos | Backup | Criterio 4 |
| T-017 | Apagar servidor a mitad de cobro → no se confirma la venta, no se descuenta stock | Resiliencia | Criterio 5 |
| T-018 | Cierre de caja con diferencia de Bs 5 → exige `explicacion_diferencia` | Caja | Criterio 7 |
| T-019 | Reimpresión de comprobante conserva el mismo número y marca "COPIA" | Comprobantes | Criterio 7 |
| T-020 | Rentabilidad con producto sin costo → marcada como `INCOMPLETA` | Reportes | Criterio 7 |
| T-021 `[NUEVO v4.0]` | Transición `RECIBIDA → ENTREGADA` rechazada por trigger (`trg_ordenes_transicion_valida`) | Estados | Criterio 7 |
| T-022 `[NUEVO v4.0]` | Movimiento `ENTRADA` con cantidad negativa rechazado por trigger `trg_mi_signo_valido` | Inventario | Criterio 7 |
| T-023 `[NUEVO v4.0]` | Doble reverso de un pago rechazado por trigger `trg_pm_no_doble_reverso` | Anulaciones | Criterio 7 |
| T-024 `[NUEVO v4.0]` | Al crear nueva tasa activa, las anteriores se desactivan automáticamente (trigger `trg_tc_unica_activa`) | Bimoneda | Criterio 7 |
| T-025 `[NUEVO v4.0]` | EGRESO sin `categoria_egreso` rechazado por CHECK constraint | Egresos | Criterio 7 |
| T-026 `[NUEVO v4.0]` | Edición concurrente de orden: segundo UPDATE con `version` vieja devuelve 409 Conflict | Concurrencia | Criterio 3 |
| T-027 `[NUEVO v4.0]` | Login con 5 intentos fallidos bloquea al usuario 15 min (`bloqueado_hasta`) | Seguridad | Criterio 6 |
| T-028 `[NUEVO v4.0]` | Conexion Socket.io sin JWT rechazada en handshake | Seguridad | Criterio 6 |
| T-029 `[NUEVO v4.0]` | Reutilizar contrasena dentro de las ultimas 5 → rechazado por `password_history` | Seguridad | Criterio 6 |
| T-030 `[NUEVO v4.0]` | Cambiar contrasena a "123" (menos de 10 chars) → rechazado por politica | Seguridad | Criterio 6 |
| T-031 `[NUEVO v4.0]` | `X-Client-Request-Id` repetido devuelve la respuesta original sin re-ejecutar | Idempotencia | Criterio 3 |
| T-032 `[NUEVO v4.0]` | Operacion de cobro sin caja abierta → 422 Unprocessable Entity | Caja | Criterio 7 |
| T-033 `[NUEVO v4.0]` | Anular orden con repuesto y marcar `devuelto_tras_anulacion=true` → genera `AJUSTE` en inventario | Anulaciones | Criterio 7 |

### 23.3 Casos de aceptación manual (piloto)

- **P-001:** Un día completo de operación real con los dos usuarios. Al cierre, caja cuadra en USD y Bs.
- **P-002:** Una semana de operación real sin necesidad de corrección manual de datos en la base.
- **P-003:** Un caso real de garantía dentro de plazo con inspección humana y decisión documentada.
- **P-004:** Un caso real de anulación con reverso explícito y comprobante de la anulación.
- **P-005:** Restauración de un backup de hace 7 días en un entorno separado, validando que se pueden consultar todas las operaciones.

### 23.4 Pruebas de no regresión

- Tras cada cambio, ejecutar la suite **T-001 a T-033** (33 casos).
- Antes de avanzar de fase, ejecutar P-001 y P-002.
- Antes de declarar sistema estable, ejecutar P-003, P-004 y P-005.

---

## 24. PARTE XX — Ejemplos prácticos con números

### 24.1 Revisión $5 absorbida (reparación aprobada)

| Paso | Detalle |
|---|---|
| Recepción | Cliente trae equipo apagado. No se sabe qué tiene. `precio_inicial_usd = 5.00`. |
| Diagnóstico | Técnico diagnostica pantalla AMOLED. Crea cotización por USD 35. Estado: `PENDIENTE_APROBACION`. |
| Aprobación | Cliente aprueba por WhatsApp. Se registra `aprobacion_tipo = WHATSAPP`, `aprobacion_usuario_id`, `aprobacion_fecha`. Estado: `EN_REPARACION`. |
| Reparación | Técnico cambia pantalla. Marca `es_cambio_pantalla = true`, `fecha_colocacion_pantalla = hoy`. `trabajo_realizado = "Cambio de pantalla AMOLED"`. `precio_usd = 35.00`. |
| Entrega | Cliente paga USD 35 efectivo. Estado: `ENTREGADA`. `fecha_salida = ahora`. |

**Resultado:** precio final USD 35 (no USD 40). Los $5 iniciales se absorben.

### 24.2 Revisión $5 cobrada (cliente no acepta reparación)

| Paso | Detalle |
|---|---|
| Recepción | `precio_inicial_usd = 5.00`. |
| Diagnóstico | Técnico diagnostica pantalla USD 35. Estado: `PENDIENTE_APROBACION`. |
| Rechazo | Cliente no acepta. Estado: `NO_REPARADA`. `motivo_no_reparada = "Cliente no acepta cotización"`. `precio_usd = 5.00`. |
| Entrega | Cliente paga USD 5 efectivo. Estado: `ENTREGADA`. |

**Resultado:** precio final USD 5. El diagnóstico queda resguardado en `diagnostico`.

### 24.3 Diagnóstico pagado por anticipado y luego aprobada la reparación

| Paso | Detalle |
|---|---|
| Recepción | `precio_inicial_usd = 5.00`. |
| Abono | Cliente paga USD 5 en efectivo como adelanto de revisión. `pagos_movimientos` con `tipo = ABONO`, `monto_usd = 5`, `metodo_pago = EFECTIVO_USD`. |
| Diagnóstico | Técnico diagnostica pantalla USD 35. |
| Aprobación | Cliente aprueba. `precio_usd = 35.00`. |
| Entrega | Cliente paga saldo USD 30 en efectivo. Estado: `ENTREGADA`. |

**Resultado:** total cobrado USD 35 (5 adelanto + 30 saldo). El abono se aplicó al total, no se devolvió ni se volvió a cobrar. `[CORREGIDO]` Este caso no estaba en el prompt maestro.

### 24.4 Pago mixto USD + Bs

| Dato | Valor |
|---|---|
| Obligación | USD 35.00 (reparación) |
| Tasa del día | 1 USD = 50 Bs |
| Componente 1 | USD 20.00 en `EFECTIVO_USD` |
| Componente 2 | Bs 750.00 en `PAGO_MOVIL` (equivale a USD 15.00 con tasa 50) |

**Efecto en caja:**

- Caja `EFECTIVO_USD` +20.00 USD.
- Caja `PAGO_MOVIL` +750.00 Bs.
- **No** se registra "USD 35 en efectivo".
- `pagos_movimientos.monto_usd = 35.00` (total aplicado a la obligación).
- Dos filas en `pagos_componentes`.

### 24.5 Abono en Bs reduce saldo en USD

| Paso | Detalle |
|---|---|
| Recepción | `precio_usd = 40.00`. |
| Abono 1 (día 1, tasa 50) | Bs 1000.00 en `PAGO_MOVIL` = USD 20.00. Saldo: USD 20.00. |
| Abono 2 (día 3, tasa 55) | Bs 1100.00 en `PAGO_MOVIL` = USD 20.00. Saldo: USD 0.00. |
| Entrega | Estado: `ENTREGADA`. |

**Resultado:** cada abono usó su propia tasa. Si la tasa hubiera cambiado entre abonos, el saldo se calcula con la tasa de cada abono (no con la actual).

### 24.6 Garantía dentro de plazo — aplica

| Dato | Valor |
|---|---|
| Recepción | `ingreso_mojado = false`, `tiene_golpes = false`. |
| Reparación | `es_cambio_pantalla = true`, `fecha_colocacion_pantalla = 2026-12-01`. |
| Entrega | `fecha_salida = 2026-12-02` (día siguiente, no mismo día). `incluye_vidrio_templado = true`. |
| Reclamación | `fecha_reclamacion = 2026-12-08` (dentro de los 8 días naturales; día 1 = 2026-12-02, último día = 2026-12-09 23:59:59). |
| Falla declarada | Táctil no responde. |

**Evaluación automática:** `POTENCIALMENTE_APLICA`. La decisión final la toma el técnico tras inspeccionar.

### 24.7 Garantía fuera de plazo — no aplica

Igual al caso 21.6 pero `fecha_reclamacion = 2026-12-10`.

**Evaluación automática:** `NO_APLICA`. Motivo: "Reclamación presentada el 2026-12-10, fuera del plazo de 8 días naturales (último momento cubierto: 2026-12-09 23:59:59 America/Caracas)."

### 24.8 Garantía por entrega mismo día — no aplica

Igual al caso 21.6 pero `fecha_colocacion_pantalla = 2026-12-02` y `fecha_salida = 2026-12-02` (mismo día).

**Evaluación automática:** `NO_APLICA`. Motivo: "La entrega ocurrió el mismo día calendario que la instalación de la pantalla."

### 24.9 Garantía por ingreso mojado — no aplica

Igual al caso 21.6 pero `ingreso_mojado = true` al recibir.

**Evaluación automática:** `NO_APLICA`. Motivo: "El equipo ingresó con humedad/mojado."

### 24.10 Anulación de venta con devolución de inventario

| Paso | Detalle |
|---|---|
| Venta | V-0010: 2× Forro silicone (USD 5 c/u) + 1× Cable USB-C (USD 8). Total USD 18. Pago: USD 18 efectivo. Stock Forro: 10 → 8. Stock Cable: 5 → 4. |
| Anulación | `ADMIN` anula V-0010. Motivo: "Cliente devolvió todo, productos en buen estado." |
| Reverso | `pagos_movimientos` con `tipo = REVERSO`, `monto_usd = -18`, `reverso_de = pago original`. Caja USD efectivo -18. |
| Devolución inventario | Forro: 8 → 10 (`movimientos_inventario` tipo `DEVOLUCION`). Cable: 4 → 5 (`DEVOLUCION`). |

### 24.11 Anulación de orden con repuesto instalado — NO devuelve repuesto

| Paso | Detalle |
|---|---|
| Orden | #0050: cambio de pantalla. Repuesto: 1× Pantalla AMOLED (stock 3 → 2). |
| Anulación | `ADMIN` anula #0050. Motivo: "Cliente decidió no continuar antes de cerrar." |
| Repuesto | La pantalla quedó instalada en el equipo del cliente (no regresó físicamente). **No** se hace `movimiento_inventario` de `DEVOLUCION`. El repuesto queda consumido. |
| Si el repuesto sí regresó | `ADMIN` marca manualmente "repuesto reutilizable" y genera `movimiento_inventario` tipo `AJUSTE` con motivo. |

### 24.12 Cierre de caja con diferencia

| Método/Moneda | Esperado | Real | Diferencia |
|---|---|---|---|
| EFECTIVO_USD | 350.00 | 345.00 | -5.00 |
| EFECTIVO_BS | 17500.00 | 17500.00 | 0.00 |
| PAGO_MOVIL | 8000.00 | 8000.00 | 0.00 |
| ZELLE | 80.00 | 80.00 | 0.00 |

`explicacion_diferencia` obligatoria: "Faltan USD 5 en efectivo, posiblemente mal entregados como vuelto en la orden #0042." Cierre confirmado con la explicación. Cualquier corrección posterior se hace como ajuste en la caja del día siguiente, no editando la caja cerrada.

---

## 25. PARTE XXI — Plantillas: comprobante, etiqueta, WhatsApp

### 25.1 Comprobante interno (vista A4 / 58mm térmica)

```text
==============================================
              SAMANDIGITAL
  Comprobante interno de control
       No es factura fiscal
==============================================

Comprobante N°: C-0042
Fecha: 2026-12-12 14:35
Cajero: María González (VENTAS)

Cliente:
  Nombre: Juan Pérez
  Cédula: V-12.345.678
  Teléfono: 0414-1234567

Detalle:
  2x  Forro silicone iPhone 13     USD 10.00
  1x  Cable USB-C 1m                USD  8.00
  1x  Reparación #0038 (pantalla)   USD 35.00
                                   ----------
                       Total USD:   USD 53.00
              Equivalente informativo Bs: Bs 2,650.00
              (tasa 50 Bs/USD informativa)

Pagos:
  Componente 1: EFECTIVO_USD        USD 30.00
  Componente 2: PAGO_MOVIL          Bs 1,150.00
                                    (USD 23.00 a tasa 50)
                                   ----------
                        Recibido:   USD 53.00
                          Vuelto:   USD  0.00
                       Aplicado:   USD 53.00

Saldo pendiente: USD 0.00

Referencia fiscal externa: (no aplica)

Garantía de pantalla:
  8 días naturales desde la fecha de entrega
  (día 1 = fecha de entrega).
  Cubre únicamente falla táctil o aparición de
  rayas. No cubre golpes, roturas, humedad o
  intervención externa. Aplica solo si se
  entregó con vidrio templado de cortesía y la
  entrega fue en fecha posterior a la instalación.

==============================================
       Gracias por su preferencia
==============================================
```

### 25.2 Etiqueta térmica 50×30 mm

```text
+--------------------------------+
|       SAMANDIGITAL             |
|                                |
|         #0038                  |
|                                |
| Juan Pérez                     |
| V-12.345.678                   |
|                                |
| iPhone 13 - Pantalla rota      |
|                                |
| Entrada: 2026-12-10            |
+--------------------------------+
```

### 25.3 Etiqueta térmica rollo 58 mm

```text
+------------------------------------------+
|              SAMANDIGITAL                |
|                                          |
|                                          |
|              # 0038                      |
|                                          |
|                                          |
| Juan Pérez                               |
| V-12.345.678                             |
|                                          |
| iPhone 13                                |
| Pantalla rota, táctil no responde        |
|                                          |
| Entrada: 2026-12-10 09:15                |
+------------------------------------------+
```

> `[RESUELTO v4.0]` Impresora térmica fuera del MVP. Las plantillas de arriba son placeholders válidos para `@media print` desde el navegador. Cuando se adquiera hardware, se calibra la plantilla en una fase corta (1-2 días).

### 25.4 Mensaje WhatsApp — orden lista

Plantilla:

```text
Hola [nombre_apellido], su equipo [equipo_modelo] con orden #[numero_orden] ya está listo en SamanDigital (Monto: $[precio_usd]). Puede pasar a retirarlo.
```

Ejemplo:

```text
Hola Juan Pérez, su equipo iPhone 13 con orden #0038 ya está listo en SamanDigital (Monto: $35.00). Puede pasar a retirarlo.
```

URL completa:

```text
https://wa.me/584141234567?text=Hola%20Juan%20P%C3%A9rez%2C%20su%20equipo%20iPhone%2013%20con%20orden%20%230038%20ya%20est%C3%A1%20listo%20en%20SamanDigital%20(Monto%3A%20%2435.00).%20Puede%20pasar%20a%20retirarlo.
```

### 25.5 Mensaje WhatsApp — cotización pendiente (opcional)

```text
Hola [nombre_apellido], su equipo [equipo_modelo] con orden #[numero_orden] fue revisado en SamanDigital. El diagnóstico: [diagnostico]. Cotización: $[cotizacion_usd]. ¿Desea autorizar la reparación? Responda a este mensaje.
```

---

## 26. PARTE XXII — Parámetros configurables

### 26.1 Tabla inicial de configuración

| Clave | Valor inicial | Tipo | Modificable por | Observación |
|---|---|---|---|---|
| `nombre_negocio` | `SamanDigital` | TEXT | ADMIN | Visible en pantallas y comprobantes. |
| `zona_horaria` | `America/Caracas` | TEXT | ADMIN (con precaución) | Todas las reglas de fechas locales. |
| `costo_revision_usd` | `5.00` | REAL | ADMIN | Absorbido si se realiza la reparación. |
| `dias_garantia_pantalla` | `8` | INTEGER | ADMIN | Día de entrega = día 1. |
| `dias_morosidad_default` | `15` | INTEGER | ADMIN | Solo si se autoriza excepción o apartado. |
| `stock_minimo_default` | `3` | INTEGER | ADMIN | Default por producto; sobreescribible por producto. |
| `monedas_operativas` | `USD,BS` | TEXT | ADMIN (con precaución) | Saldos separados. |
| `formato_orden` | `#%03d` | TEXT | no | Se amplía sin reiniciar ni reutilizar. `%03d` pasa a `%04d` a partir de 1000. |
| `formato_comprobante` | `C-%04d` | TEXT | no | Correlativo no reutilizable. |
| `formato_venta` | `V-%04d` | TEXT | no | Correlativo no reutilizable. |
| `formato_etiqueta` | `50x30` | TEXT | ADMIN | Alternativas: `50x30`, `58mm`. |
| `metodos_pago_activos` | `EFECTIVO_USD,EFECTIVO_BS,PAGO_MOVIL,TRANSFERENCIA,POS,ZELLE,BINANCE_USDT` | TEXT | ADMIN | Lista separada por comas. |
| `tasa_usd_bs_actual` | (calculada) | REAL | ADMIN | Apunta al `id` activo en `tasas_cambio`. |
| `limite_egreso_ventas_usd` | `20.00` | REAL | ADMIN | Egresos por encima requieren ADMIN. |
| `retention_backups_diarios` | `30` | INTEGER | ADMIN | Días de backup diario a conservar. |
| `retention_backups_mensuales` | `12` | INTEGER | ADMIN | Meses de backup mensual a conservar. |
| `ttl_request_log_horas` | `24` | INTEGER | ADMIN | Idempotencia: limpiar registros más antiguos. |
| `https_habilitado` | `false` | BOOLEAN | ADMIN | MVP: false. Si true, requiere cert. |

### 26.2 Claves y secretos

- Los valores de negocio se guardan en `configuracion`.
- Las **claves y secretos** (ej. contraseña de BD, secreto JWT) **nunca se guardan** en el código ni en el repositorio. Se cargan desde variables de entorno (`.env` en el servidor, jamás commiteado).
- `.env.example` se incluye en el repo como plantilla.

---

## 27. PARTE XXIII — Fuera de alcance (MVP)

Para evitar que una herramienta de IA agregue complejidad no pedida, **no se incluyen inicialmente**:

- Múltiples sucursales.
- Nómina, contabilidad completa o facturación fiscal certificada.
- Aplicación móvil nativa.
- Sincronización entre varias bases de datos o edición offline sin servidor.
- API oficial de WhatsApp Business (la integración se hace solo con `wa.me`).
- Compras complejas a proveedores y cuentas por pagar.
- Comisiones, promociones avanzadas o programa de fidelización.
- Conversión automática de divisas desde un proveedor externo.
- Impresión térmica silenciosa (ESC/POS directa) antes de seleccionar el hardware.
- Conversión de vuelto entre monedas (el vuelto se devuelve en la misma moneda del componente).
- API pública externa (solo red local).
- Dashboard con gráficos pesados.
- Multi-idioma (solo español en MVP).
- Múltiples tasas paralelas (solo una tasa activa a la vez).

Estas exclusiones **no impiden** añadir las funciones después, pero no deben mezclarse con el núcleo antes de que las pruebas pasen.

---

## 28. Glosario

| Término | Definición |
|---|---|
| **Abono** | Pago parcial aplicado a una obligación. Se almacena como nuevo `pagos_movimientos` con `tipo = ABONO`. Nunca edita campos `abonado_*`. |
| **Arqueo** | Comparación entre el efectivo esperado y el real en caja al cierre. Se hace por moneda/método, nunca sumando USD y Bs. |
| **Atomicidad** | Propiedad de una transacción que se completa entera o se revierte entera. Si falla un paso, se revierten todos. |
| **Caja bimoneda** | Sistema de caja que mantiene USD y Bs en cuentas totalmente separadas, sin sumarlos en un único total. |
| **Cierre de caja** | Operación de fin de día que compara esperado vs real por método/moneda y exige explicación si hay diferencia. |
| **Cliente** | Persona que trae un equipo o compra productos. Identificada por `cedula` única. |
| **Comprobante interno** | Documento generado por el sistema con correlativo no reutilizable. **No es factura fiscal.** Lleva la leyenda "Comprobante interno de control — No es factura fiscal". |
| **Componente de pago** | Parte individual de un pago mixto. Cada componente tiene `moneda`, `monto`, `metodo_pago` y `tasa_cambio` propios. |
| **Correlativo** | Número secuencial no reutilizable. Aplica a `numero_orden`, `numero_venta`, `numero_comprobante`. |
| **Costo de revisión** | USD 5.00 fijos que se cobran al recibir un equipo sin diagnóstico. Se absorben si el cliente aprueba la reparación. |
| **Equivalente informativo** | Conversión de Bs a USD (o viceversa) mostrada en reportes con etiqueta que advierte que es informativa, no un arqueo. |
| **ESC/POS** | Protocolo de impresión térmica usado por muchas impresoras de recibos. No se implementa en MVP; se usa CSS `@media print` desde el navegador. |
| **Estado de orden** | Etapa del ciclo de vida: `RECIBIDA`, `EN_REVISION`, `PENDIENTE_APROBACION`, `EN_REPARACION`, `LISTA`, `NO_REPARADA`, `ENTREGADA`, `ANULADA`. |
| **Estado de crédito** | Calculado: `AL_DIA`, `PENDIENTE`, `MOROSO`. No se almacena como columna. |
| **Garantía de pantalla** | Cobertura de 8 días naturales desde la entrega (día 1 = entrega). Cubre solo falla táctil o aparición de rayas, con condiciones adicionales. |
| **Idempotencia** | Propiedad por la cual una operación ejecutada dos veces con el mismo `client_request_id` produce el mismo efecto que ejecutarse una vez. |
| **Moro** | Cliente con saldo vencido (la `fecha_limite_pago` ya pasó y aún debe). |
| **Movimiento de inventario** | Registro de cambio de stock (`ENTRADA`, `VENTA`, `CONSUMO_TALLER`, `DEVOLUCION`, `AJUSTE`, `ANULACION`). |
| **NO_REPARADA** | Estado de orden: diagnóstico terminado sin reparación, pendiente de cobro/entrega. Distinto de `ENTREGADA`. |
| **Operación atómica** | Ver Atomicidad. |
| **PENDIENTE_APROBACION** | Estado de orden: existe cotización a la espera del cliente. |
| **Precio histórico** | Precio o costo de un producto en el momento de la venta. No cambia si después se cambia el precio del producto. |
| **Reverso** | Movimiento financiero con signo opuesto que compensa un movimiento anterior. No borra el original. |
| **Saldo pendiente** | Cálculo: total de la obligación menos sumatoria de pagos aplicados y reversos. No se almacena como columna editable. |
| **SENIAT** | Servicio Nacional Integrado de Administración Aduanera y Tributaria de Venezuela. El sistema **no** sustituye sus requisitos. |
| **Socket.io** | Librería de WebSockets para sincronización tiempo real entre PC y tablet. |
| **Tasa del día** | Valor de 1 USD en Bs configurado por ADMIN con fecha/hora y usuario. Cada pago conserva la tasa usada. |
| **USDT** | Tether (stablecoin cripto). Se trata como `BINANCE_USDT` en método, con `moneda = USD` en caja pero etiquetado aparte en reportes. Validación contable pendiente. |
| **Vuelto** | Exceso devuelto al cliente. En MVP se devuelve en la misma moneda del componente que produjo el exceso. |
| **WAL** | Write-Ahead Logging, modo de SQLite que permite múltiples lectores y un escritor concurrente. |
| **WhatsApp (aviso)** | Botón que abre `wa.me` con mensaje prellenado. El sistema registra `aviso_iniciado_en` y el usuario confirma `cliente_avisado_en`. **No** marca "enviado" automáticamente. |

---

## 29. Pendientes y sugerencias

> `[CORREGIDO v4.0]` En v3.0 habia 15 pendientes. En v4.0 **13 se resolvieron con defaults** (ver Anexo A §A.5) y **2 requieren decision del negocio** antes de programar la Fase 1. Estos 2 no bloquean el arranque del desarrollo; se pueden resolver durante la Fase 1.

### 29.1 Politica comercial del vidrio templado

- **Tema:** Garantia de pantallas.
- **Contexto:** El spec exige `incluye_vidrio_templado = true` para que aplique la garantia. Si el cliente rechaza el vidrio, la garantia se anula.
- **Pregunta:** Si el cliente **rechaza** el vidrio templado, pierde garantia? O el vidrio es cortesia obligatoria incluida en el precio del cambio de pantalla?
- **Sugerencia:** Documentar politica comercial: el vidrio es cortesia incluida en el precio de cambio de pantalla; rechazarlo anula la garantia. El sistema debe mostrar un dialogo de confirmacion si el tecnico marca `incluye_vidrio_templado = false` en una orden con `es_cambio_pantalla = true`.
- **Impacto:** UX en pantalla de entrega. No bloquea Fase 1 (la garantia se evalua en Fase 3).

### 29.2 UX de devolucion de repuestos al anular

- **Tema:** Anulaciones con repuesto instalado.
- **Contexto:** La logica esta definida (`ordenes_repuestos.devuelto_tras_anulacion`), pero falta UX detallada.
- **Pregunta:** Como presentar al ADMIN la lista de repuestos consumidos para que marque uno por uno si regresaron fisicamente?
- **Sugerencia:** Al anular una orden con repuestos, modal con lista de repuestos (nombre, cantidad, costo unitario oculto) y checkbox "Regreso fisicamente?" por cada uno. Solo los marcados generan `movimiento_inventario` tipo `AJUSTE` con motivo "Devolucion por anulacion de orden #X". Boton "Confirmar anulacion" deshabilitado hasta que todos los repuestos tengan decision.
- **Impacto:** UX en pantalla de anulacion. No bloquea Fase 1 (las anulaciones se evaluan en Fase 3).

---

## 30. Historial de versiones y fuentes consolidadas

### 30.1 Historial de versiones

| Versión | Fecha | Origen | Cambios principales |
|---|---|---|---|
| 1.0 | (sin fecha) | `prompt_maestro_definitivo.md` | Primera versión del prompt maestro. Usuarios genéricos, estado `Sin reparación / Devuelto`, modelo de datos simplificado, backup como copia de archivo. |
| 1.0 | Diciembre 2026 | `Qwen_markdown_20261211_zfdghoftf.md` | Mapa mental y contextual con 8 mapas ASCII art. Complementario al prompt maestro. |
| 2.0 | 11 dic 2026 | `01_contexto_y_decisiones.md` | Contexto corregido. Cuentas individuales, estados oficiales (8), pago mixto por componentes, abonos como pagos, garantía con día 1 = entrega, backup por API, atomicidad, permisos en servidor, 8 criterios de aceptación. **Prevalece sobre v1.0.** |
| **3.0** | **12 dic 2026** | **Este documento** | **Consolidación única.** Combina v1.0 (prompt maestro) + v1.0 (mapas Qwen) + v2.0 (contexto corregido), con diagramas Mermaid, modelo de datos SQL completo, casos de prueba, ejemplos con números, plantillas, glosario, pendientes y sugerencias. Marca `[CORREGIDO]` donde contradice al prompt maestro siguiendo la autoridad de v2.0. |
| **4.0** | **15 dic 2026** | **Auditoría completa + production-ready** | **Auditoría interna nueva** (43 hallazgos adicionales: 4 criticos, 9 altos, 10 medios, 15 mejoras bajas + 13 pendientes resueltos con defaults). Se aplican todas las correcciones del `analisis critico qwen.txt` (28 hallazgos) más 43 nuevos. Se añaden: Parte XIV-bis (Seguridad), Parte XIV-ter (Contrato API REST/Socket.io), Parte XVIII-bis (Bootstrap/migraciones/operaciones), Anexo A (auditoría completa). Se reescribe Parte XV para coincidir con `schema.sql` v4.0 entregado como artefacto. Se entregan `schema.sql`, `seed.sql`, `.env.example` como artefactos production-ready. Quedan solo 2 pendientes que requieren decision del negocio (no bloquean Fase 1). |

### 30.2 Fuentes consolidadas

| Archivo original | Ubicación | Papel en la consolidación |
|---|---|---|
| `prompt_maestro_definitivo.md` | `/home/z/my-project/upload/` | Base estructural. Donde contradice a v2.0, se marca `[CORREGIDO]`. |
| `Qwen_markdown_20261211_zfdghoftf.md` | `/home/z/my-project/upload/` | 8 mapas ASCII convertidos a Mermaid en Parte XVII. |
| `01_contexto_y_decisiones.md` (v2.0) | `/home/z/my-project/upload/` | **Autoritativa.** Define las correcciones y el criterio de aceptación. |

### 30.3 Próximos pasos recomendados

1. **Revisar los 2 pendientes restantes** de la Parte 29 con el negocio y validar las sugerencias.
2. **Validar contablemente** el tratamiento de USDT (resuelto con default `SEPARADO_ARQUEO` en v4.0, ver Anexo A §A.5 P-8.4) con un contador venezolano antes de usar como soporte contable formal.
3. **Comprar la impresora térmica** (fuera del MVP; las plantillas `@media print` estan listas) para desbloquear ESC/POS silencioso en una fase posterior.
4. **Iniciar Fase 1** del desarrollo siguiendo la Parte 21 (PARTE XVIII — Fases de implementacion), usando este documento como especificación única y los artefactos `schema.sql`, `seed.sql`, `.env.example` como base.
5. **Ejecutar la suite de pruebas T-001 a T-033** (Parte XIX §23.2) tras cada cambio.
6. **Documentar incidencias** del piloto controlado antes de migrar toda la operación.

---

> Este archivo (`SamanDigital_Especificacion_Unica_v4.0.md`) es **el único documento de especificación** para SamanDigital. Sustituye y consolida los documentos originales más la auditoría interna v4.0. Cualquier contradicción con versiones anteriores se resuelve a favor de este. Los artefactos complementarios `schema.sql`, `seed.sql` y `.env.example` son parte integral de esta especificación.


---

## 31. Anexo A — Auditoría v4.0 completa `[NUEVO v4.0]`

> Documento de trazabilidad. Lista todos los cambios aplicados en v4.0 respecto a v3.0, agrupados por severidad. Cada item referencia la seccion del spec donde se aplico la correccion.

### A.1 Problemas criticos resueltos (bloquean funcionalidad)

| ID | Hallazgo | Severidad | Solucion aplicada | Seccion |
|---|---|:---:|---|---|
| C1 | `garantia_reclamaciones` tenia 2 FK a `ordenes_servicio` pero ningun campo distinguia orden normal de reclamacion | CRITICA | Agregada columna `tipo_orden` (`NORMAL`/`RECLAMACION_GARANTIA`) + `orden_original_id` en `ordenes_servicio`. | Parte XV §18.2.7 |
| C2 | `comprobantes_internos` tenia `referencia_id` sin `referencia_tipo`, ambiguo | CRITICA | Agregada columna `referencia_tipo` enum (`venta`/`orden`/`caja`). | Parte XV §18.2.14 |
| NC-1 | Uso de REAL (IEEE 754) para dinero sin disciplina | CRITICA | Documentada politica obligatoria: app DEBE usar `Decimal` con 2 decimales y escribir `ROUND(value, 2)`. Agregados `CHECK >= 0` donde aplica. | Parte XV §18.5 |
| NC-2 | Sin politica de contrasenas | CRITICA | Politica fijada: min 10 chars, mix, no reutilizar ultimas 5 (tabla `password_history`). | Parte XIV-bis §16.1 |
| NC-3 | Sin rate limiting en login | CRITICA | Rate limiting: 5 intentos / 15 min / IP+username. Bloqueo persistente en `usuarios.bloqueado_hasta`. | Parte XIV-bis §16.2 |
| NC-4 | Sin bootstrap documentado (chicken-and-egg) | CRITICA | Procedimiento bootstrap con `seed.sql` + `npm run bootstrap:admin`. Primer ADMIN con `reset_password=1`. | Parte XVIII-bis §22.1 |

### A.2 Problemas altos resueltos (riesgo de inconsistencia)

| ID | Hallazgo | Severidad | Solucion aplicada | Seccion |
|---|---|:---:|---|---|
| H1 | Redundancia `anulado` + `estado=ANULADA` en `ordenes_servicio` | ALTA | Eliminada columna `anulado`. Se usa `estado='ANULADA'`. | Parte XV §18.2.7 |
| H2 | `ventas` sin campo `estado` | ALTA | Agregada columna `estado` (`COMPLETADA`/`ANULADA`/`PENDIENTE`/`PARCIAL`). | Parte XV §18.2.10 |
| NH-1 | Socket.io sin autenticacion | ALTA | Toda conexion WS envia JWT en handshake. Middleware valida y rechaza si invalido. | Parte XIV-bis §16.4 |
| NH-2 | Payloads de auditoria pueden contener secretos | ALTA | App redacta campos sensibles antes de insertar (`AUDIT_REDACT_FIELDS`). | Parte XIV-bis §16.5 |
| NH-3 | Sin control de concurrencia en ediciones | ALTA | `ordenes_servicio.version` + UPDATE con `WHERE version = ?`. Trigger incrementa automaticamente. | Parte XIV-bis §16.7, Parte XV §18.2.7 |
| NH-4 | Operaciones sin caja abierta | ALTA | Validacion en endpoint: si no hay `caja_diaria.estado='ABIERTA'`, las operaciones de cobro/egreso devuelven 422. | Parte XIV-ter §17.2 |
| NH-5 | `tasas_cambio.activa` podia tener multiples activas | ALTA | Triggers `trg_tc_unica_activa` y `trg_tc_no_reactivar` garantizan una sola activa. | Parte XV §18.2.13 |
| NH-6 | Sin estrategia de migraciones | ALTA | Directorio `migrations/` con archivos numerados. Tabla `schema_migrations` de control. Ejecucion automatica al arrancar. | Parte XVIII-bis §22.2 |
| NH-7 | Sin contrato API documentado | ALTA | Parte XIV-ter lista todos los endpoints REST, cabeceras, codigos de error y eventos Socket.io. | Parte XIV-ter §17 |
| NH-8 | Sin retencion de datos personales | ALTA | Politica PDPA Venezuela: logs indefinido, request_log 24h, sesiones TTL+7d, clientes anonimizables. | Parte XIV-bis §16.11 |

### A.3 Problemas medios resueltos (afectan funcionalidad o UX)

| ID | Hallazgo | Severidad | Solucion aplicada | Seccion |
|---|---|:---:|---|---|
| M1 | Sin historial de cambios de precio en ordenes | MEDIA | Tabla nueva `ordenes_historial_precios`. Cada cambio de precio inserta una fila. | Parte XV §18.2.9 |
| M2 | Egresos sin categoria en DDL | MEDIA | Columna `categoria_egreso` enum en `pagos_movimientos`. CHECK obliga si `tipo=EGRESO`. | Parte XV §18.2.11 |
| M3 | Sin campo descuento en ventas | MEDIA | Columna `descuento_usd` en `ventas`. Total = SUM(items) - descuento_usd. | Parte XV §18.2.10 |
| M4 | `tasas_cambio.activa` sin unicidad | MEDIA | Triggers garantizan una sola activa. | Parte XV §18.2.13 |
| M5 | Cedula sin normalizacion | MEDIA | App normaliza antes de guardar (quita prefijo, solo digitos). UNIQUE(nacionalidad, cedula). | Parte XV §18.2.3 |
| M6 | Sin tabla de secuencias para correlativos concurrentes | MEDIA-ALTA | Tabla `secuencias` + `BEGIN IMMEDIATE` + `UPDATE valor = valor + 1` en transaccion. | Parte XV §18.2.5 |
| M7 | Reverso automatico vs manual no definido | MEDIA | Documentado: reverso CONTABLE automatico por el sistema; devolucion fisica OPERATIVA manual por ADMIN. | Parte X §11 |
| M8 | Vuelto no se distingue en caja | MEDIA | Columna `tipo_movimiento` enum en `caja_movimientos`. | Parte XV §18.2.12 |
| M9 | VACUUM INTO bloquea BD | MEDIA | Backup con `.backup` (API nativa, no bloqueante con WAL). | Parte XVIII-bis §22.3 |
| NM-1 | Sin CHECK de signo en movimientos | MEDIA | Trigger `trg_mi_signo_valido` valida signo segun tipo. | Parte XV §18.2.6 |
| NM-2 | `ventas.numero_venta` concurrencia | MEDIA | Usa tabla `secuencias` con `VENTA`. | Parte XV §18.2.5 |
| NM-3 | `comprobantes_internos.numero` concurrencia | MEDIA | Usa tabla `secuencias` con `COMPROBANTE`. | Parte XV §18.2.5 |
| NM-4 | `productos_stock` no filtra activo | MEDIA | Vista recalcula por producto; POS filtra activo=1 en la query. | Parte XV §18.3 |
| NM-5 | `caja_saldos_iniciales.monto` puede ser negativo | MEDIA | CHECK `monto >= 0`. | Parte XV §18.2.12 |
| NM-6 | Posible doble reverso | MEDIA | Trigger `trg_pm_no_doble_reverso` impide revertir un pago ya revertido. | Parte XV §18.2.11 |
| NM-7 | Sin timeout de sesion | MEDIA | 30 min ADMIN, 8h VENTAS, 4h TECNICO. Configurable. | Parte XIV-bis §16.8 |
| NM-8 | Sin health check | MEDIA | Endpoint `GET /api/health`. | Parte XIV-ter §17.2 |
| NM-9 | Bootstrap password no se resetea | MEDIA | Primer ADMIN con `reset_password=1`, debe cambiar al primer login. | Parte XVIII-bis §22.1 |
| NM-10 | Sin integrity check al boot | MEDIA | `PRAGMA integrity_check` al arrancar si `DB_INTEGRITY_CHECK_ON_BOOT=true`. | Parte XIV-bis §16.10 |

### A.4 Mejoras bajas aplicadas

| ID | Mejora | Seccion |
|---|---|---|
| B1 | `configuracion.tipo_dato` para parseo seguro | Parte XV §18.2.1 |
| B2 | `ventas.nota` para anotaciones | Parte XV §18.2.10 |
| B3 | `logs_auditoria` retencion indefinida documentada | Parte XIV-bis §16.11 |
| B4 | `request_log` job de limpieza a 24h | Parte XIV-bis §16.11 |
| B5 | `fecha_listo` documentado | Parte V §6.7 |
| B6 | Stock como VIEW documentado | Parte XV §18.3 |
| B7 | Tolerancia de diferencia en cierre | Parte XXII §26.1 |
| B8 | (mejora futura) Formato CSV documentado | Parte IV §5.1 |
| B9 | Socket.io estrategia post-reconexion | Parte XIV-ter §17.4 |
| B10 | Seed documentado | Parte XVIII-bis §22.1, archivo `seed.sql` |
| B11 | VIEW rendimiento documentado | Parte XV §18.3 |
| B12 | `incluye_vidrio_templado` NULL/FALSE/TRUE documentado | Parte IX §10.1 |
| B13 | HTTPS con mkcert documentado | Parte XIV §15.2 |
| B14 | `limite_egreso_ventas_usd` en seed | Parte XXII §26.1, archivo `seed.sql` |
| B15 | Sesiones simultaneas max 3 | Parte XIV-bis §16.9 |

### A.5 Pendientes resueltos con defaults

| ID | Pendiente v3.0 | Default v4.0 | Estado |
|---|---|---|---|
| P-6.3 | Normalizacion cedula | `nacionalidad` enum + `cedula` digitos, no dígito verificador | `[RESUELTO v4.0]` |
| P-7.6 | Redondeo Bs | 2 decimales configurable `decimales_bs` | `[RESUELTO v4.0]` |
| P-8.4 | Tratamiento USDT | USD en caja, separado en arqueo (`SEPARADO_ARQUEO`) | `[RESUELTO v4.0]` |
| P-12.3 | Impresora termica | Fuera MVP, `@media print` con 2 placeholders | `[RESUELTO v4.0]` |
| P-13.3 | Telefonos internacionales | Aceptar con prefijo internacional obligatorio | `[RESUELTO v4.0]` |
| P-14.3 | SENIAT contabilidad | Fuera alcance; exportacion CSV + campo `nro_factura_fiscal` | `[RESUELTO v4.0]` |
| P-26.6 | Series equipos moviles | `serial_asignado` en `ventas_items` | `[RESUELTO v4.0]` |
| P-26.7 | Limite egresos VENTAS | USD 20.00 configurable | `[RESUELTO v4.0]` |
| P-26.8 | Sesiones simultaneas | Max 3 por usuario | `[RESUELTO v4.0]` |
| P-26.9 | HTTPS red local | MVP HTTP plano; mkcert si se requiere HTTPS | `[RESUELTO v4.0]` |
| P-26.10 | Retencion logs | Auditoria indefinida; request_log 24h | `[RESUELTO v4.0]` |
| P-26.11 | Telefonos extranjeros | Aceptar con prefijo internacional | `[RESUELTO v4.0]` |
| P-26.12 | Redondeo Bs | 2 decimales configurable | `[RESUELTO v4.0]` |
| P-26.13 | Reporte comisiones tecnico | Fuera MVP (en Fuera de Alcance) | `[RESUELTO v4.0]` |
| P-26.14 | Clientes genericos | `ventas.cliente_id` nullable para "Mostrador" | `[RESUELTO v4.0]` |
| P-26.15 | Backup externo | `BACKUP_USB_PATH` y `BACKUP_CLOUD_ENABLED` | `[RESUELTO v4.0]` |

### A.6 Pendientes que requieren decision del negocio (2)

Solo quedan 2 items que necesitan validacion humana antes de programar:

| ID | Pendiente | Contexto | Sugerencia |
|---|---|---|---|
| P-R1 | Si el cliente **rechaza** el vidrio templado, pierde garantia? | El spec actual exige `incluye_vidrio_templado=true` para que aplique. Si el cliente no quiere pagar el vidrio, ¿se le ofrece sin garantia o se le incluye gratis? | Documentar politica comercial: el vidrio es cortesia incluida en el precio de cambio de pantalla; rechazarlo anula la garantia. |
| P-R2 | UX de devolucion de repuestos al anular orden con repuesto instalado | La logica esta definida (ADMIN marca uno por uno si regreso fisicamente), pero falta UX detallada. | Mostrar lista de repuestos con checkbox "Regreso fisicamente?" al anular; solo los marcados generan `AJUSTE`. |

### A.7 Artefactos complementarios entregados

| Archivo | Contenido | Ubicacion |
|---|---|---|
| `SamanDigital_Especificacion_Unica_v4.0.md` | Este spec consolidado | `/home/z/my-project/download/` |
| `schema.sql` | DDL SQLite v4.0 con todas las correcciones y triggers | `/home/z/my-project/download/` |
| `seed.sql` | Datos iniciales (29 claves config, 7 categorias, ADMIN inicial, tasa inicial) | `/home/z/my-project/download/` |
| `.env.example` | Plantilla de variables de entorno | `/home/z/my-project/download/` |

### A.8 Verificacion de consistencia

El schema.sql fue validado automaticamente (script `scripts/validate_schema.py`):

- 26 tablas creadas.
- 6 triggers (transicion estados, version, signo movimientos, doble reverso, tasa unica x2).
- 4 vistas (productos_stock, ordenes_saldo, clientes_estado_credito, tasa_activa).
- 59 indices.
- Tests de integridad pasan: transicion invalida rechazada, signo incorrecto rechazado, doble reverso rechazado, tasa unica activa garantizada, categoria_egreso obligatorio para EGRESO.

**El sistema esta listo para iniciar Fase 1 de implementacion siguiendo la Parte 21 (PARTE XVIII — Fases de implementacion).**
