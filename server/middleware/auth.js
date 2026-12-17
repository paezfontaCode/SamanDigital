// server/middleware/auth.js — JWT verification
import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token requerido' } });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username, roles: payload.roles };
    next();
  } catch (e) {
    return res.status(401).json({ error: { code: 'TOKEN_EXPIRED', message: 'Token inválido o expirado' } });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: { code: 'UNAUTHORIZED' } });
    const hasRole = req.user.roles.some(r => roles.includes(r));
    if (!hasRole) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: `Requiere rol: ${roles.join(' o ')}` } });
    }
    next();
  };
}

export function signTokens(user) {
  const payload = {
    sub: user.id,
    username: user.username,
    roles: user.roles,
  };
  const access = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m', issuer: 'samandigital' });
  const refresh = jwt.sign({ sub: user.id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d', issuer: 'samandigital' });
  return { access, refresh };
}
