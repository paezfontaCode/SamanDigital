# SamanDigital v4.0 — Sistema de Gestión: Taller y Venta de Telefonía

Sistema completo para gestión de taller de reparación de teléfonos + POS + caja bimoneda (USD/Bs). Desarrollado para uso local en PC servidor + tablet por Wi-Fi.

## Instalación rápida (Windows 11 / Linux / macOS)

### Prerrequisitos

1. **Node.js 20 LTS** — descargar de https://nodejs.org/
2. **Python 3.10+** — descargar de https://www.python.org/ (en Windows, marcar "Add to PATH")
3. **SQLite 3** (opcional, recomendado) — https://www.sqlite.org/download.html

### Instalación

```bash
# 1. Descomprimir el proyecto y entrar al directorio
cd samandigital

# 2. Ejecutar el instalador único
python setup.py
```

El instalador:
- Verifica prerrequisitos
- Inicializa la base de datos SQLite con schema + datos semilla
- Genera `.env` con secretos aleatorios
- Instala dependencias (npm install) del servidor y cliente
- Construye el cliente React (vite build)
- Crea usuario ADMIN interactivo
- Verifica que el servidor arranca correctamente

## Arrancar el sistema

```bash
# Modo producción (cliente estático servido desde Express)
npm start

# Modo desarrollo (dos terminales)
# Terminal 1:
npm start
# Terminal 2:
cd client && npm run dev
```

Abrir navegador en: **http://localhost:3000**

Desde la tablet (misma red Wi-Fi): **http://IP_LOCAL_DE_LA_PC:3000**

## Comandos útiles

```bash
python setup.py --check     # Verificar prerrequisitos
python setup.py --start     # Arrancar servidor
python setup.py --backup    # Backup manual
python setup.py --admin     # Crear otro admin
npm run backup              # Backup desde Node.js
npm run bootstrap:admin -- --username=X --password=Y   # Crear admin desde CLI
```

## Stack

- **Backend:** Node.js 20 + Express + SQLite (better-sqlite3) + Socket.io
- **Frontend:** React 18 + Vite 5
- **Auth:** JWT (access 15min + refresh 7d) + bcryptjs cost 12
- **Validación:** Zod
- **Dinero:** decimal.js (no float)

## Estructura

```
samandigital/
├── setup.py                 Instalador único Python
├── package.json             Dependencias servidor
├── schema.sql               DDL SQLite (25 tablas, 6 triggers, 4 vistas)
├── seed.sql                 Datos iniciales (29 config, 7 categorías, admin)
├── .env.example             Plantilla variables entorno
├── .gitignore
├── README.md                Este archivo
├── server/                  Backend Node.js
│   ├── index.js             Entry point
│   ├── db.js                Conexión SQLite + initDb
│   ├── socket.js            Socket.io con auth JWT
│   ├── middleware/
│   │   ├── auth.js          JWT + roles
│   │   └── idempotency.js   X-Client-Request-Id
│   ├── utils/
│   │   ├── secuencias.js    Correlativos transaccionales
│   │   ├── money.js         Decimal operations
│   │   └── audit.js         Log auditoría con redacción
│   └── routes/
│       ├── auth.js          Login/refresh/logout/cambiar-password
│       ├── usuarios.js      CRUD usuarios (ADMIN)
│       ├── clientes.js      CRUD clientes + estado crédito
│       ├── productos.js     CRUD productos + movimientos inventario
│       ├── ordenes.js       Órdenes de servicio + estados + repuestos
│       ├── ventas.js        POS atómico + anulación
│       ├── caja.js          Apertura/cierre/egresos
│       ├── tasas.js         Tasa de cambio
│       ├── reportes.js      Diario/semanal/rentabilidad/morosos/auditoría
│       └── configuracion.js Config del sistema
├── client/                  Frontend React + Vite
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html           Estilos globales inline
│   └── src/
│       ├── main.jsx
│       ├── App.jsx          Router + AuthContext
│       ├── api.js           Cliente HTTP con refresh token
│       ├── socket.js        Socket.io cliente
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx
│           ├── Recepcion.jsx          Crear orden de servicio
│           ├── Ordenes.jsx            Lista de órdenes
│           ├── OrdenDetalle.jsx       Ver/editar orden + WhatsApp + anular
│           ├── Clientes.jsx
│           ├── Productos.jsx          Inventario + movimientos
│           ├── POS.jsx                Punto de venta
│           ├── Caja.jsx               Caja bimoneda
│           ├── Reportes.jsx
│           └── Configuracion.jsx
├── scripts/
│   ├── bootstrap-admin.js   Crear usuario ADMIN
│   └── backup.js            Backup SQLite con integrity check
├── docs/                    Documentación del spec v4.0
│   ├── SamanDigital_Especificacion_Unica_v4.0.md
│   ├── REGLAS_UNICAS.md
│   ├── CHECKLIST_DESARROLLO.md
│   ├── PROMPT_PARA_IA.md
│   └── DECISIONES_PENDIENTES.md
├── data/                    SQLite DB (gitignored)
├── backups/                 Backups automáticos (gitignored)
└── logs/                    Logs (gitignored)
```

