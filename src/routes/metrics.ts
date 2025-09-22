import { Router } from 'express';
import { MetricsController } from '../controllers/MetricsController';

const router = Router();
const metricsController = new MetricsController();

/**
 * @swagger
 * /api/v1/metrics:
 *   get:
 *     tags:
 *       - Metrics
 *     summary: Get comprehensive system metrics
 *     description: Retrieve business, performance, error, and system metrics
 *     responses:
 *       200:
 *         description: Metrics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     business:
 *                       type: object
 *                       properties:
 *                         accountsCreated:
 *                           type: integer
 *                         transactionsProcessed:
 *                           type: integer
 *                         transfersCompleted:
 *                           type: integer
 *                         totalVolume:
 *                           type: number
 *                     performance:
 *                       type: object
 *                     errors:
 *                       type: object
 *                     system:
 *                       type: object
 */
router.get('/', (req, res) => metricsController.getMetrics(req, res));

/**
 * @swagger
 * /api/v1/metrics/alerts:
 *   get:
 *     tags:
 *       - Metrics
 *     summary: Get system alerts
 *     description: Retrieve active or all system alerts
 *     parameters:
 *       - name: active
 *         in: query
 *         description: Filter for active alerts only
 *         schema:
 *           type: boolean
 *           default: false
 *     responses:
 *       200:
 *         description: Alerts retrieved successfully
 */
router.get('/alerts', (req, res) => metricsController.getAlerts(req, res));

/**
 * @swagger
 * /api/v1/metrics/alerts/{alertId}/acknowledge:
 *   post:
 *     tags:
 *       - Metrics
 *     summary: Acknowledge an alert
 *     parameters:
 *       - name: alertId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Alert acknowledged
 *       404:
 *         description: Alert not found
 */
router.post('/alerts/:alertId/acknowledge', (req, res) => metricsController.acknowledgeAlert(req, res));

/**
 * @swagger
 * /api/v1/metrics/thresholds:
 *   put:
 *     tags:
 *       - Metrics
 *     summary: Update alert thresholds
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               maxResponseTime:
 *                 type: integer
 *               maxErrorRate:
 *                 type: number
 *               maxMemoryUsageMB:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Thresholds updated
 */
router.put('/thresholds', (req, res) => metricsController.updateThresholds(req, res));

/**
 * @swagger
 * /api/v1/metrics/reset:
 *   post:
 *     tags:
 *       - Metrics
 *     summary: Reset all metrics
 *     responses:
 *       200:
 *         description: Metrics reset successfully
 */
router.post('/reset', (req, res) => metricsController.resetMetrics(req, res));

export default router;