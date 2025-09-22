// src/routes/index.ts
import { Router } from 'express';
import { config } from '../config';
import healthRoutes from './health';
import accountRoutes from './accounts';
import transactionRoutes from './transactions';

const router = Router();
console.log('Loading routes...');

router.get('/test', (_req, res) => {
    res.json({ message: 'Test route works' });
});

// API version info
router.get(`/api/${config.apiVersion}`, (_req, res) => {
    res.json({
        success: true,
        message: `Ledn Backend Challenge API`,
        data: {
            version: config.apiVersion,
            timestamp: new Date().toISOString(),
            endpoints: {
                accounts: `/api/${config.apiVersion}/accounts`,
                transactions: `/api/${config.apiVersion}/transactions`,
                transfers: `/api/${config.apiVersion}/transfers`,
                health: '/health',
            },
        },
    });
});

// Versioned API routes
router.use(`/api/${config.apiVersion}/accounts`, accountRoutes);
router.use(`/api/${config.apiVersion}/transactions`, transactionRoutes);

// Health routes (no versioning)
router.use('/health', healthRoutes);
router.use('/', healthRoutes);

export default router;