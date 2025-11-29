import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class AddSettings1730000002000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create settings table
        const settingsTable = await queryRunner.getTable("settings");
        if (!settingsTable) {
            await queryRunner.createTable(
                new Table({
                    name: "settings",
                    columns: [
                        {
                            name: "setting_id",
                            type: "serial",
                            isPrimary: true
                        },
                        {
                            name: "key",
                            type: "varchar",
                            length: "50",
                            isUnique: true,
                            isNullable: false
                        },
                        {
                            name: "value",
                            type: "text",
                            isNullable: false
                        },
                        {
                            name: "description",
                            type: "text",
                            isNullable: true
                        },
                        {
                            name: "updated_at",
                            type: "timestamp",
                            default: "CURRENT_TIMESTAMP"
                        }
                    ]
                }),
                true
            );
        }

        // Insert default settings
        await queryRunner.query(
            `INSERT INTO settings (key, value, description) VALUES ($1, $2, $3) ON CONFLICT (key) DO NOTHING`,
            ['low_stock_threshold', '3', 'Minimum stock level before low stock notification is triggered']
        );

        console.log('✅ Created settings table and added default values');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable("settings");
    }
}





