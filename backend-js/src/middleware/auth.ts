import { Request, Response, NextFunction } from 'express';
import { hasPermission } from '../utils/permissions';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
        username: string;
        role: string;
      };
    }
  }
}

// Middleware to check if user is authenticated
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.status(401).json({ message: 'Unauthorized' });
  }
}

// Middleware to check if user is admin or super_admin
export function isAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.session && req.session.user && (req.session.user.role === 'admin' || req.session.user.role === 'super_admin')) {
    next();
  } else {
    res.status(403).json({ message: 'Admin access required' });
  }
}

// Middleware to check specific permission
export function requirePermission(permissionName: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const userId = req.session.userId;
    const user = req.session.user;

    // Admins and super_admins have all permissions
    if (user && (user.role === 'admin' || user.role === 'super_admin')) {
      return next();
    }

    const hasPerm = await hasPermission(userId, permissionName);
    if (hasPerm) {
      next();
    } else {
      res.status(403).json({ message: 'Permission denied' });
    }
  };
}

// Session type extension
declare module 'express-session' {
  interface SessionData {
    userId: number;
    user: {
      userId: number;
      username: string;
      role: string;
      permissions?: string[];
    };
  }
}





