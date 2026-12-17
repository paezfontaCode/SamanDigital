// server/utils/audit.js
import { getDb } from '../db.js';

const REDACT_FIELDS = ['password', 'password_hash', 'token', 'refresh_token', 'secret', 'authorization', 'jwt'];

function redact(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const cleaned = {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT_FIELDS.some(f => k.toLowerCase().includes(f))) {
      cleaned[k] = '[REDACTED]';
    } else if (typeof v === 'object' && v !== null) {
      cleaned[k] = redact(v);
    } else {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export function logAudit({ usuario_id, accion, objeto_tipo, objeto_id, payload_anterior, payload_nuevo, ip_origen, client_request_id }) {
  const db = getDb();
  db.prepare(`INSERT INTO logs_auditoria (usuario_id, accion, objeto_tipo, objeto_id, payload_anterior, payload_nuevo, ip_origen, client_request_id)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(
      usuario_id || null,
      accion,
      objeto_tipo,
      objeto_id || null,
      payload_anterior ? JSON.stringify(redact(payload_anterior)) : null,
      payload_nuevo ? JSON.stringify(redact(payload_nuevo)) : null,
      ip_origen || null,
      client_request_id || null
    );
}
