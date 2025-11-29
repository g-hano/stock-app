import { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Product } from '../entities/Product';
import { Sale } from '../entities/Sale';
import { Permission } from '../entities/Permission';
import { UserPermission } from '../entities/UserPermission';
import { SystemLog } from '../entities/SystemLog';
import { NotificationLog } from '../entities/NotificationLog';
import { Settings } from '../entities/Settings';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'logistics_db',
  synchronize: process.env.NODE_ENV === 'development', // Auto-create tables in development
  logging: process.env.NODE_ENV === 'development',
  entities: [User, Product, Sale, Permission, UserPermission, SystemLog, NotificationLog, Settings],
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  subscribers: [],
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

export const initializeDatabase = async () => {
  try {
    await AppDataSource.initialize();
    console.log('✅ PostgreSQL database connected successfully');
    console.log(`📊 Database: ${AppDataSource.options.database}`);
    
    // Run migrations if any
    const migrations = AppDataSource.options.migrations;
    if (Array.isArray(migrations) && migrations.length > 0) {
      await AppDataSource.runMigrations();
      console.log('✅ Migrations executed successfully');
    }
  } catch (error) {
    console.error('❌ Error connecting to database:', error);
    throw error;
  }
};

