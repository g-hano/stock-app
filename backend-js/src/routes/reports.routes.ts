import { Router, Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Sale } from '../entities/Sale';
import { Product } from '../entities/Product';
import { isAuthenticated, requirePermission } from '../middleware/auth';

const router = Router();

// Get sales report
router.get('/sales', isAuthenticated, requirePermission('view_sales_reports'), async (req: Request, res: Response) => {
  try {
    const { period = 'month' } = req.query;
    
    const today = new Date();
    let startDate: Date;

    switch (period) {
      case 'day':
        startDate = new Date(today);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(today.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    }

    const saleRepo = AppDataSource.getRepository(Sale);
    
    const salesData = await saleRepo
      .createQueryBuilder('sale')
      .select('sale.productId', 'product_id')
      .addSelect('product.name', 'name')
      .addSelect('product.sellPrice', 'sell_price')
      .addSelect('SUM(sale.quantitySold)', 'total_sold')
      .addSelect('SUM(sale.profit)', 'total_profit')
      .leftJoin('sale.product', 'product')
      .where('sale.date >= :startDate', { startDate })
      .groupBy('sale.productId')
      .addGroupBy('product.name')
      .addGroupBy('product.sellPrice')
      .getRawMany();

    res.json({ sales_data: salesData });
  } catch (error) {
    console.error('Sales report error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get profits report
router.get('/profits', isAuthenticated, requirePermission('view_profit_reports'), async (req: Request, res: Response) => {
  try {
    const currentYear = new Date().getFullYear();
    const saleRepo = AppDataSource.getRepository(Sale);

    // Monthly profits (PostgreSQL syntax)
    const monthlyData = await saleRepo
      .createQueryBuilder('sale')
      .select("EXTRACT(MONTH FROM sale.date)::INTEGER", 'month')
      .addSelect('SUM(sale.profit)', 'profit')
      .where("EXTRACT(YEAR FROM sale.date) = :year", { year: currentYear })
      .groupBy('month')
      .getRawMany();

    // Format monthly data
    const profits = new Array(12).fill(0);
    monthlyData.forEach((data: any) => {
      profits[data.month - 1] = parseFloat(data.profit) || 0;
    });

    // Top products (PostgreSQL syntax)
    const topProducts = await saleRepo
      .createQueryBuilder('sale')
      .select('product.name', 'name')
      .addSelect('SUM(sale.quantitySold)', 'total_sold')
      .addSelect('SUM(sale.profit)', 'total_profit')
      .leftJoin('sale.product', 'product')
      .where("EXTRACT(YEAR FROM sale.date) = :year", { year: currentYear })
      .groupBy('product.name')
      .orderBy('SUM(sale.profit)', 'DESC')
      .limit(10)
      .getRawMany();

    res.json({
      year: currentYear,
      profits,
      top_products: topProducts
    });
  } catch (error) {
    console.error('Profits report error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;

