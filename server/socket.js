// server/socket.js — Socket.io con auth JWT
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

export function setupSocket(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000').split(','),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Middleware de auth
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Token requerido'));
    }
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: payload.sub, username: payload.username, roles: payload.roles };
      next();
    } catch (e) {
      next(new Error('Token inválido'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.io] ${socket.user.username} conectado`);

    socket.on('disconnect', () => {
      console.log(`[Socket.io] ${socket.user.username} desconectado`);
    });
  });

  app.set('io', io);
  return io;
}

export function emit(io, event, payload) {
  if (io) io.emit(event, payload);
}
