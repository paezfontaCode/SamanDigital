// server/middleware/idempotency.js
import { randomUUID } from 'crypto';

export function idempotencyMiddleware(req, res, next) {
  // Solo aplica a escrituras
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return next();
  }

  const clientRequestId = req.headers['x-client-request-id'] || randomUUID();
  req.clientRequestId = clientRequestId;

  // Verificar si ya fue procesado
  if (req.db) {
    const existing = req.db.prepare('SELECT response_body, status_code FROM request_log WHERE client_request_id = ?').get(clientRequestId);
    if (existing) {
      res.setHeader('X-Idempotent-Replay', 'true');
      return res.status(existing.status_code).json(JSON.parse(existing.response_body));
    }
  }

  // Interceptar respuesta para guardarla
  const originalJson = res.json.bind(res);
  res.json = function (body) {
    try {
      if (req.db && res.statusCode < 500) {
        req.db.prepare(`INSERT OR REPLACE INTO request_log (client_request_id, usuario_id, endpoint, status_code, response_body) VALUES (?, ?, ?, ?, ?)`)
          .run(clientRequestId, req.user?.id || null, req.originalUrl, res.statusCode, JSON.stringify(body));
      }
    } catch (e) { /* no bloquear respuesta por error de log */ }
    return originalJson(body);
  };

  next();
}
