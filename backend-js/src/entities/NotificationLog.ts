import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('notification_log')
export class NotificationLog {
  @PrimaryGeneratedColumn({ name: 'notification_id' })
  notificationId!: number;

  @Column({ name: 'product_id', type: 'int' })
  productId!: number;

  @Column({ type: 'text' })
  message!: string;

  @Column({ name: 'notification_date', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  notificationDate!: Date;
}

