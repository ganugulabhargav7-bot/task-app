const jwt = require('jsonwebtoken');
const { User } = require('./models');

// Authentication: who are you? Reads "Authorization: Bearer <token>".
async function requireLogin(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  let payload;
  try {
    if (type !== 'Bearer') throw new Error('No token');
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Please log in' });
  }
  // Load the user each time so deleted users and role changes apply at once.
  req.user = await User.findById(payload.id);
  if (!req.user) return res.status(401).json({ error: 'Please log in' });
  next();
}

// Authorization: are you allowed? Use after requireLogin.
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}

module.exports = { requireLogin, requireAdmin };
