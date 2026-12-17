// socket.js
import { io } from 'socket.io-client';
import { getAccessToken } from './api';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io({ auth: { token: getAccessToken() } });
    socket.on('connect', () => console.log('[Socket] conectado'));
    socket.on('disconnect', () => console.log('[Socket] desconectado'));
    socket.on('connect_error', (e) => console.warn('[Socket] error:', e.message));
  }
  return socket;
}

export function reconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  return getSocket();
}

export function emitConnState(setter) {
  const s = getSocket();
  s.on('connect', () => setter(true));
  s.on('disconnect', () => setter(false));
}
