import { Router, Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Sale } from '../entities/Sale';
import { Product } from '../entities/Product';
import { logEvent } from '../utils/logger';
import { isAuthenticated, requirePermission } from '../middleware/auth';
import { checkAndNotifyLowStock } from '../utils/notifications';

const router = Router();

// Create sale
router.post('/', isAuthenticated, requirePermission('make_sales'), async (req: Request, res: Response) => {
  try {
    const { product_id, quantity_sold } = req.body;
    
    const productRepo = AppDataSource.getRepository(Product);
    const saleRepo = AppDataSource.getRepository(Sale);
    
    const product = await productRepo.findOne({ where: { productId: product_id } });
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.quantity < quantity_sold) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    // Calculate profit (handle null/undefined prices)
    const sellPrice = product.sellPrice || 0;
    const buyPrice = product.buyPrice || 0;
    const profit = (sellPrice - buyPrice) * quantity_sold;

    // Create sale record
    const sale = saleRepo.create({
      productId: product_id,
      quantitySold: quantity_sold,
      profit,
      date: new Date()
    });
    await saleRepo.save(sale);

    // Update product quantity
    product.quantity -= quantity_sold;
    product.lastUpdated = new Date();
    await productRepo.save(product);

    await logEvent('INFO', 'SALE', 'CREATE',
      `Sold ${quantity_sold} units of ${product.name}. Profit: $${profit.toFixed(2)}`,
      req.session.userId || null);

    // Check for low stock for this specific product
    await checkAndNotifyLowStock(product.productId);

    res.json({
      success: true,
      message: `Sale recorded: ${quantity_sold} units of ${product.name}`,
      profit: profit.toFixed(2)
    });
  } catch (error) {
    console.error('Create sale error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get sales history
router.get('/history', isAuthenticated, requirePermission('view_sales'), async (req: Request, res: Response) => {
  try {
    const saleRepo = AppDataSource.getRepository(Sale);
    
    const sales = await saleRepo
      .createQueryBuilder('sale')
      .leftJoinAndSelect('sale.product', 'product')
      .orderBy('sale.date', 'DESC')
      .getMany();

    res.json(sales.map(s => ({
      sale_id: s.saleId,
      product_name: s.product.name,
      quantity_sold: s.quantitySold,
      profit: s.profit,
      date: s.date
    })));
  } catch (error) {
    console.error('Get sales history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;

