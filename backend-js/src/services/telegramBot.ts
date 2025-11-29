import { Telegraf, Context } from 'telegraf';
import { AppDataSource } from '../config/database';
import { Product } from '../entities/Product';
import { Sale } from '../entities/Sale';
import { logEvent } from '../utils/logger';
import { checkAndNotifyLowStock } from '../utils/notifications';
import { generateSalesPDF, generateProfitPDF } from '../utils/pdfGenerator';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "8347088317:AAFiRSNss_BBoW7aIQjUKwqxCl10nI16uMo";

// Initialize bot with better configuration for network issues
const bot = new Telegraf(TELEGRAM_BOT_TOKEN, {
  telegram: {
    apiRoot: process.env.TELEGRAM_API_ROOT || 'https://api.telegram.org',
    agent: undefined, // Can be configured for proxy support if needed
    webhookReply: false,
  },
  handlerTimeout: 90000, // 90 seconds timeout
});

// Helper function to send message
async function sendMessage(chatId: number, message: string): Promise<void> {
  try {
    await bot.telegram.sendMessage(chatId, message, { parse_mode: 'HTML' });
  } catch (error: any) {
    console.error('Error sending Telegram message:', error);
    await logEvent('ERROR', 'TELEGRAM_BOT', 'SEND_MESSAGE', `Failed to send message: ${error.message}`);
  }
}

// Helper function to send document
async function sendDocument(chatId: number, document: Buffer, filename: string, caption?: string): Promise<void> {
  try {
    await bot.telegram.sendDocument(chatId, {
      source: document,
      filename: filename
    }, { caption });
  } catch (error: any) {
    console.error('Error sending Telegram document:', error);
    await logEvent('ERROR', 'TELEGRAM_BOT', 'SEND_DOCUMENT', `Failed to send document: ${error.message}`);
  }
}

// Command: /add <product name> <quantity> <buy price> <sell price>
bot.command('add', async (ctx: Context) => {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const args = ctx.message && 'text' in ctx.message 
      ? ctx.message.text.split(' ').slice(1) 
      : [];

    if (args.length < 4) {
      await sendMessage(chatId, 
        '❌ <b>Invalid format!</b>\n\n' +
        'Usage: <code>/add &lt;product name&gt; &lt;quantity&gt; &lt;buy price&gt; &lt;sell price&gt;</code>\n\n' +
        'Example: <code>/add Laptop 5 1000 1500</code>'
      );
      return;
    }

    // Parse product name (may contain spaces, so take all args except last 3)
    const productName = args.slice(0, -3).join(' ');
    const quantity = parseInt(args[args.length - 3]);
    const buyPrice = parseFloat(args[args.length - 2]);
    const sellPrice = parseFloat(args[args.length - 1]);

    if (isNaN(quantity) || isNaN(buyPrice) || isNaN(sellPrice) || quantity <= 0 || buyPrice < 0 || sellPrice < 0) {
      await sendMessage(chatId, '❌ Invalid numbers! Quantity must be positive, prices must be non-negative.');
      return;
    }

    const productRepo = AppDataSource.getRepository(Product);
    let product = await productRepo.findOne({ where: { name: productName } });
    let message: string;

    if (product) {
      // Update existing product
      product.quantity += quantity;
      product.buyPrice = buyPrice;
      product.sellPrice = sellPrice;
      product.lastUpdated = new Date();
      message = `✅ Updated product: <b>${productName}</b>\n📦 New quantity: <b>${product.quantity}</b>\n💰 Buy price: <b>$${buyPrice}</b>\n💵 Sell price: <b>$${sellPrice}</b>`;
    } else {
      // Create new product
      product = productRepo.create({
        name: productName,
        quantity,
        buyPrice,
        sellPrice,
        lastUpdated: new Date()
      });
      message = `✅ Added new product: <b>${productName}</b>\n📦 Quantity: <b>${quantity}</b>\n💰 Buy price: <b>$${buyPrice}</b>\n💵 Sell price: <b>$${sellPrice}</b>`;
    }

    await productRepo.save(product);
    await logEvent('INFO', 'PRODUCT', 'CREATE/UPDATE', 
      `Product ${productName} added/updated via Telegram`, null);
    
    // Check for low stock
    await checkAndNotifyLowStock(product.productId);

    await sendMessage(chatId, message);
  } catch (error: any) {
    console.error('Add product error:', error);
    await sendMessage(ctx.chat?.id || 0, '❌ Error adding product. Please try again.');
    await logEvent('ERROR', 'TELEGRAM_BOT', 'ADD_PRODUCT', error.message);
  }
});

