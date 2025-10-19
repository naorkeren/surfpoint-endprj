const jwt = require('jsonwebtoken');

// אימות טוקן JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Missing or invalid token' } });
  }

  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Invalid token' } });
  }
}

// דרישת אימות (אליאס ל-authenticateToken)
const requireAuth = authenticateToken;

// דרישת תפקיד מסוים
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ ok: false, error: { code: 'FORBIDDEN', message: 'Insufficient role' } });
    }
    next();
  };
}

// פונקציה נוחה לדרישת Admin
const requireAdmin = requireRole('Admin');

// אימות אופציונלי - לא זורק שגיאה אם אין טוקן, פשוט ממשיך
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    // אין טוקן - ממשיכים בלי אימות
    req.user = null;
    return next();
  }

  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    // טוקן לא תקין - ממשיכים בלי אימות
    req.user = null;
    return next();
  }
}

module.exports = { authenticateToken, requireAuth, requireRole, requireAdmin, optionalAuth };
