import { AppDataSource } from '../config/database';
import { Product } from '../entities/Product';
import { NotificationLog } from '../entities/NotificationLog';
import { Settings } from '../entities/Settings';
import { logEvent } from './logger';
import axios from 'axios';

// Telegram configuration
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "8347088317:AAFiRSNss_BBoW7aIQjUKwqxCl10nI16uMo";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "-4929057903";

// Send message to Telegram
async function sendTelegramMessage(message: string): Promise<boolean> {
  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const response = await axios.post(url, {
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'HTML'
    });

    if (response.data.ok) {
      await logEvent('INFO', 'SYSTEM', 'TELEGRAM_NOTIFICATION', 'Telegram message sent successfully');
      return true;
    } else {
      await logEvent('ERROR', 'SYSTEM', 'TELEGRAM_NOTIFICATION', `Failed to send Telegram message: ${JSON.stringify(response.data)}`);
      return false;
    }
  } catch (error: any) {
    await logEvent('ERROR', 'SYSTEM', 'TELEGRAM_NOTIFICATION', `Error sending Telegram message: ${error.message}`);
    return false;
  }
}

// Get low stock threshold from settings
async function getLowStockThreshold(): Promise<number> {
  try {
    const settingsRepo = AppDataSource.getRepository(Settings);
    const setting = await settingsRepo.findOne({ where: { key: 'low_stock_threshold' } });
    return setting ? parseInt(setting.value) : 3; // Default to 3 if not found
  } catch (error) {
    console.error('Error getting low stock threshold:', error);
    return 3; // Default to 3 on error
  }
}

// Check for low stock and create notifications
// If productId is provided, only check that specific product
export async function checkAndNotifyLowStock(productId?: number): Promise<void> {
  try {
    const productRepo = AppDataSource.getRepository(Product);
    const notificationRepo = AppDataSource.getRepository(NotificationLog);
    
    const threshold = await getLowStockThreshold();

    // If specific product ID provided, only check that product
    let lowStockProducts: Product[];
    if (productId) {
      const product = await productRepo.findOne({ where: { productId } });
      lowStockProducts = product && product.quantity <= threshold ? [product] : [];
    } else {
      // Otherwise check all products below threshold
      lowStockProducts = await productRepo
        .createQueryBuilder('product')
        .where('product.quantity <= :threshold', { threshold })
        .getMany();
    }

    for (const product of lowStockProducts) {
      // Always send notification for products below threshold
      // This ensures you get notified every time stock decreases
      {
        const message = product.quantity === 0 
          ? `OUT OF STOCK: ${product.name} is now out of stock!`
          : `Low stock alert: ${product.name} has only ${product.quantity} units left`;
        
        const notification = notificationRepo.create({
          productId: product.productId,
          message,
          notificationDate: new Date()
        });
        await notificationRepo.save(notification);

        await logEvent('WARNING', 'INVENTORY', product.quantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK', message);
        
        // Send Telegram notification with appropriate emoji
        const emoji = product.quantity === 0 ? '🚨' : '🔔';
        const status = product.quantity === 0 ? 'OUT OF STOCK' : 'Low Stock Alert';
        const telegramMessage = `${emoji} <b>${status}</b>\n\n📦 Product: ${product.name}\n📊 Quantity: ${product.quantity} units\n⚠️ ${product.quantity === 0 ? 'URGENT - Restock immediately!' : 'Action required!'}`;
        await sendTelegramMessage(telegramMessage);
      }
    }
  } catch (error) {
    console.error('Error checking low stock:', error);
  }
}