// Command: /sell <product name> <quantity>
bot.command('sell', async (ctx: Context) => {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const args = ctx.message && 'text' in ctx.message 
      ? ctx.message.text.split(' ').slice(1) 
      : [];

    if (args.length < 2) {
      await sendMessage(chatId, 
        '❌ <b>Invalid format!</b>\n\n' +
        'Usage: <code>/sell &lt;product name&gt; &lt;quantity&gt;</code>\n\n' +
        'Example: <code>/sell Laptop 2</code>'
      );
      return;
    }

    // Parse product name (may contain spaces, so take all args except last)
    const productName = args.slice(0, -1).join(' ');
    const quantitySold = parseInt(args[args.length - 1]);

    if (isNaN(quantitySold) || quantitySold <= 0) {
      await sendMessage(chatId, '❌ Invalid quantity! Must be a positive number.');
      return;
    }

    const productRepo = AppDataSource.getRepository(Product);
    const saleRepo = AppDataSource.getRepository(Sale);
    
    const product = await productRepo.findOne({ where: { name: productName } });
    
    if (!product) {
      await sendMessage(chatId, `❌ Product <b>${productName}</b> not found!`);
      return;
    }

    if (product.quantity < quantitySold) {
      await sendMessage(chatId, 
        `❌ Insufficient stock!\n\n` +
        `📦 Available: <b>${product.quantity}</b>\n` +
        `🛒 Requested: <b>${quantitySold}</b>`
      );
      return;
    }

    // Calculate profit
    const sellPrice = Number(product.sellPrice) || 0;
    const buyPrice = Number(product.buyPrice) || 0;
    const profit = (sellPrice - buyPrice) * quantitySold;

    // Create sale record
    const sale = saleRepo.create({
      productId: product.productId,
      quantitySold,
      profit,
      date: new Date()
    });
    await saleRepo.save(sale);

    // Update product quantity
    product.quantity -= quantitySold;
    product.lastUpdated = new Date();
    await productRepo.save(product);

    await logEvent('INFO', 'SALE', 'CREATE',
      `Sold ${quantitySold} units of ${product.name} via Telegram. Profit: $${profit.toFixed(2)}`, null);

    // Check for low stock
    await checkAndNotifyLowStock(product.productId);

    const totalRevenue = sellPrice * quantitySold;
    await sendMessage(chatId,
      `✅ <b>Sale recorded!</b>\n\n` +
      `📦 Product: <b>${product.name}</b>\n` +
      `🛒 Quantity sold: <b>${quantitySold}</b>\n` +
      `💰 Revenue: <b>$${totalRevenue.toFixed(2)}</b>\n` +
      `💵 Profit: <b>$${profit.toFixed(2)}</b>\n` +
      `📊 Remaining stock: <b>${product.quantity}</b>`
    );
  } catch (error: any) {
    console.error('Sell product error:', error);
    await sendMessage(ctx.chat?.id || 0, '❌ Error recording sale. Please try again.');
    await logEvent('ERROR', 'TELEGRAM_BOT', 'SELL_PRODUCT', error.message);
  }
});

// Command: /list - Show all products and quantities
bot.command('list', async (ctx: Context) => {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const productRepo = AppDataSource.getRepository(Product);
    const products = await productRepo.find({ order: { name: 'ASC' } });

    if (products.length === 0) {
      await sendMessage(chatId, '📦 No products found in inventory.');
      return;
    }

    let message = '<b>📦 INVENTORY LIST</b>\n\n';
    
    for (const product of products) {
      const buyPrice = Number(product.buyPrice).toFixed(2);
      const sellPrice = Number(product.sellPrice).toFixed(2);
      const emoji = product.quantity === 0 ? '🚨' : product.quantity < 3 ? '⚠️' : '✅';
      
      message += `${emoji} <b>${product.name}</b>\n`;
      message += `   📊 Quantity: <b>${product.quantity}</b>\n`;
      message += `   💰 Buy: <b>$${buyPrice}</b> | 💵 Sell: <b>$${sellPrice}</b>\n\n`;
    }

    // Split message if too long (Telegram limit is 4096 characters)
    if (message.length > 4000) {
      const chunks = [];
      let currentChunk = '<b>📦 INVENTORY LIST</b>\n\n';
      
      for (const product of products) {
        const buyPrice = Number(product.buyPrice).toFixed(2);
        const sellPrice = Number(product.sellPrice).toFixed(2);
        const emoji = product.quantity === 0 ? '🚨' : product.quantity < 3 ? '⚠️' : '✅';
        const productText = `${emoji} <b>${product.name}</b>\n   📊 Quantity: <b>${product.quantity}</b>\n   💰 Buy: <b>$${buyPrice}</b> | 💵 Sell: <b>$${sellPrice}</b>\n\n`;
        
        if ((currentChunk + productText).length > 4000) {
          chunks.push(currentChunk);
          currentChunk = productText;
        } else {
          currentChunk += productText;
        }
      }
      
      if (currentChunk) chunks.push(currentChunk);
      
      for (const chunk of chunks) {
        await sendMessage(chatId, chunk);
      }
    } else {
      await sendMessage(chatId, message);
    }

    await logEvent('INFO', 'TELEGRAM_BOT', 'LIST_PRODUCTS', 'Product list viewed via Telegram', null);
  } catch (error: any) {
    console.error('List products error:', error);
    await sendMessage(ctx.chat?.id || 0, '❌ Error retrieving product list.');
    await logEvent('ERROR', 'TELEGRAM_BOT', 'LIST_PRODUCTS', error.message);
  }
});

