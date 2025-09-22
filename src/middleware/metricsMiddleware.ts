import { Request, Response, NextFunction } from 'express';
import { metricsCollector } from '../utils/metrics';

export const businessMetricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const originalSend = res.json;

    res.json = function(data: any) {
        // Only collect metrics for successful operations
        if (res.statusCode >= 200 && res.statusCode < 300) {
            const method = req.method;
            const path = req.route?.path;

            // Account creation
            if (method === 'POST' && path === '/' && req.baseUrl.includes('accounts')) {
                metricsCollector.incrementAccountsCreated();
            }

            // Transaction creation
            if (method === 'POST' && (
                path === '/' && req.baseUrl.includes('transactions') ||
                path === '/:userEmail/deposit' ||
                path === '/:userEmail/withdraw'
            )) {
                const amount = req.body?.amount || 0;
                metricsCollector.incrementTransactionsProcessed(amount);
            }

            // Transfer completion
            if (method === 'POST' && path === '/transfers') {
                const amount = req.body?.amount || 0;
                metricsCollector.incrementTransfersCompleted(amount);
            }
        }

        return originalSend.call(this, data);
    };

    next();
};

// Error tracking middleware
export const errorMetricsMiddleware = (error: Error, req: Request, _res: Response, next: NextFunction) => {
    metricsCollector.recordError(error, req.originalUrl);
    next(error);
};