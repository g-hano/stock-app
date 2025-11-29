import 'reflect-metadata';
import { AppDataSource } from './src/config/database';
import bcrypt from 'bcryptjs';

async function cleanDatabase() {
    console.log('🧹 Starting database cleanup...');

    try {
        // Initialize database connection
        await AppDataSource.initialize();
        console.log('✅ Database connected');

        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            // Helper function to safely delete from table
            const safeDelete = async (tableName: string) => {
                try {
                    const result = await queryRunner.query(
                        `SELECT EXISTS (
                            SELECT FROM information_schema.tables 
                            WHERE table_schema = 'public' 
                            AND table_name = $1
                        )`,
                        [tableName]
                    );
                    
                    if (result[0].exists) {
                        await queryRunner.query(`DELETE FROM ${tableName}`);
                        console.log(`✅ Deleted all records from ${tableName}`);
                    } else {
                        console.log(`⏭️  Skipped ${tableName} (table doesn't exist)`);
                    }
                } catch (err) {
                    console.log(`⚠️  Could not delete from ${tableName}: ${err.message}`);
                }
            };

            // Delete in proper order (respecting foreign keys)
            await safeDelete('sales');
            await safeDelete('user_permissions');
            await safeDelete('notification_logs');
            await safeDelete('system_logs');
            await safeDelete('settings');
            await safeDelete('products');
            await safeDelete('users');

            // Create super admin with admin/admin credentials
            const adminPasswordHash = await bcrypt.hash('admin', 10);
            
            // Check if users table exists
            const tableExists = await queryRunner.query(
                `SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'users'
                )`
            );

            if (tableExists[0].exists) {
                await queryRunner.query(
                    `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)`,
                    ['admin', adminPasswordHash, 'super_admin']
                );
                console.log('✅ Created super admin user (username: admin, password: admin)');
            } else {
                console.log('⚠️  Users table does not exist. Please run migrations first.');
            }

            // Commit transaction
            await queryRunner.commitTransaction();
            console.log('🎉 Database cleanup completed successfully!');
        } catch (error) {
            // Rollback transaction on error
            await queryRunner.rollbackTransaction();
            console.error('❌ Error during cleanup, transaction rolled back:', error);
            throw error;
        } finally {
            await queryRunner.release();
        }

        await AppDataSource.destroy();
        process.exit(0);
    } catch (error) {
        console.error('❌ Failed to clean database:', error);
        process.exit(1);
    }
}

cleanDatabase();

