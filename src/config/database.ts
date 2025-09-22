/**
 * Database configuration and connection with performance optimizations
 */

import { PrismaClient } from '@prisma/client';
import config from './environment';

// Initialize Prisma client with optimizations
export const prisma = new PrismaClient({
    log: config.isDevelopment ? ['query', 'info', 'warn', 'error'] : ['warn', 'error'],

    datasources: {
        db: {
            url: process.env.DATABASE_URL,
        },
    },

    // Production optimizations
    ...(process.env.NODE_ENV === 'production' && {
        errorFormat: 'minimal',
    }),
});

// Error handling
prisma.$on('error', (e: any) => {
    console.error('Prisma error:', e);
});

// Query performance monitoring
if (process.env.LOG_QUERIES === 'true') {
    prisma.$on('query', (e: any) => {
        if (e.duration > 1000) { // Log slow queries > 1s
            console.warn('Slow query detected:', {
                query: e.query,
                params: e.params,
                duration: e.duration,
            });
        }
    });
}

// Database connection management
export class DatabaseManager {
    private static instance: DatabaseManager;
    private isConnected = false;

    private constructor() {
        this.configureConnectionPool();
    }

    private configureConnectionPool(): void {
        if (process.env.NODE_ENV === 'production') {
            // Connection pool is configured via DATABASE_URL parameters
            // Example: postgresql://user:password@host:port/db?connection_limit=20&pool_timeout=20
            console.log('Database connection pool configured for production');
        }
    }

    static getInstance(): DatabaseManager {
        if (!DatabaseManager.instance) {
            DatabaseManager.instance = new DatabaseManager();
        }
        return DatabaseManager.instance;
    }

    async connect(): Promise<void> {
        if (this.isConnected) {
            return;
        }

        try {
            await prisma.$connect();
            this.isConnected = true;
            console.log('--> Database connected successfully');
        } catch (error) {
            console.error('--> Database connection failed:', error);
            throw error;
        }
    }

    async disconnect(): Promise<void> {
        if (!this.isConnected) {
            return;
        }

        try {
            await prisma.$disconnect();
            this.isConnected = false;
            console.log('--> Database disconnected successfully');
        } catch (error) {
            console.error('--> Database disconnection failed:', error);
            throw error;
        }
    }

    async healthCheck(): Promise<boolean> {
        try {
            await prisma.$queryRaw`SELECT 1`;
            return true;
        } catch (error) {
            console.error('Database health check failed:', error);
            return false;
        }
    }

    getClient(): PrismaClient {
        return prisma;
    }

    isConnectionActive(): boolean {
        return this.isConnected;
    }
}

export const dbManager = DatabaseManager.getInstance();
export default dbManager;