// Command: /lowstock - Show low stock items
bot.command('lowstock', async (ctx: Context) => {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const productRepo = AppDataSource.getRepository(Product);
    
    // Get products with quantity < 5 (low stock threshold)
    const lowStockProducts = await productRepo
      .createQueryBuilder('product')
      .where('product.quantity < 5')
      .orderBy('product.quantity', 'ASC')
      .getMany();

    if (lowStockProducts.length === 0) {
      await sendMessage(chatId, '✅ No low stock items! All products are well stocked.');
      return;
    }

    let message = '<b>⚠️ LOW STOCK ITEMS</b>\n\n';
    
    for (const product of lowStockProducts) {
      const emoji = product.quantity === 0 ? '🚨' : '⚠️';
      const status = product.quantity === 0 ? 'OUT OF STOCK' : `Only ${product.quantity} left`;
      
      message += `${emoji} <b>${product.name}</b>\n`;
      message += `   📊 ${status}\n`;
      message += `   💰 Buy: <b>$${Number(product.buyPrice).toFixed(2)}</b> | 💵 Sell: <b>$${Number(product.sellPrice).toFixed(2)}</b>\n\n`;
    }

    await sendMessage(chatId, message);
    await logEvent('INFO', 'TELEGRAM_BOT', 'LOW_STOCK', 'Low stock items viewed via Telegram', null);
  } catch (error: any) {
    console.error('Low stock error:', error);
    await sendMessage(ctx.chat?.id || 0, '❌ Error retrieving low stock items.');
    await logEvent('ERROR', 'TELEGRAM_BOT', 'LOW_STOCK', error.message);
  }
});

// Command: /salespdf - Generate and send sales PDF
bot.command('salespdf', async (ctx: Context) => {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    // Get period from command args (default to 'month')
    const args = ctx.message && 'text' in ctx.message 
      ? ctx.message.text.split(' ').slice(1) 
      : [];
    const period = args[0] || 'month';

    if (!['day', 'week', 'month', 'year'].includes(period)) {
      await sendMessage(chatId, 
        '❌ Invalid period! Use: <code>day</code>, <code>week</code>, <code>month</code>, or <code>year</code>\n\n' +
        'Example: <code>/salespdf month</code>'
      );
      return;
    }

    await sendMessage(chatId, '⏳ Generating sales report PDF...');

    const pdfBuffer = await generateSalesPDF(period);
    const filename = `sales_report_${period}_${new Date().toISOString().split('T')[0]}.pdf`;

    await sendDocument(chatId, pdfBuffer, filename, `📊 Sales Report (${period})`);
    
    await logEvent('INFO', 'TELEGRAM_BOT', 'SALES_PDF', `Sales PDF generated via Telegram for period: ${period}`, null);
  } catch (error: any) {
    console.error('Sales PDF error:', error);
    await sendMessage(ctx.chat?.id || 0, '❌ Error generating sales PDF. Please try again.');
    await logEvent('ERROR', 'TELEGRAM_BOT', 'SALES_PDF', error.message);
  }
});

