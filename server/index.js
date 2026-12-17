// server/index.js — Entry point
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, readFileSync } from 'fs';

import { initDb, getDb } from './db.js';
import { setupSocket } from './socket.js';
import { requireAuth } from './middleware/auth.js';
import { idempotencyMiddleware } from './middleware/idempotency.js';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Inicializar DB
initDb();

const app = express();
const server = http.createServer(app);

// Socket.io
setupSocket(server, app);

// Middlewares
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '5mb' }));
app.use(cors({
  origin: (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000').split(','),
  credentials: true,
}));
app.use(morgan('dev'));

// Health check (público)
app.get('/api/health', (req, res) => {
  try {
    const db = getDb();
    const result = db.prepare('SELECT COUNT(*) as c FROM configuracion').get();
    res.json({ status: 'ok', db: 'ok', uptime: process.uptime(), config_count: result.c });
  } catch (e) {
    res.status(500).json({ status: 'error', db: 'error', message: e.message });
  }
});

// Rutas públicas
const authRoutes = (await import('./routes/auth.js')).default;
app.use('/api/auth', authRoutes);

// Middleware de auth para todo lo demás bajo /api
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  requireAuth(req, res, next);
});

// Idempotencia después de auth (necesita req.user)
app.use('/api', (req, res, next) => {
  req.db = getDb();
  idempotencyMiddleware(req, res, next);
});

// Rutas protegidas
const loadRoutes = async () => {
  const usuarios = (await import('./routes/usuarios.js')).default;
  const clientes = (await import('./routes/clientes.js')).default;
  const productos = (await import('./routes/productos.js')).default;
  const ordenes = (await import('./routes/ordenes.js')).default;
  const ventas = (await import('./routes/ventas.js')).default;
  const caja = (await import('./routes/caja.js')).default;
  const tasas = (await import('./routes/tasas.js')).default;
  const reportes = (await import('./routes/reportes.js')).default;
  const configuracion = (await import('./routes/configuracion.js')).default;

  app.use('/api/usuarios', usuarios);
  app.use('/api/clientes', clientes);
  app.use('/api/productos', productos);
  app.use('/api/ordenes', ordenes);
  app.use('/api/ventas', ventas);
  app.use('/api/caja', caja);
  app.use('/api/tasas', tasas);
  app.use('/api/reportes', reportes);
  app.use('/api/configuracion', configuracion);
};

await loadRoutes();

// Servir cliente estático si existe build
const clientDist = join(__dirname, '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
    res.sendFile(join(clientDist, 'index.html'));
  });
} else {
  console.log('[Server] client/dist no encontrado. Modo desarrollo: servir frontend con `cd client && npm run dev`');
}

// Error handler
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(500).json({ error: { code: 'INTERNAL', message: process.env.NODE_ENV === 'production' ? 'Error interno' : err.message } });
});

server.listen(PORT, HOST, () => {
  console.log(`[SamanDigital] Server corriendo en http://${HOST}:${PORT}`);
  console.log(`[SamanDigital] Health check: http://${HOST}:${PORT}/api/health`);
  console.log(`[SamanDigital] CORS orígenes: ${process.env.CORS_ALLOWED_ORIGINS || 'default'}`);
});

process.on('SIGINT', () => { console.log('\n[SamanDigital] Cerrando...'); process.exit(0); });
process.on('SIGTERM', () => { console.log('\n[SamanDigital] Cerrando...'); process.exit(0); });
