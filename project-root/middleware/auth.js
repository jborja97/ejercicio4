// middleware/auth.js
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export const authenticate = (req, res, next) => {
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ error: 'No token provided' });

  const parts = header.split(' ');
  if (parts.length !== 2) return res.status(401).json({ error: 'Token error' });

  const token = parts[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Invalid token' });
    req.user = decoded; // { id, email, rol }
    next();
  });
};

export const authorizeAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'No autorizado' });
  if (req.user.rol !== 'admin') return res.status(403).json({ error: 'Requiere rol admin' });
  next();
};
