import { Request, Response } from 'express';
import { metricsCollector } from '../utils/metrics';
import { alertManager } from '../utils/alerting';
import { ApiResponse } from '../types/api';

export class MetricsController {
    async getMetrics(_req: Request, res: Response): Promise<void> {
        try {
            const metrics = metricsCollector.getAllMetrics();

            const response: ApiResponse = {
                success: true,
                data: metrics
            };

            res.json(response);
        } catch (error) {
            const response: ApiResponse = {
                success: false,
                error: 'Failed to retrieve metrics'
            };
            res.status(500).json(response);
        }
    }

    async getAlerts(req: Request, res: Response): Promise<void> {
        try {
            const activeOnly = req.query.active === 'true';
            const alerts = activeOnly ? alertManager.getActiveAlerts() : alertManager.getAllAlerts();

            const response: ApiResponse = {
                success: true,
                data: {
                    alerts,
                    thresholds: alertManager.getThresholds(),
                    activeCount: alertManager.getActiveAlerts().length
                }
            };

            res.json(response);
        } catch (error) {
            const response: ApiResponse = {
                success: false,
                error: 'Failed to retrieve alerts'
            };
            res.status(500).json(response);
        }
    }

    async acknowledgeAlert(req: Request, res: Response): Promise<void> {
        try {
            const { alertId } = req.params;
            const success = alertManager.acknowledgeAlert(alertId);

            if (success) {
                const response: ApiResponse = {
                    success: true,
                    message: 'Alert acknowledged'
                };
                res.json(response);
            } else {
                const response: ApiResponse = {
                    success: false,
                    error: 'Alert not found'
                };
                res.status(404).json(response);
            }
        } catch (error) {
            const response: ApiResponse = {
                success: false,
                error: 'Failed to acknowledge alert'
            };
            res.status(500).json(response);
        }
    }

    async updateThresholds(req: Request, res: Response): Promise<void> {
        try {
            const thresholds = req.body;
            alertManager.updateThresholds(thresholds);

            const response: ApiResponse = {
                success: true,
                message: 'Thresholds updated',
                data: alertManager.getThresholds()
            };

            res.json(response);
        } catch (error) {
            const response: ApiResponse = {
                success: false,
                error: 'Failed to update thresholds'
            };
            res.status(500).json(response);
        }
    }

    async resetMetrics(_req: Request, res: Response): Promise<void> {
        try {
            metricsCollector.reset();

            const response: ApiResponse = {
                success: true,
                message: 'Metrics reset successfully'
            };

            res.json(response);
        } catch (error) {
            const response: ApiResponse = {
                success: false,
                error: 'Failed to reset metrics'
            };
            res.status(500).json(response);
        }
    }
}