import { MigrationInterface, QueryRunner } from "typeorm";
import bcrypt from 'bcryptjs';

export class SeedInitialData1730000001000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create default admin user
        const adminPasswordHash = await bcrypt.hash('admin', 10);
        await queryRunner.query(
            `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING`,
            ['admin', adminPasswordHash, 'super_admin']
        );

        // Insert default permissions
        const permissions = [
            ['view_dashboard', 'View main dashboard'],
            ['view_products', 'View product list'],
            ['add_products', 'Add new products'],
            ['edit_products', 'Edit existing products'],
            ['delete_products', 'Delete products'],
            ['make_sales', 'Process sales'],
            ['view_sales', 'View sales history'],
            ['view_sales_reports', 'View sales reports'],
            ['view_profit_reports', 'View profit reports'],
            ['export_reports', 'Export reports to PDF'],
            ['view_financial_data', 'View financial data and profits']
        ];

        for (const [name, description] of permissions) {
            await queryRunner.query(
                `INSERT INTO permissions (name, description) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING`,
                [name, description]
            );
        }

        console.log('✅ Seeded initial data: admin user and permissions');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM users WHERE username = 'admin'`);
        await queryRunner.query(`DELETE FROM permissions`);
    }
}

