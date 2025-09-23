/**
 * Environment configuration and validation
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Load test environment if in test mode
if (process.env.NODE_ENV === 'test') {
    dotenv.config({ path: '.env.test' });
}

// Required environment variables
const requiredEnvVars = [
    'DATABASE_URL',
] as const;

// Configuration object
export const config = {
    // Environment
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3001', 10),

    // Database
    databaseUrl: process.env.DATABASE_URL!,

    // Logging
    logLevel: process.env.LOG_LEVEL || 'info',

    // API
    apiVersion: process.env.API_VERSION || 'v1',
    corsOrigin: process.env.CORS_ORIGIN || '*',

    // Rate limiting
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),

    // Database Pool
    dbPoolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
    dbPoolMax: parseInt(process.env.DB_POOL_MAX || '10', 10),

    // Computed values
    isDevelopment: process.env.NODE_ENV === 'development',
    isProduction: process.env.NODE_ENV === 'production',
    isTest: process.env.NODE_ENV === 'test',
} as const;

// Validate required environment variables
function validateConfig(): void {
    const missingVars: string[] = [];

    requiredEnvVars.forEach((varName) => {
        if (!process.env[varName]) {
            missingVars.push(varName);
        }
    });

    if (missingVars.length > 0) {
        throw new Error(
            `Missing required environment variables: ${missingVars.join(', ')}\n` +
            'Please check your .env file or environment configuration.'
        );
    }

    // Validate port range
    if (config.port < 1 || config.port > 65535) {
        throw new Error(`Invalid PORT: ${config.port}. Must be between 1 and 65535.`);
    }

    console.log('✅ Environment configuration validated');
}

// Validate on module load
validateConfig();

export default config;
