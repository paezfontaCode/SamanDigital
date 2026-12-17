# SamanDigital — Decisiones Pendientes del Negocio

> **Solo 2 decisiones requieren validación del negocio antes de programar las fases donde aplican.** Ninguna bloquea el inicio de la Fase 1. La primera aplica en Fase 3 (garantías) y la segunda también en Fase 3 (anulaciones). Mientras tanto, el desarrollo avanza con los defaults aquí documentados.

**Versión:** 4.0 · **Fecha:** 15 dic 2026 · **Decisor:** Dueño del negocio (SamanDigital)

---

## Cómo usar este documento

1. Lee cada decisión con calma.
2. Para cada una, elige una de las opciones (o propone una alternativa).
3. Una vez decidida, marca la opción elegida con `[X]` y firma al final.
4. Comunica la decisión al equipo de desarrollo.
5. El desarrollo ajusta el spec y los artefactos según la decisión.

---

## Decisión P-R1: Política comercial del vidrio templado

### Contexto

La garantía de pantalla (Parte IX del spec) cubre falla táctil o aparición de rayas durante **8 días naturales** desde la entrega, **solo si**:

- La reparación fue cambio de pantalla (`es_cambio_pantalla = true`).
- La entrega fue en **fecha posterior** a la instalación (no mismo día).
- Se entregó con **vidrio templado de cortesía** (`incluye_vidrio_templado = true`).
- El equipo **no ingresó mojado**.
- La reclamación está dentro del plazo.
- La inspección no detecta golpe, rotura, humedad o intervención externa.

### Pregunta

¿Qué pasa si el cliente **rechaza** el vidrio templado de cortesía?

### Opciones

#### Opción A: El vidrio es cortesía obligatoria, incluida en el precio del cambio de pantalla `[RECOMENDADA]`

- El técnico siempre coloca el vidrio templado al hacer un cambio de pantalla.
- El costo del vidrio está incluido en el precio de la reparación (no se cobra aparte).
- El cliente no puede "rechazarlo" — viene con la reparación.
- Si el cliente insiste en no quererlo, el técnico igual lo coloca y deja `incluye_vidrio_templado = true`.
- **Ventaja:** garantía siempre activa para cambios de pantalla, política simple, sin excepciones.
- **Desventaja:** pequeño sobrecosto que el cliente paga sin opción a evitar.

#### Opción B: El vidrio es opcional; si el cliente lo rechaza, pierde la garantía

- El técnico ofrece el vidrio templado como cortesía.
- Si el cliente acepta: `incluye_vidrio_templado = true`, garantía activa.
- Si el cliente rechaza: `incluye_vidrio_templado = false`, garantía **no aplica** (evaluación automática devuelve `NO_APLICA`).
- El sistema debe mostrar un **diálogo de confirmación** cuando el técnico marca `incluye_vidrio_templado = false` en una orden con `es_cambio_pantalla = true`:
  > "El cliente rechazó el vidrio templado de cortesía. **La garantía de pantalla NO aplicará** para esta reparación. ¿Confirmar?"
- **Ventaja:** respeta la preferencia del cliente.
- **Desventaja:** riesgo de disputas posteriores ("pero yo no sabía que perdía la garantía").

#### Opción C: El vidrio es un producto adicional con precio separado

- El vidrio templado se cobra aparte (ej. USD 5 adicionales).
- Si el cliente lo paga: `incluye_vidrio_templado = true`, garantía activa.
- Si el cliente no lo paga: `incluye_vidrio_templado = false`, garantía no aplica.
- **Ventaja:** transparencia total en el costo.
- **Desventaja:** la mayoría de los clientes no pagará extra y pierde la garantía, generando insatisfacción.

### Impacto en el desarrollo

- **Fase 1:** no aplica (la garantía se evalúa en Fase 3).
- **Fase 3:** la UX de la pantalla de entrega debe reflejar la decisión:
  - Opción A: `incluye_vidrio_templado` siempre `true` en cambios de pantalla; no se muestra como editable.
  - Opción B: checkbox editable + diálogo de confirmación si se desmarca.
  - Opción C: el vidrio se agrega como `ventas_items` adicional.
- **Modelo de datos:** ya preparado para cualquiera de las 3 opciones (campo `incluye_vidrio_templado` BOOLEAN nullable + `es_cambio_pantalla` BOOLEAN).

### Recomendación del spec

**Opción A** (cortesía obligatoria incluida en el precio). Es la más simple operativamente, evita disputas y garantiza que toda reparación de pantalla tenga garantía activa. El sobrecosto del vidrio se absorbe en el precio del cambio de pantalla, que ya debería reflejarlo.

### Mi decisión (marcar una)

- [ ] **Opción A** — Cortesía obligatoria, incluida en el precio.
- [ ] **Opción B** — Opcional, rechazar anula garantía con confirmación.
- [ ] **Opción C** — Producto adicional con precio separado.
- [ ] **Otra:** ________________________________________________

**Razón de mi decisión (opcional):**

__________________________________________________________________

__________________________________________________________________

---

## Decisión P-R2: UX de devolución de repuestos al anular orden con repuesto instalado

### Contexto

Cuando se anula una orden que ya tiene repuestos consumidos (`ordenes_repuestos`), la regla del spec (Parte X §11.2) dice:

> El repuesto **no vuelve automáticamente al inventario**. Solo el `ADMIN` decide si el repuesto puede reutilizarse.

El campo `ordenes_repuestos.devuelto_tras_anulacion` (BOOLEAN, default 0) registra la decisión por cada repuesto. Solo los marcados `true` generan `movimiento_inventario` tipo `AJUSTE` con motivo "Devolución por anulación de orden #X".