// Command: /profitpdf - Generate and send profit PDF
bot.command('profitpdf', async (ctx: Context) => {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    await sendMessage(chatId, '⏳ Generating profit report PDF...');

    const pdfBuffer = await generateProfitPDF();
    const filename = `profit_report_${new Date().toISOString().split('T')[0]}.pdf`;

    await sendDocument(chatId, pdfBuffer, filename, '📊 Profit Report');
    
    await logEvent('INFO', 'TELEGRAM_BOT', 'PROFIT_PDF', 'Profit PDF generated via Telegram', null);
  } catch (error: any) {
    console.error('Profit PDF error:', error);
    await sendMessage(ctx.chat?.id || 0, '❌ Error generating profit PDF. Please try again.');
    await logEvent('ERROR', 'TELEGRAM_BOT', 'PROFIT_PDF', error.message);
  }
});

// Command: /help - Show available commands
bot.command('help', async (ctx: Context) => {
  const chatId = ctx.chat?.id;
  if (!chatId) return;

  const helpMessage = 
    '<b>📱 TELEGRAM BOT COMMANDS</b>\n\n' +
    '<code>/add &lt;name&gt; &lt;qty&gt; &lt;buy&gt; &lt;sell&gt;</code>\n' +
    'Add or update a product\n\n' +
    '<code>/sell &lt;name&gt; &lt;qty&gt;</code>\n' +
    'Record a sale\n\n' +
    '<code>/list</code>\n' +
    'Show all products and quantities\n\n' +
    '<code>/lowstock</code>\n' +
    'Show low stock items\n\n' +
    '<code>/salespdf [period]</code>\n' +
    'Generate sales PDF (day/week/month/year)\n\n' +
    '<code>/profitpdf</code>\n' +
    'Generate profit PDF\n\n' +
    '<code>/help</code>\n' +
    'Show this help message';

  await sendMessage(chatId, helpMessage);
});

// Error handler
bot.catch((err: any, ctx: Context) => {
  console.error('Telegram bot error:', err);
  logEvent('ERROR', 'TELEGRAM_BOT', 'BOT_ERROR', err.message);
});

// Initialize bot with retry logic
export async function startTelegramBot(): Promise<void> {
  const maxRetries = 3;
  const retryDelay = 5000; // 5 seconds
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🤖 Starting Telegram bot... (Attempt ${attempt}/${maxRetries})`);
      
      // First, test the bot token by getting bot info
      console.log('   📡 Testing connection to Telegram API...');
      const botInfo = await bot.telegram.getMe();
      console.log(`   ✅ Connected! Bot username: @${botInfo.username}`);
      
      // Start polling
      console.log('   🔄 Starting polling...');
      await bot.launch({
        dropPendingUpdates: true, // Drop pending updates on restart
      });
      
      console.log('✅ Telegram bot started successfully!');
      console.log(`   📱 Bot: @${botInfo.username}`);
      console.log(`   🆔 Bot ID: ${botInfo.id}\n`);
      
      await logEvent('INFO', 'SYSTEM', 'TELEGRAM_BOT', 'Telegram bot started', null);
      
      // Enable graceful stop
      process.once('SIGINT', () => bot.stop('SIGINT'));
      process.once('SIGTERM', () => bot.stop('SIGTERM'));
      
      return; // Success, exit the retry loop
      
    } catch (error: any) {
      const isLastAttempt = attempt === maxRetries;
      
      console.error(`❌ Failed to start Telegram bot (Attempt ${attempt}/${maxRetries}):`, error.message);
      
      // Provide specific error messages based on error type
      if (error.message.includes('ECONNRESET') || error.message.includes('ECONNREFUSED')) {
        console.error('   ⚠️  Network error: Cannot connect to Telegram API');
        console.error('   💡 Possible solutions:');
        console.error('      1. Check your internet connection');
        console.error('      2. Verify firewall/antivirus settings');
        console.error('      3. If in a restricted region, consider using a VPN or proxy');
        console.error('      4. Check if api.telegram.org is accessible from your network');
      } else if (error.message.includes('401')) {
        console.error('   ⚠️  Invalid bot token');
        console.error('   💡 Get a valid token from @BotFather on Telegram');
      }
      
      await logEvent('ERROR', 'SYSTEM', 'TELEGRAM_BOT', 
        `Failed to start (Attempt ${attempt}/${maxRetries}): ${error.message}`, null);
      
      if (!isLastAttempt) {
        console.log(`   ⏳ Retrying in ${retryDelay/1000} seconds...\n`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        console.error('\n❌ All Telegram bot connection attempts failed');
        console.error('⚠️  The server will continue running without Telegram bot functionality\n');
        throw error; // Throw on last attempt so the catch in server.ts handles it
      }
    }
  }
}

export function stopTelegramBot(): void {
  bot.stop();
}



