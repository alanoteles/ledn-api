/**
 * Jest global setup
 */

import { PrismaClient } from '@prisma/client';

export default async (): Promise<void> => {
    console.log('🧪 Setting up global test environment...');

    try {
        // 1. Ensure test environment
        process.env.NODE_ENV = 'test';

        // 2. Load test environment variables
        require('dotenv').config({ path: '.env.test' });

        // 3. Verify database connectivity using Prisma
        await verifyDatabaseConnection();

        console.log('✅ Global test environment setup completed');
    } catch (error) {
        console.error('❌ Global setup failed:', error);
        throw error; // Fail fast if setup fails
    }
};

/**
 * Verify that we can connect to the database server using Prisma
 */
async function verifyDatabaseConnection(): Promise<void> {
    console.log('🔍 Verifying database connection...');

    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('DATABASE_URL not found in test environment');
    }

    // Create a temporary Prisma client to test connection
    const tempPrisma = new PrismaClient({
        datasources: {
            db: {
                url: databaseUrl,
            },
        },
    });

    try {
        // Test connection to database server
        await tempPrisma.$connect();

        // Try a simple query
        await tempPrisma.$queryRaw`SELECT 1 as test`;

        console.log('✅ Database connection verified');
    } catch (error: any) {
        console.error('❌ Database connection failed');

        if (error.code === 'P1001') {
            console.error('Cannot reach database server. Make sure PostgreSQL is running: npm run docker:up');
        } else if (error.code === 'P1003') {
            console.error('Database does not exist. This might be expected for test setup.');
        } else {
            console.error('Database error:', error.message);
        }

        throw new Error(`Database connection failed: ${error.message}`);
    } finally {
        // Always disconnect the temporary client
        await tempPrisma.$disconnect();
    }
}