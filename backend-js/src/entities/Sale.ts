import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Product } from './Product';

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn({ name: 'sale_id' })
  saleId!: number;

  @Column({ name: 'product_id', type: 'int' })
  productId!: number;

  @Column({ name: 'quantity_sold', type: 'int' })
  quantitySold!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  profit!: number;

  @Column({ type: 'date' })
  date!: Date;

  @ManyToOne(() => Product, product => product.sales)
  @JoinColumn({ name: 'product_id' })
  product!: Product;
}

