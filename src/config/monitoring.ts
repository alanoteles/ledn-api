import { Request, Response, NextFunction } from 'express';

interface PerformanceMetrics {
    endpoint: string;
    method: string;
    statusCode: number;
    responseTime: number;
    timestamp: Date;
    userAgent?: string;
    ip?: string;
}

class PerformanceMonitor {
    private metrics: PerformanceMetrics[] = [];
    private readonly maxMetrics = 1000;

    addMetric(metric: PerformanceMetrics): void {
        this.metrics.push(metric);

        // Keep only recent metrics
        if (this.metrics.length > this.maxMetrics) {
            this.metrics = this.metrics.slice(-this.maxMetrics);
        }

        // Log slow requests
        if (metric.responseTime > 2000) {
            console.warn('Slow request detected', metric);
        }
    }

    getMetrics(): PerformanceMetrics[] {
        return [...this.metrics];
    }

    getAverageResponseTime(endpoint?: string): number {
        const relevantMetrics = endpoint
            ? this.metrics.filter(m => m.endpoint === endpoint)
            : this.metrics;

        if (relevantMetrics.length === 0) return 0;

        const total = relevantMetrics.reduce((sum, m) => sum + m.responseTime, 0);
        return total / relevantMetrics.length;
    }

    clearMetrics(): void {
        this.metrics = [];
    }
}

export const performanceMonitor = new PerformanceMonitor();

export const performanceMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    res.on('finish', () => {
        const responseTime = Date.now() - startTime;

        performanceMonitor.addMetric({
            endpoint: req.route?.path || req.path,
            method: req.method,
            statusCode: res.statusCode,
            responseTime,
            timestamp: new Date(),
            userAgent: req.get('User-Agent'),
            ip: req.ip,
        });
    });

    next();
};