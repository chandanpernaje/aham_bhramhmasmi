import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

export async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Admin login required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload?.sub) {
      return res.status(401).json({ message: 'Invalid session token' });
    }
    const admin = await Admin.findById(payload.sub).select('-passwordHash');
    if (!admin) {
      return res.status(401).json({ message: 'Admin account no longer exists' });
    }
    if (!admin.active) {
      return res.status(403).json({ message: 'This admin account has been deactivated by Super Admin' });
    }
    if (admin.role !== 'super_admin' && admin.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

export function requireSuperAdmin(req, res, next) {
  if (!req.admin || req.admin.role !== 'super_admin') {
    return res.status(403).json({ message: 'Super Admin access required' });
  }
  next();
}

// Keep alias so any existing import continues working cleanly
export const requireAdmin = requireAuth;
