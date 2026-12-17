// scripts/bootstrap-admin.js
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { initDb, getDb } from '../server/db.js';
import { logAudit } from '../server/utils/audit.js';
import { randomUUID } from 'crypto';

dotenv.config();

const args = process.argv.slice(2);
const usernameArg = args.find(a => a.startsWith('--username='));
const passwordArg = args.find(a => a.startsWith('--password='));

if (!usernameArg || !passwordArg) {
  console.error('Uso: npm run bootstrap:admin -- --username=NUEVO_ADMIN --password=TempSegura123!');
  console.error('');
  console.error('Requisitos de contraseña:');
  console.error('  - Mínimo 10 caracteres');
  console.error('  - Al menos 1 mayúscula, 1 minúscula, 1 dígito, 1 símbolo');
  process.exit(1);
}

const username = usernameArg.split('=')[1];
const password = passwordArg.split('=')[1];

if (password.length < 10) {
  console.error('[ERROR] La contraseña debe tener mínimo 10 caracteres');
  process.exit(1);
}
if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
  console.error('[ERROR] La contraseña debe tener mayúsculas, minúsculas, dígitos y símbolos');
  process.exit(1);
}

initDb();
const db = getDb();

const existing = db.prepare('SELECT id FROM usuarios WHERE username = ?').get(username);
if (existing) {
  console.error(`[ERROR] El usuario '${username}' ya existe`);
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);

const tx = db.transaction(() => {
  const result = db.prepare('INSERT INTO usuarios (username, password_hash, nombre, activo, reset_password) VALUES (?, ?, ?, 1, 1)').run(username, hash, username);
  const userId = result.lastInsertRowid;
  db.prepare("INSERT INTO usuarios_roles (usuario_id, rol) VALUES (?, 'ADMIN')").run(userId);
  logAudit({ usuario_id: userId, accion: 'bootstrap_admin', objeto_tipo: 'usuario', objeto_id: userId, payload_nuevo: { username }, ip_origen: 'local', client_request_id: randomUUID() });
  return userId;
});

const id = tx();
console.log(`[OK] Usuario ADMIN '${username}' creado con id=${id}`);
console.log('[OK] reset_password=1: debe cambiar la contraseña en el primer login');
db.close();
