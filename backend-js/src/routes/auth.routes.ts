import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { logEvent } from '../utils/logger';
import { getUserPermissions } from '../utils/permissions';
import { isAuthenticated } from '../middleware/auth';

const router = Router();

// Login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password, remember_me } = req.body;

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { username } });

    if (!user) {
      await logEvent('WARNING', 'USER', 'LOGIN_FAILED', 
        `Failed login attempt for username: ${username}`, null);
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    
    if (!isValidPassword) {
      await logEvent('WARNING', 'USER', 'LOGIN_FAILED',
        `Failed login attempt for username: ${username}`, null);
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // Get user permissions
    const permissions = await getUserPermissions(user.userId);

    // Set session with extended expiry if remember_me is true
    if (remember_me) {
      // Set cookie to expire in 30 days
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
    }

    req.session.userId = user.userId;
    req.session.user = {
      userId: user.userId,
      username: user.username,
      role: user.role,
      permissions
    };

    await logEvent('INFO', 'USER', 'LOGIN',
      `User ${user.username} logged in${remember_me ? ' (Remember Me)' : ''}`, user.userId);

    res.json({
      success: true,
      user: {
        user_id: user.userId,
        username: user.username,
        role: user.role,
        permissions
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Logout
router.post('/logout', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const username = req.session.user?.username;
    const userId = req.session.userId;

    await logEvent('INFO', 'USER', 'LOGOUT',
      `User ${username} logged out`, userId || null);

    req.session.destroy((err) => {
      if (err) {
        console.error('Session destruction error:', err);
        return res.status(500).json({ message: 'Logout failed' });
      }
      res.json({ success: true });
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current user
router.get('/user', isAuthenticated, async (req: Request, res: Response) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { userId: req.session.userId } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const permissions = await getUserPermissions(user.userId);

    res.json({
      user_id: user.userId,
      username: user.username,
      role: user.role,
      permissions
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;

