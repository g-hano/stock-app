import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UserPermission } from './UserPermission';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn({ name: 'permission_id' })
  permissionId!: number;

  @Column({ type: 'varchar', length: '50', unique: true })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @OneToMany(() => UserPermission, userPermission => userPermission.permission)
  userPermissions!: UserPermission[];
}