### Pregunta

¿Cómo presentar al `ADMIN` la lista de repuestos consumidos para que decida uno por uno si regresaron físicamente?

### Opciones

#### Opción A: Modal con lista y checkboxes individuales `[RECOMENDADA]`

Al anular una orden con repuestos, aparece un modal:

```
┌─────────────────────────────────────────────────────────────┐
│  Anular orden #0050                                         │
│                                                             │
│  Motivo de anulación:                                       │
│  [_______________________________________________]          │
│                                                             │
│  Repuestos consumidos (marca los que regresaron físicamente)│
│                                                             │
│  [ ] Pantalla AMOLED iPhone 13    — 1 unidad                │
│  [ ] Pin de carga USB-C Samsung  — 1 unidad                 │
│  [ ] Adhesivo doble cara          — 2 unidades               │
│                                                             │
│  ⚠ Solo los marcados volverán al inventario.                │
│                                                             │
│  [ Cancelar ]              [ Confirmar anulación ]          │
└─────────────────────────────────────────────────────────────┘
```

- El botón "Confirmar anulación" **deshabilitado** hasta que todos los repuestos tengan una decisión (marcado o explícitamente ignorado).
- Para cada repuesto marcado: se inserta `movimientos_inventario` tipo `AJUSTE` con cantidad positiva y motivo "Devolución por anulación de orden #X".
- Para cada repuesto no marcado: `devuelto_tras_anulacion = false` (default), no se hace movimiento.
- **Ventaja:** decisión explícita por repuesto, auditabilidad total.
- **Desventaja:** requiere interacción manual del ADMIN para cada anulación con repuestos.

#### Opción B: Botón "Devolver todos" + excepciones manuales

Modal con un botón "Devolver todos al inventario" que marca todos los checkboxes. El ADMIN puede desmarcar individualmente los que no regresaron.

- **Ventaja:** más rápido si la mayoría de los repuestos sí regresan.
- **Desventaja:** riesgo de marcar "devolver todos" por defecto y cometer errores.

#### Opción C: Decisión global por orden (no por repuesto)

El ADMIN decide una sola vez: "¿Regresaron todos los repuestos?" Sí/No.

- Sí: todos los repuestos se marcan `devuelto_tras_anulacion = true`.
- No: ninguno se marca.
- **Ventaja:** muy rápido.
- **Desventaja:** pierde granularidad; si regresaron 2 de 3, hay que hacer ajuste manual posterior.

#### Opción D: No devolver nunca automáticamente; el ADMIN hace ajuste manual después

Al anular, ningún repuesto se devuelve. El ADMIN debe ir al inventario y hacer un movimiento manual de `AJUSTE` por cada repuesto que regresó.

- **Ventaja:** máxima simplicidad en la UX de anulación.
- **Desventaja:** el ADMIN tiene que recordar hacer los ajustes; riesgo de repuestos "perdidos" en el limbo.

### Impacto en el desarrollo

- **Fase 1 y 2:** no aplica (las anulaciones se evalúan en Fase 3).
- **Fase 3:** la UX de la pantalla de anulación debe reflejar la decisión:
  - Opción A: modal con checkboxes individuales.
  - Opción B: modal con "Devolver todos" + checkboxes individuales.
  - Opción C: modal con un solo Sí/No.
  - Opción D: sin modal de repuestos; ajuste manual posterior.
- **Modelo de datos:** ya preparado para cualquiera de las 4 opciones (campo `devuelto_tras_anulacion`).

### Recomendación del spec

**Opción A** (modal con checkboxes individuales). Es la más segura y auditable. La interacción manual es el precio de la precisión; anular una orden con repuestos instalados debería ser una operación deliberada, no un atajo.

Si la operación resulta muy frecuente y el ADMIN se queja de fricción, considerar migrar a **Opción B** (Devolver todos + excepciones).

### Mi decisión (marcar una)

- [ ] **Opción A** — Modal con checkboxes individuales.
- [ ] **Opción B** — "Devolver todos" + excepciones manuales.
- [ ] **Opción C** — Decisión global por orden.
- [ ] **Opción D** — Ajuste manual posterior, sin automatización.
- [ ] **Otra:** ________________________________________________

**Razón de mi decisión (opcional):**

__________________________________________________________________

__________________________________________________________________

---

## Cómo comunicar las decisiones

Una vez que decidas ambas opciones:

1. **Firma este documento** (física o digitalmente) con la fecha.
2. **Envía una foto/PDF** al equipo de desarrollo.
3. El desarrollo:
   - Actualiza `SamanDigital_Especificacion_Unica_v4.0.md` Parte IX §10.1 y Parte X §11.2 según las decisiones.
   - Actualiza `CHECKLIST_DESARROLLO.md` items 3.1 y 3.2 con la UX concreta.
   - Implementa las pantallas correspondientes en Fase 3.

Si ninguna opción te convence, escribe tu alternativa en "Otra" y conversa con el equipo para evaluar viabilidad.

---

## Firmas

**Decisor (dueño del negocio):**

Nombre: ____________________________________

Firma: _____________________________________

Fecha: _____________________________________

**Desarrollo (recibido):**

Nombre: ____________________________________

Firma: _____________________________________

Fecha: _____________________________________

---

**Notas adicionales:**

__________________________________________________________________

__________________________________________________________________

__________________________________________________________________

---

**Fin de DECISIONES_PENDIENTES.md.** Una vez firmado, este documento es autoritativo sobre las secciones correspondientes del spec v4.0.
