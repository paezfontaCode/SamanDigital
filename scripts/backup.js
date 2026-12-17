// scripts/backup.js
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';

dotenv.config();

const dbPath = process.env.DB_PATH || './data/samandigital.db';
const backupDir = process.env.DB_BACKUP_DIR || './backups';

if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true });

const now = new Date();
const pad = n => String(n).padStart(2, '0');
const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
const backupPath = join(backupDir, `samandigital_${ts}.db`);

console.log(`[Backup] Copiando ${dbPath} → ${backupPath}`);

try {
  // Usar sqlite3 .backup (API nativa, no bloqueante con WAL)
  execSync(`sqlite3 "${dbPath}" ".backup '${backupPath}'"`, { stdio: 'inherit' });

  // Integrity check
  const check = execSync(`sqlite3 "${backupPath}" "PRAGMA integrity_check;"`).toString().trim();
  if (check !== 'ok') {
    console.error('[ERROR] Backup creado pero integrity_check falló:', check);
    process.exit(1);
  }
  console.log('[OK] Backup creado y verificado correctamente.');

  // Limpiar backups viejos (30 días)
  const retentionDays = Number(process.env.BACKUP_RETENTION_DAILY_DAYS || 30);
  const cutoff = new Date(Date.now() - retentionDays * 86400000);
  execSync(`find "${backupDir}" -name "samandigital_*.db" -mtime +${retentionDays} -delete`);
  console.log(`[OK] Backups mayores a ${retentionDays} días eliminados.`);
} catch (e) {
  console.error('[ERROR] Falló el backup:', e.message);
  console.error('Asegúrate de tener sqlite3 instalado: apt install sqlite3 (Linux) o descargar de sqlite.org (Windows)');
  process.exit(1);
}
