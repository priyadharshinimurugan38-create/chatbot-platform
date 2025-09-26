module.exports = function authMiddleware(req, res, next) {
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET || 'dev-secret';
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  try {
    const token = auth.slice('Bearer '.length);
    req.user = jwt.verify(token, secret);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
