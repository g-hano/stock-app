import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Sale } from './Sale';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn({ name: 'product_id' })
  productId!: number;

  @Column({ type: 'varchar', length: '100' })
  name!: string;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ name: 'buy_price', type: 'decimal', precision: 10, scale: 2 })
  buyPrice!: number;

  @Column({ name: 'sell_price', type: 'decimal', precision: 10, scale: 2 })
  sellPrice!: number;

  @Column({ name: 'last_updated', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  lastUpdated!: Date;

  @OneToMany(() => Sale, sale => sale.product)
  sales!: Sale[];
}

