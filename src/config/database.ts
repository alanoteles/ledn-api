/**
 * Database configuration and connection
 */

import { PrismaClient } from '@prisma/client';
import config from './environment';

// Initialize Prisma client
export const prisma = new PrismaClient({
    log: config.isDevelopment ? ['query', 'info', 'warn', 'error'] : ['error'],
});

// Database connection management
export class DatabaseManager {
    private static instance: DatabaseManager;
    private isConnected = false;

    private constructor() {}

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
        } catch {
            return false;
        }
    }
}

export default DatabaseManager.getInstance();