/**
 * Main router - combines all route modules
 */

import { Router, Request, Response } from 'express';
import { ApiResponse } from '../types/api';
import config from '../config/environment';

// Route modules
import healthRoutes from './health';
// import accountRoutes from './accounts';     // Will be added in next phase
// import transactionRoutes from './transactions'; // Will be added in next phase

const router = Router();

// Health routes (no versioning needed)
router.use('/', healthRoutes);

// API info endpoint
router.get(`/api/${config.apiVersion}`, (_req: Request, res: Response) => {
    const response: ApiResponse = {
        success: true,
        message: 'Ledn Backend Challenge API',
        data: {
            version: config.apiVersion,
            timestamp: new Date().toISOString(),
            endpoints: {
                health: '/health',
                accounts: `/api/${config.apiVersion}/accounts`,
                transactions: `/api/${config.apiVersion}/transactions`,
                transfers: `/api/${config.apiVersion}/transfers`,
            },
            documentation: {
                swagger: `/api/${config.apiVersion}/docs`,
                postman: `/api/${config.apiVersion}/postman`,
            },
        },
    };
    res.status(200).json(response);
});

// API versioned routes
// router.use(`/api/${config.apiVersion}/accounts`, accountRoutes);
// router.use(`/api/${config.apiVersion}/transactions`, transactionRoutes);

export default router;