import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { Permission } from '../entities/Permission';
import { UserPermission } from '../entities/UserPermission';
import { SystemLog } from '../entities/SystemLog';
import { Product } from '../entities/Product';
import { Sale } from '../entities/Sale';
import { Settings } from '../entities/Settings';
import { logEvent } from '../utils/logger';
import { isAuthenticated, isAdmin } from '../middleware/auth';

const router = Router();

// Admin dashboard
router.get('/dashboard', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const userRepo = AppDataSource.getRepository(User);
    const productRepo = AppDataSource.getRepository(Product);
    const saleRepo = AppDataSource.getRepository(Sale);
    const logRepo = AppDataSource.getRepository(SystemLog);

    const [
      totalUsers,
      totalProducts,
      recentSales,
      recentLogs
    ] = await Promise.all([
      userRepo.count(),
      productRepo.count(),
      saleRepo.createQueryBuilder('sale')
        .orderBy('sale.date', 'DESC')
        .limit(10)
        .getCount(),
      logRepo.createQueryBuilder('log')
        .orderBy('log.timestamp', 'DESC')
        .limit(10)
        .getMany()
    ]);

    res.json({
      total_users: totalUsers,
      total_products: totalProducts,
      recent_sales: recentSales,
      recent_logs: recentLogs.map(log => ({
        log_id: log.logId,
        level: log.level,
        category: log.category,
        action: log.action,
        message: log.message,
        user_id: log.userId,
        timestamp: log.timestamp
      }))
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all users
router.get('/users', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const userRepo = AppDataSource.getRepository(User);
    const users = await userRepo.find();

    res.json(users.map(u => ({
      user_id: u.userId,
      username: u.username,
      role: u.role,
      created_at: u.createdAt
    })));
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create user
router.post('/users', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { username, password, role, permission_ids } = req.body;
    const currentUser = req.session.user;

    // Only super_admin can create admin or super_admin accounts
    if ((role === 'admin' || role === 'super_admin') && currentUser?.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only super admin can create admin accounts' });
    }

    const userRepo = AppDataSource.getRepository(User);
    const userPermissionRepo = AppDataSource.getRepository(UserPermission);

    // Check if user exists
    const existingUser = await userRepo.findOne({ where: { username } });
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = userRepo.create({
      username,
      passwordHash,
      role: role || 'user',
      createdAt: new Date()
    });
    await userRepo.save(user);

    // Assign permissions
    if (permission_ids && Array.isArray(permission_ids)) {
      const userPermissions = permission_ids.map(permId => 
        userPermissionRepo.create({
          userId: user.userId,
          permissionId: permId
        })
      );
      await userPermissionRepo.save(userPermissions);
    }

    await logEvent('INFO', 'USER', 'CREATE',
      `Created new user: ${username} with role: ${role}`,
      req.session.userId || null);

    res.json({ success: true, message: 'User created successfully' });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete user
router.delete('/users/:id', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentUser = req.session.user;
    
    const userRepo = AppDataSource.getRepository(User);
    const userPermissionRepo = AppDataSource.getRepository(UserPermission);
    const user = await userRepo.findOne({ where: { userId: parseInt(id) } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting super_admin unless you are super_admin
    if (user.role === 'super_admin' && currentUser?.role !== 'super_admin') {
      return res.status(403).json({ message: 'Cannot delete super admin' });
    }

    // Prevent self-deletion
    if (user.userId === req.session.userId) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const username = user.username;
    
    // Delete user permissions first to avoid foreign key constraint violation
    await userPermissionRepo.delete({ userId: user.userId });
    
    // Now delete the user
    await userRepo.remove(user);
    
    await logEvent('INFO', 'USER', 'DELETE',
      `Deleted user: ${username}`, req.session.userId || null);

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Change user password
router.put('/users/:id/password', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { userId: parseInt(id) } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    user.passwordHash = passwordHash;
    await userRepo.save(user);

    await logEvent('INFO', 'USER', 'PASSWORD_CHANGE',
      `Password changed for user: ${user.username}`, req.session.userId || null);

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all permissions
router.get('/permissions', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const permissionRepo = AppDataSource.getRepository(Permission);
    const permissions = await permissionRepo.find();

    res.json(permissions.map(p => ({
      permission_id: p.permissionId,
      name: p.name,
      description: p.description
    })));
  } catch (error) {
    console.error('Get permissions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user permissions
router.get('/permissions/:userId', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const userPermissionRepo = AppDataSource.getRepository(UserPermission);

    const userPermissions = await userPermissionRepo.find({
      where: { userId: parseInt(userId) },
      relations: ['permission']
    });

    res.json(userPermissions.map(up => up.permission.permissionId));
  } catch (error) {
    console.error('Get user permissions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update user permissions
router.put('/permissions/:userId', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { permission_ids } = req.body;

    const userPermissionRepo = AppDataSource.getRepository(UserPermission);

    // Delete existing permissions
    await userPermissionRepo.delete({ userId: parseInt(userId) });

    // Add new permissions
    if (permission_ids && Array.isArray(permission_ids)) {
      const userPermissions = permission_ids.map(permId =>
        userPermissionRepo.create({
          userId: parseInt(userId),
          permissionId: permId
        })
      );
      await userPermissionRepo.save(userPermissions);
    }

    await logEvent('INFO', 'USER', 'PERMISSIONS_UPDATE',
      `Updated permissions for user ID: ${userId}`, req.session.userId || null);

    res.json({ success: true, message: 'Permissions updated successfully' });
  } catch (error) {
    console.error('Update permissions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get system logs
router.get('/logs', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { limit = 100, level, category } = req.query;
    
    const logRepo = AppDataSource.getRepository(SystemLog);
    let query = logRepo.createQueryBuilder('log');

    if (level) {
      query = query.where('log.level = :level', { level });
    }
    if (category) {
      query = query.andWhere('log.category = :category', { category });
    }

    const logs = await query
      .orderBy('log.timestamp', 'DESC')
      .limit(parseInt(limit as string))
      .getMany();

    res.json(logs.map(log => ({
      log_id: log.logId,
      level: log.level,
      category: log.category,
      action: log.action,
      message: log.message,
      user_id: log.userId,
      timestamp: log.timestamp
    })));
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all settings
router.get('/settings', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const settingsRepo = AppDataSource.getRepository(Settings);
    const settings = await settingsRepo.find();

    res.json(settings.map(s => ({
      setting_id: s.settingId,
      key: s.key,
      value: s.value,
      description: s.description,
      updated_at: s.updatedAt
    })));
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update a setting
router.put('/settings/:key', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    const settingsRepo = AppDataSource.getRepository(Settings);
    const setting = await settingsRepo.findOne({ where: { key } });

    if (!setting) {
      return res.status(404).json({ message: 'Setting not found' });
    }

    setting.value = value;
    setting.updatedAt = new Date();
    await settingsRepo.save(setting);

    await logEvent('INFO', 'SETTINGS', 'UPDATE',
      `Updated setting ${key} to ${value}`, req.session.userId || null);

    res.json({ success: true, message: 'Setting updated successfully', setting });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;

