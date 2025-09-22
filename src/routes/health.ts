/**
 * Health check routes
 */

import { Router, Request, Response } from 'express';
import { ApiResponse, HealthCheckResponse } from '../types/api';
import databaseManager from '../config/database';
import config from '../config/environment';

const router = Router();

// Basic health check - CORREÇÃO: usar '/' em vez de '/health'
router.get('/', async (_req: Request, res: Response) => {
    try {
        // Check database connectivity
        const isDatabaseHealthy = await databaseManager.healthCheck();

        const healthData: HealthCheckResponse = {
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            environment: config.nodeEnv,
            version: process.env.npm_package_version || '1.0.0',
        };

        const response: ApiResponse<HealthCheckResponse & { database: boolean }> = {
            success: true,
            message: 'Service is healthy',
            data: {
                ...healthData,
                database: isDatabaseHealthy,
            },
        };

        // Return 503 if database is not healthy
        const statusCode = isDatabaseHealthy ? 200 : 503;
        res.status(statusCode).json(response);
    } catch (error) {
        const response: ApiResponse = {
            success: false,
            error: 'Health check failed',
        };
        res.status(503).json(response);
    }
});

// Detailed health check - CORREÇÃO: usar '/detailed' em vez de '/health/detailed'
router.get('/detailed', async (_req: Request, res: Response) => {
    try {
        const isDatabaseHealthy = await databaseManager.healthCheck();

        const response: ApiResponse = {
            success: true,
            data: {
                timestamp: new Date().toISOString(),
                uptime: process.uptime(),
                environment: config.nodeEnv,
                version: process.env.npm_package_version || '1.0.0',
                database: {
                    status: isDatabaseHealthy ? 'healthy' : 'unhealthy',
                    url: config.databaseUrl.replace(/\/\/.*:.*@/, '//***:***@'), // Hide credentials
                },
                memory: process.memoryUsage(),
                cpu: process.cpuUsage(),
            },
        };

        const statusCode = isDatabaseHealthy ? 200 : 503;
        res.status(statusCode).json(response);
    } catch (error) {
        const response: ApiResponse = {
            success: false,
            error: 'Detailed health check failed',
        };
        res.status(503).json(response);
    }
});

// Ready check (for Kubernetes readiness probe)
router.get('/ready', async (_req: Request, res: Response) => {
    try {
        const isDatabaseHealthy = await databaseManager.healthCheck();

        if (isDatabaseHealthy) {
            res.status(200).json({ status: 'ready' });
        } else {
            res.status(503).json({ status: 'not ready' });
        }
    } catch {
        res.status(503).json({ status: 'not ready' });
    }
});

// Live check (for Kubernetes liveness probe)
router.get('/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'alive' });
});

export default router;