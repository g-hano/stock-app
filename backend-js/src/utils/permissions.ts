import { AppDataSource } from '../config/database';
import { UserPermission } from '../entities/UserPermission';
import { Permission } from '../entities/Permission';

// Check if user has a specific permission
export async function hasPermission(userId: number, permissionName: string): Promise<boolean> {
  try {
    const userPermissionRepo = AppDataSource.getRepository(UserPermission);
    const permissionRepo = AppDataSource.getRepository(Permission);

    const permission = await permissionRepo.findOne({ where: { name: permissionName } });
    if (!permission) return false;

    const userPermission = await userPermissionRepo.findOne({
      where: {
        userId,
        permissionId: permission.permissionId
      }
    });

    return !!userPermission;
  } catch (error) {
    console.error('Error checking permission:', error);
    return false;
  }
}

// Get all permissions for a user
export async function getUserPermissions(userId: number): Promise<string[]> {
  try {
    const userPermissionRepo = AppDataSource.getRepository(UserPermission);
    
    const userPermissions = await userPermissionRepo.find({
      where: { userId },
      relations: ['permission']
    });

    return userPermissions.map(up => up.permission.name);
  } catch (error) {
    console.error('Error fetching user permissions:', error);
    return [];
  }
}





