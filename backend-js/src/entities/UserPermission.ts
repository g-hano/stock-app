import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';
import { Permission } from './Permission';

@Entity('user_permissions')
export class UserPermission {
  @PrimaryColumn({ name: 'user_id', type: 'int' })
  userId!: number;

  @PrimaryColumn({ name: 'permission_id', type: 'int' })
  permissionId!: number;

  @ManyToOne(() => User, user => user.userPermissions)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Permission, permission => permission.userPermissions)
  @JoinColumn({ name: 'permission_id' })
  permission!: Permission;
}

