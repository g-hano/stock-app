import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('system_logs')
export class SystemLog {
  @PrimaryGeneratedColumn({ name: 'log_id' })
  logId!: number;

  @Column({ type: 'varchar', length: '20' })
  level!: string;

  @Column({ type: 'varchar', length: '50' })
  category!: string;

  @Column({ type: 'varchar', length: '50' })
  action!: string;

  @Column({ type: 'text' })
  message!: string;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId!: number | null;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  timestamp!: Date;
}

