import { performanceMonitor } from '../config/monitoring';

interface BusinessMetrics {
    accountsCreated: number;
    transactionsProcessed: number;
    transfersCompleted: number;
    totalVolume: number;
    errorRate: number;
    uptime: number;
    lastReset: Date;
}

interface ErrorMetrics {
    count: number;
    lastError: Date | null;
    errorsByType: Map<string, number>;
    errorsByEndpoint: Map<string, number>;
}

class MetricsCollector {
    private businessMetrics: BusinessMetrics;
    private errorMetrics: ErrorMetrics;
    private startTime: Date;

    constructor() {
        this.startTime = new Date();
        this.businessMetrics = {
            accountsCreated: 0,
            transactionsProcessed: 0,
            transfersCompleted: 0,
            totalVolume: 0,
            errorRate: 0,
            uptime: 0,
            lastReset: new Date()
        };

        this.errorMetrics = {
            count: 0,
            lastError: null,
            errorsByType: new Map(),
            errorsByEndpoint: new Map()
        };
    }

    incrementAccountsCreated(): void {
        this.businessMetrics.accountsCreated++;
    }

    incrementTransactionsProcessed(amount: number = 0): void {
        this.businessMetrics.transactionsProcessed++;
        this.businessMetrics.totalVolume += amount;
    }

    incrementTransfersCompleted(amount: number = 0): void {
        this.businessMetrics.transfersCompleted++;
        this.businessMetrics.totalVolume += amount;
    }

    recordError(error: Error, endpoint?: string): void {
        this.errorMetrics.count++;
        this.errorMetrics.lastError = new Date();

        const errorType = error.constructor.name;
        this.errorMetrics.errorsByType.set(
            errorType,
            (this.errorMetrics.errorsByType.get(errorType) || 0) + 1
        );

        if (endpoint) {
            this.errorMetrics.errorsByEndpoint.set(
                endpoint,
                (this.errorMetrics.errorsByEndpoint.get(endpoint) || 0) + 1
            );
        }

        const totalRequests = performanceMonitor.getMetrics().length;
        this.businessMetrics.errorRate = totalRequests > 0
            ? (this.errorMetrics.count / totalRequests) * 100
            : 0;
    }

    getAllMetrics() {
        const performanceMetrics = performanceMonitor.getMetrics();
        const now = new Date();

        this.businessMetrics.uptime = Math.floor((now.getTime() - this.startTime.getTime()) / 1000);

        return {
            timestamp: now.toISOString(),
            business: {
                ...this.businessMetrics,
                averageTransactionValue: this.businessMetrics.transactionsProcessed > 0
                    ? this.businessMetrics.totalVolume / this.businessMetrics.transactionsProcessed
                    : 0
            },
            performance: {
                totalRequests: performanceMetrics.length,
                averageResponseTime: performanceMonitor.getAverageResponseTime(),
                slowRequests: performanceMetrics.filter(m => m.responseTime > 2000).length,
                fastest: performanceMetrics.length > 0 ? Math.min(...performanceMetrics.map(m => m.responseTime)) : 0,
                slowest: performanceMetrics.length > 0 ? Math.max(...performanceMetrics.map(m => m.responseTime)) : 0
            },
            errors: {
                totalErrors: this.errorMetrics.count,
                errorRate: Math.round(this.businessMetrics.errorRate * 100) / 100,
                lastError: this.errorMetrics.lastError,
                errorsByType: Object.fromEntries(this.errorMetrics.errorsByType),
                errorsByEndpoint: Object.fromEntries(this.errorMetrics.errorsByEndpoint)
            },
            system: {
                uptime: this.businessMetrics.uptime,
                memory: process.memoryUsage(),
                nodeVersion: process.version,
                platform: process.platform
            }
        };
    }

    reset(): void {
        this.businessMetrics = {
            accountsCreated: 0,
            transactionsProcessed: 0,
            transfersCompleted: 0,
            totalVolume: 0,
            errorRate: 0,
            uptime: 0,
            lastReset: new Date()
        };

        this.errorMetrics = {
            count: 0,
            lastError: null,
            errorsByType: new Map(),
            errorsByEndpoint: new Map()
        };

        performanceMonitor.clearMetrics();
        this.startTime = new Date();
    }
}

export const metricsCollector = new MetricsCollector();