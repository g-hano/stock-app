import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UserPermission } from './UserPermission';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ name: 'user_id' })
  userId!: number;

  @Column({ type: 'varchar', length: '50', unique: true })
  username!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: '255' })
  passwordHash!: string;

  @Column({ type: 'varchar', length: '20', default: 'user' })
  role!: string;

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @OneToMany(() => UserPermission, userPermission => userPermission.user)
  userPermissions!: UserPermission[];
}