## Funcionalidades implementadas

### Fase 0 — Setup (completo)
- Instalador Python único (`setup.py`)
- Schema SQL con 25 tablas, 6 triggers, 4 vistas
- Seed con 29 claves de configuración, 7 categorías, admin inicial
- Health check, integrity check al arrancar

### Fase 1 — Núcleo operativo (completo)
- Login con rate limiting (5 intentos/15 min) y bloqueo
- JWT access 15min + refresh 7d, sesiones revocables
- Política de contraseñas (min 10, mix, no reutilizar últimas 5)
- CRUD usuarios (ADMIN)
- CRUD clientes con normalización de cédula y teléfono
- Recepción de equipos con generación transaccional de correlativo
- Estados de orden con trigger de transiciones válidas
- Cola del técnico (ver todas las órdenes, editar trabajo/precio/estado)
- Repuestos consumidos (descuenta stock con CONSUMO_TALLER)
- Botón WhatsApp (abre wa.me, registra `aviso_iniciado_en` y `cliente_avisado_en`)
- Historial de cliente
- Auditoría con redacción de campos sensibles
- Concurrencia optimista (version en ordenes_servicio)
- Idempotencia (X-Client-Request-Id)
- Socket.io con auth JWT para sincronización tiempo real

### Fase 2 — Inventario y caja (completo)
- CRUD productos con categorías, stock calculado, stock mínimo
- Movimientos de inventario (ENTRADA/AJUSTE) con validación de signo
- POS con carrito, descuentos, venta sin cliente ("Mostrador")
- Pago mixto con componentes por moneda/método
- Cálculo de vuelto
- Caja bimoneda con saldos iniciales por método/moneda
- Apertura/cierre de caja con diferencias y explicación obligatoria
- Egresos con categorías y límite para VENTAS (USD 20)
- Comprobantes internos con correlativo no reutilizable
- Tasa de cambio con trigger de única activa
- Reporte diario, semanal, rentabilidad, morosos, auditoría

### Fase 3 — Garantías y anulaciones (parcial)
- Anulación de ventas con reverso de pago y devolución de inventario
- Anulación de órdenes con reverso de abonos
- Trigger impide doble reverso
- Reportes con advertencia INCOMPLETA si faltan costos
- (Garantía automática de pantalla: estructuras listas, evaluación se completa en próxima iteración)

## Seguridad

- Cuentas individuales (sin usuarios compartidos)
- Permisos validados en backend en cada petición
- Contraseñas bcryptjs cost 12
- Rate limiting login (5 intentos/15 min)
- JWT con expiración corta
- Socket.io requiere JWT en handshake
- Logs de auditoría redactan campos sensibles
- Consultas SQL parametrizadas
- Idempotencia anti duplicados
- Concurrencia optimista anti ediciones perdidas

## Operaciones

- Backup con `sqlite3 .backup` (no bloquea BD, respeta WAL)
- Integrity check automático al arrancar
- Verificación de backup tras crearlo
- Rotación automática (30 días diarios)
- Script `setup.py --backup` para backup manual

## Próximos pasos sugeridos

1. **Primer arranque:** `python setup.py` y seguir instrucciones
2. **Cambiar contraseña admin:** el sistema exigirá cambio en primer login
3. **Configurar tasa del día:** Configuración → crear nueva tasa
4. **Cargar inventario:** Inventario → + Nuevo producto (o usar importación CSV cuando se implemente)
5. **Abrir caja:** Caja → + Abrir caja con saldos iniciales
6. **Recibir primera orden:** Recepción → buscar/crear cliente → anotar equipo → guardar
7. **Probar POS:** POS → buscar producto → agregar al carrito → cobrar
8. **Revisar reportes diarios:** Reportes → Diario

## Limitaciones conocidas del MVP

- No impresión térmica silenciosa (ESC/POS) — usar `@media print` desde navegador
- No integración WhatsApp Business API — solo enlaces `wa.me`
- No facturación fiscal SENIAT — comprobantes internos no fiscales
- No multi-sucursal
- No edición offline en tablet (requiere conexión al servidor)
- No conversión de vuelto entre monedas (vuelto en misma moneda del componente)
- No HTTPS en MVP (red local cerrada; usar mkcert si se requiere)

## Documentación

En `docs/`:
- `SamanDigital_Especificacion_Unica_v4.0.md` — Spec completo (2554 líneas)
- `REGLAS_UNICAS.md` — 65 reglas no negociables
- `CHECKLIST_DESARROLLO.md` — 210 items por fases
- `PROMPT_PARA_IA.md` — Versión condensada para IA programadora
- `DECISIONES_PENDIENTES.md` — 2 decisiones de negocio pendientes

## Licencia

Propietario. Uso interno de SamanDigital.

## Soporte

Para bugs o dudas, abrir issue en el repositorio o consultar la documentación en `docs/`.
