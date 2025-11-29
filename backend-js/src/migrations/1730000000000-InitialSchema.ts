import { MigrationInterface, QueryRunner, Table, TableForeignKey } from "typeorm";

export class InitialSchema1730000000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create users table
        await queryRunner.createTable(
            new Table({
                name: "users",
                columns: [
                    {
                        name: "user_id",
                        type: "serial",
                        isPrimary: true
                    },
                    {
                        name: "username",
                        type: "varchar",
                        length: "50",
                        isUnique: true,
                        isNullable: false
                    },
                    {
                        name: "password_hash",
                        type: "varchar",
                        length: "255",
                        isNullable: false
                    },
                    {
                        name: "role",
                        type: "varchar",
                        length: "20",
                        default: "'user'"
                    },
                    {
                        name: "created_at",
                        type: "timestamp",
                        default: "CURRENT_TIMESTAMP"
                    }
                ]
            }),
            true
        );

        // Create products table
        await queryRunner.createTable(
            new Table({
                name: "products",
                columns: [
                    {
                        name: "product_id",
                        type: "serial",
                        isPrimary: true
                    },
                    {
                        name: "name",
                        type: "varchar",
                        length: "100",
                        isNullable: false
                    },
                    {
                        name: "quantity",
                        type: "int",
                        isNullable: false
                    },
                    {
                        name: "buy_price",
                        type: "decimal",
                        precision: 10,
                        scale: 2,
                        isNullable: false
                    },
                    {
                        name: "sell_price",
                        type: "decimal",
                        precision: 10,
                        scale: 2,
                        isNullable: false
                    },
                    {
                        name: "last_updated",
                        type: "timestamp",
                        default: "CURRENT_TIMESTAMP"
                    }
                ]
            }),
            true
        );

        // Create sales table
        await queryRunner.createTable(
            new Table({
                name: "sales",
                columns: [
                    {
                        name: "sale_id",
                        type: "serial",
                        isPrimary: true
                    },
                    {
                        name: "product_id",
                        type: "int",
                        isNullable: false
                    },
                    {
                        name: "quantity_sold",
                        type: "int",
                        isNullable: false
                    },
                    {
                        name: "profit",
                        type: "decimal",
                        precision: 10,
                        scale: 2,
                        isNullable: false
                    },
                    {
                        name: "date",
                        type: "date",
                        isNullable: false
                    }
                ]
            }),
            true
        );

        // Create permissions table
        await queryRunner.createTable(
            new Table({
                name: "permissions",
                columns: [
                    {
                        name: "permission_id",
                        type: "serial",
                        isPrimary: true
                    },
                    {
                        name: "name",
                        type: "varchar",
                        length: "50",
                        isUnique: true,
                        isNullable: false
                    },
                    {
                        name: "description",
                        type: "text",
                        isNullable: true
                    }
                ]
            }),
            true
        );

        // Create user_permissions table
        await queryRunner.createTable(
            new Table({
                name: "user_permissions",
                columns: [
                    {
                        name: "user_id",
                        type: "int",
                        isPrimary: true
                    },
                    {
                        name: "permission_id",
                        type: "int",
                        isPrimary: true
                    }
                ]
            }),
            true
        );

        // Create system_logs table
        await queryRunner.createTable(
            new Table({
                name: "system_logs",
                columns: [
                    {
                        name: "log_id",
                        type: "serial",
                        isPrimary: true
                    },
                    {
                        name: "level",
                        type: "varchar",
                        length: "20",
                        isNullable: false
                    },
                    {
                        name: "category",
                        type: "varchar",
                        length: "50",
                        isNullable: false
                    },
                    {
                        name: "action",
                        type: "varchar",
                        length: "50",
                        isNullable: false
                    },
                    {
                        name: "message",
                        type: "text",
                        isNullable: false
                    },
                    {
                        name: "user_id",
                        type: "int",
                        isNullable: true
                    },
                    {
                        name: "timestamp",
                        type: "timestamp",
                        default: "CURRENT_TIMESTAMP"
                    }
                ]
            }),
            true
        );

        // Create notification_log table
        await queryRunner.createTable(
            new Table({
                name: "notification_log",
                columns: [
                    {
                        name: "notification_id",
                        type: "serial",
                        isPrimary: true
                    },
                    {
                        name: "product_id",
                        type: "int",
                        isNullable: false
                    },
                    {
                        name: "message",
                        type: "text",
                        isNullable: false
                    },
                    {
                        name: "notification_date",
                        type: "timestamp",
                        default: "CURRENT_TIMESTAMP"
                    }
                ]
            }),
            true
        );

        // Create foreign keys (with existence checks to make migration idempotent)
        const salesTable = await queryRunner.getTable("sales");
        if (salesTable && !salesTable.foreignKeys.find(fk => fk.columnNames.indexOf("product_id") !== -1)) {
            await queryRunner.createForeignKey(
                "sales",
                new TableForeignKey({
                    columnNames: ["product_id"],
                    referencedColumnNames: ["product_id"],
                    referencedTableName: "products",
                    onDelete: "CASCADE"
                })
            );
        }

        const userPermissionsTable = await queryRunner.getTable("user_permissions");
        if (userPermissionsTable) {
            if (!userPermissionsTable.foreignKeys.find(fk => fk.columnNames.indexOf("user_id") !== -1)) {
                await queryRunner.createForeignKey(
                    "user_permissions",
                    new TableForeignKey({
                        columnNames: ["user_id"],
                        referencedColumnNames: ["user_id"],
                        referencedTableName: "users",
                        onDelete: "CASCADE"
                    })
                );
            }

            if (!userPermissionsTable.foreignKeys.find(fk => fk.columnNames.indexOf("permission_id") !== -1)) {
                await queryRunner.createForeignKey(
                    "user_permissions",
                    new TableForeignKey({
                        columnNames: ["permission_id"],
                        referencedColumnNames: ["permission_id"],
                        referencedTableName: "permissions",
                        onDelete: "CASCADE"
                    })
                );
            }
        }

        const notificationLogTable = await queryRunner.getTable("notification_log");
        if (notificationLogTable && !notificationLogTable.foreignKeys.find(fk => fk.columnNames.indexOf("product_id") !== -1)) {
            await queryRunner.createForeignKey(
                "notification_log",
                new TableForeignKey({
                    columnNames: ["product_id"],
                    referencedColumnNames: ["product_id"],
                    referencedTableName: "products",
                    onDelete: "CASCADE"
                })
            );
        }

        const systemLogsTable = await queryRunner.getTable("system_logs");
        if (systemLogsTable && !systemLogsTable.foreignKeys.find(fk => fk.columnNames.indexOf("user_id") !== -1)) {
            await queryRunner.createForeignKey(
                "system_logs",
                new TableForeignKey({
                    columnNames: ["user_id"],
                    referencedColumnNames: ["user_id"],
                    referencedTableName: "users",
                    onDelete: "SET NULL"
                })
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop tables in reverse order
        await queryRunner.dropTable("notification_log");
        await queryRunner.dropTable("system_logs");
        await queryRunner.dropTable("user_permissions");
        await queryRunner.dropTable("permissions");
        await queryRunner.dropTable("sales");
        await queryRunner.dropTable("products");
        await queryRunner.dropTable("users");
    }
}

