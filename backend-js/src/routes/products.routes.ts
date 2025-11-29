import { Router, Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Product } from '../entities/Product';
import { logEvent } from '../utils/logger';
import { isAuthenticated, requirePermission } from '../middleware/auth';
import { checkAndNotifyLowStock } from '../utils/notifications';

const router = Router();

// Get all products
router.get('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const productRepo = AppDataSource.getRepository(Product);
    const products = await productRepo.find();

    res.json(products.map(p => ({
      product_id: p.productId,
      name: p.name,
      quantity: p.quantity,
      buy_price: p.buyPrice,
      sell_price: p.sellPrice,
      last_update: p.lastUpdated
    })));
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create or update product
router.post('/', isAuthenticated, requirePermission('add_products'), async (req: Request, res: Response) => {
  try {
    const { name, quantity, buy_price, sell_price } = req.body;
    const productRepo = AppDataSource.getRepository(Product);

    let product = await productRepo.findOne({ where: { name } });
    let message: string;

    if (product) {
      // Update existing product
      product.quantity += quantity;
      product.buyPrice = buy_price;
      product.sellPrice = sell_price;
      product.lastUpdated = new Date();
      message = `Updated ${name}. New quantity: ${product.quantity}`;
    } else {
      // Create new product
      product = productRepo.create({
        name,
        quantity,
        buyPrice: buy_price,
        sellPrice: sell_price,
        lastUpdated: new Date()
      });
      message = `Added new product: ${name}`;
    }

    await productRepo.save(product);
    await logEvent('INFO', 'PRODUCT', 'CREATE/UPDATE', message, req.session.userId || null);
    
    // Check for low stock and send notifications for this specific product
    await checkAndNotifyLowStock(product.productId);

    res.json({ success: true, message });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update product
router.put('/:id', isAuthenticated, requirePermission('edit_products'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, quantity, buy_price, sell_price } = req.body;
    
    const productRepo = AppDataSource.getRepository(Product);
    const product = await productRepo.findOne({ where: { productId: parseInt(id) } });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.name = name;
    product.quantity = quantity;
    product.buyPrice = buy_price;
    product.sellPrice = sell_price;
    product.lastUpdated = new Date();

    await productRepo.save(product);
    await logEvent('INFO', 'PRODUCT', 'UPDATE', 
      `Updated product: ${name}`, req.session.userId || null);
    
    // Check for low stock and send notifications for this specific product
    await checkAndNotifyLowStock(product.productId);

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete product
router.delete('/:id', isAuthenticated, requirePermission('delete_products'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const productRepo = AppDataSource.getRepository(Product);
    
    const product = await productRepo.findOne({ where: { productId: parseInt(id) } });
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const productName = product.name;
    await productRepo.remove(product);
    await logEvent('INFO', 'PRODUCT', 'DELETE',
      `Deleted product: ${productName}`, req.session.userId || null);

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Dashboard stats
router.get('/dashboard', isAuthenticated, requirePermission('view_dashboard'), async (req: Request, res: Response) => {
  try {
    const productRepo = AppDataSource.getRepository(Product);
    
    const [allProducts, lowStockProducts, outOfStockProducts] = await Promise.all([
      productRepo.find(),
      productRepo.createQueryBuilder('product')
        .where('product.quantity < 5 AND product.quantity > 0')
        .getMany(),
      productRepo.createQueryBuilder('product')
        .where('product.quantity = 0')
        .getMany()
    ]);

    const totalValue = allProducts.reduce((sum, p) => sum + (p.quantity * p.buyPrice), 0);

    res.json({
      total_products: allProducts.length,
      low_stock: lowStockProducts.length,
      out_of_stock: outOfStockProducts.length,
      total_value: totalValue,
      low_stock_products: lowStockProducts.map(p => ({
        product_id: p.productId,
        name: p.name,
        quantity: p.quantity
      }))
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Manual trigger for low stock notifications (for testing)
router.post('/check-low-stock', isAuthenticated, requirePermission('view_dashboard'), async (req: Request, res: Response) => {
  try {
    await checkAndNotifyLowStock();
    res.json({ success: true, message: 'Low stock check completed' });
  } catch (error) {
    console.error('Check low stock error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;

