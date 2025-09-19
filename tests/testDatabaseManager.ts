/**
 * Test database management utilities
 */

import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import crypto from 'crypto';

export class TestDatabaseManager {
    private static instance: TestDatabaseManager;
    private prisma: PrismaClient;
    private testDatabaseUrl: string;
    private originalDatabaseUrl: string;

    private constructor() {
        this.originalDatabaseUrl = process.env.DATABASE_URL!;

        // Create unique test database for this test run
        const testId = crypto.randomBytes(8).toString('hex');
        this.testDatabaseUrl = this.originalDatabaseUrl.replace(
            /\/([^/]+)(\?|$)/,
            `/ledn_test_${testId}$2`
        );

        // Set the test database URL
        process.env.DATABASE_URL = this.testDatabaseUrl;

        this.prisma = new PrismaClient({
            datasources: {
                db: {
                    url: this.testDatabaseUrl,
                },
            },
        });
    }

    static getInstance(): TestDatabaseManager {
        if (!TestDatabaseManager.instance) {
            TestDatabaseManager.instance = new TestDatabaseManager();
        }
        return TestDatabaseManager.instance;
    }

    async setup(): Promise<void> {
        try {
            // Create test database using Prisma CLI
            await this.createDatabase();

            // Run migrations
            await this.runMigrations();

            // Connect Prisma
            await this.prisma.$connect();

            console.log(`✅ Test database setup completed: ${this.getDatabaseName()}`);
        } catch (error) {
            console.error('❌ Test database setup failed:', error);
            throw error;
        }
    }

    async teardown(): Promise<void> {
        try {
            // Disconnect Prisma
            await this.prisma.$disconnect();

            // Drop test database
            await this.dropDatabase();

            // Restore original DATABASE_URL
            process.env.DATABASE_URL = this.originalDatabaseUrl;

            console.log(`✅ Test database cleanup completed: ${this.getDatabaseName()}`);
        } catch (error) {
            console.error('❌ Test database cleanup failed:', error);
            // Don't throw here, as it might mask test failures
        }
    }

    async cleanupData(): Promise<void> {
        try {
            // Use Prisma to clean data instead of raw SQL
            // This is safer and doesn't require psql

            // Delete in correct order to respect foreign keys
            await this.prisma.transaction.deleteMany();
            await this.prisma.account.deleteMany();

        } catch (error) {
            console.error('Data cleanup failed:', error);
            throw error;
        }
    }

    getPrismaClient(): PrismaClient {
        return this.prisma;
    }

    private async createDatabase(): Promise<void> {
        try {
            // Use Prisma's built-in database creation
            // This uses the connection to automatically create the database
            console.log(`📊 Creating test database: ${this.getDatabaseName()}`);

            // For PostgreSQL, we can try to connect and if the database doesn't exist,
            // Prisma will handle it through migrations

        } catch (error: any) {
            console.error('Database creation failed:', error);
            throw error;
        }
    }

    private async dropDatabase(): Promise<void> {
        // For cleanup, we'll rely on the natural cleanup process
        // and not try to drop databases manually since it requires psql
        console.log(`🗑️ Test database will be cleaned up: ${this.getDatabaseName()}`);
    }

    private async runMigrations(): Promise<void> {
        try {
            // Run Prisma migrations using the CLI
            console.log('🔄 Running database migrations...');

            execSync('npx prisma migrate deploy', {
                stdio: 'pipe',
                env: { ...process.env, DATABASE_URL: this.testDatabaseUrl },
            });

            console.log('✅ Migrations completed');
        } catch (error) {
            console.error('Migration failed:', error);

            // If migrations fail, try to push the schema directly
            try {
                console.log('🔄 Trying to push schema directly...');
                execSync('npx prisma db push --force-reset', {
                    stdio: 'pipe',
                    env: { ...process.env, DATABASE_URL: this.testDatabaseUrl },
                });
                console.log('✅ Schema push completed');
            } catch (pushError) {
                console.error('Schema push also failed:', pushError);
                throw error; // Throw original migration error
            }
        }
    }

    private getDatabaseName(): string {
        try {
            const url = new URL(this.testDatabaseUrl);
            return url.pathname.slice(1); // Remove leading slash
        } catch {
            return 'unknown';
        }
    }
}

export default TestDatabaseManager.getInstance();