/**
 * Health check routes
 */

import { Router, Request, Response } from 'express';
import { ApiResponse, HealthCheckResponse } from '../types/api';
import databaseManager from '../config/database';
import config from '../config/environment';
import { performanceMonitor } from '../config/monitoring';

const router = Router();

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

router.get('/metrics', (_req: Request, res: Response) => {
    try {
        const metrics = performanceMonitor.getMetrics();
        const slowRequests = metrics.filter(m => m.responseTime > 2000);

        const response: ApiResponse = {
            success: true,
            data: {
                totalRequests: metrics.length,
                averageResponseTime: Math.round(performanceMonitor.getAverageResponseTime()),
                slowRequestsCount: slowRequests.length,
                recentRequests: metrics.slice(-5).map(m => ({
                    endpoint: m.endpoint,
                    method: m.method,
                    responseTime: m.responseTime,
                    statusCode: m.statusCode,
                    timestamp: m.timestamp
                })),
                performance: {
                    fastest: metrics.length > 0 ? Math.min(...metrics.map(m => m.responseTime)) : 0,
                    slowest: metrics.length > 0 ? Math.max(...metrics.map(m => m.responseTime)) : 0,
                }
            },
        };

        res.status(200).json(response);
    } catch (error) {
        const response: ApiResponse = {
            success: false,
            error: 'Failed to retrieve metrics',
        };
        res.status(500).json(response);
    }
});

export default router;