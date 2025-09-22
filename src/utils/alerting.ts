import { metricsCollector } from './metrics';

interface Alert {
    id: string;
    level: 'info' | 'warning' | 'error' | 'critical';
    message: string;
    timestamp: Date;
    acknowledged: boolean;
}

interface AlertThresholds {
    maxResponseTime: number;
    maxErrorRate: number;
    minUptime: number;
    maxMemoryUsageMB: number;
}

class AlertManager {
    private alerts: Alert[] = [];
    private thresholds: AlertThresholds;
    private checkInterval: NodeJS.Timeout | null = null;

    constructor() {
        this.thresholds = {
            maxResponseTime: 5000, // 5 seconds
            maxErrorRate: 5, // 5%
            minUptime: 99, // 99%
            maxMemoryUsageMB: 512 // 512MB
        };

        // Start monitoring
        this.startMonitoring();
    }

    private startMonitoring(): void {
        // Check every 5 minutes
        this.checkInterval = setInterval(() => {
            this.checkThresholds();
        }, 5 * 60 * 1000);
    }

    private checkThresholds(): void {
        const metrics = metricsCollector.getAllMetrics();

        // Check response time
        if (metrics.performance.averageResponseTime > this.thresholds.maxResponseTime) {
            this.createAlert('warning', `High response time: ${Math.round(metrics.performance.averageResponseTime)}ms`);
        }

        // Check error rate
        if (metrics.errors.errorRate > this.thresholds.maxErrorRate) {
            this.createAlert('error', `High error rate: ${metrics.errors.errorRate}%`);
        }

        // Check memory usage
        const memoryMB = metrics.system.memory.heapUsed / (1024 * 1024);
        if (memoryMB > this.thresholds.maxMemoryUsageMB) {
            this.createAlert('warning', `High memory usage: ${Math.round(memoryMB)}MB`);
        }

        // Check for recent errors
        if (metrics.errors.lastError) {
            const lastErrorAge = Date.now() - new Date(metrics.errors.lastError).getTime();
            if (lastErrorAge < 5 * 60 * 1000) { // Last error within 5 minutes
                this.createAlert('error', `Recent errors detected. Last error: ${metrics.errors.lastError}`);
            }
        }
    }

    private createAlert(level: Alert['level'], message: string): void {
        // Don't create duplicate alerts
        const existingAlert = this.alerts.find(
            alert => alert.message === message && !alert.acknowledged
        );

        if (existingAlert) return;

        const alert: Alert = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            level,
            message,
            timestamp: new Date(),
            acknowledged: false
        };

        this.alerts.push(alert);

        // Log the alert
        const logLevel = level === 'critical' || level === 'error' ? 'error' : 'warn';
        console[logLevel](`ALERT [${level.toUpperCase()}]: ${message}`);

        // Keep only last 100 alerts
        if (this.alerts.length > 100) {
            this.alerts = this.alerts.slice(-100);
        }
    }

    getActiveAlerts(): Alert[] {
        return this.alerts.filter(alert => !alert.acknowledged);
    }

    getAllAlerts(): Alert[] {
        return [...this.alerts].reverse(); // Most recent first
    }

    acknowledgeAlert(alertId: string): boolean {
        const alert = this.alerts.find(a => a.id === alertId);
        if (alert) {
            alert.acknowledged = true;
            return true;
        }
        return false;
    }

    clearAllAlerts(): void {
        this.alerts.forEach(alert => alert.acknowledged = true);
    }

    updateThresholds(newThresholds: Partial<AlertThresholds>): void {
        this.thresholds = { ...this.thresholds, ...newThresholds };
    }

    getThresholds(): AlertThresholds {
        return { ...this.thresholds };
    }

    stop(): void {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    }
}

export const alertManager = new AlertManager();