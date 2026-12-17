// server/utils/secuencias.js — Correlativos transaccionales
import { getDb } from '../db.js';

export function nextCorrelativo(nombre) {
  const db = getDb();
  const row = db.prepare('SELECT valor, formato FROM secuencias WHERE nombre = ?').get(nombre);
  if (!row) throw new Error(`Secuencia no encontrada: ${nombre}`);
  const nuevoValor = row.valor + 1;
  db.prepare('UPDATE secuencias SET valor = ? WHERE nombre = ?').run(nuevoValor, nombre);
  // Formato: #%03d, V-%04d, C-%04d
  const formatted = row.formato
    .replace('%03d', String(nuevoValor).padStart(3, '0'))
    .replace('%04d', String(nuevoValor).padStart(4, '0'));
  return formatted;
}
