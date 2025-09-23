import { Router, Request, Response } from 'express';
import { metricsCollector } from '../utils/metrics';

const router = Router();

// Prometheus metrics endpoint
router.get('/prometheus', (_req: Request, res: Response) => {
    const metrics = metricsCollector.getAllMetrics();

    // Convert our metrics to Prometheus format
    const prometheusMetrics = `
# HELP accounts_created_total Total number of accounts created
# TYPE accounts_created_total counter
accounts_created_total ${metrics.business.accountsCreated}

# HELP transactions_processed_total Total number of transactions processed
# TYPE transactions_processed_total counter
transactions_processed_total ${metrics.business.transactionsProcessed}

# HELP transfers_completed_total Total number of transfers completed
# TYPE transfers_completed_total counter
transfers_completed_total ${metrics.business.transfersCompleted}

# HELP total_volume_amount Total transaction volume
# TYPE total_volume_amount gauge
total_volume_amount ${metrics.business.totalVolume}

# HELP avg_response_time_ms Average response time in milliseconds
# TYPE avg_response_time_ms gauge
avg_response_time_ms ${metrics.performance.averageResponseTime}

# HELP total_requests Total number of requests
# TYPE total_requests counter
total_requests ${metrics.performance.totalRequests}

# HELP error_rate_percentage Current error rate as percentage
# TYPE error_rate_percentage gauge
error_rate_percentage ${metrics.errors.errorRate}

# HELP total_errors_count Total number of errors
# TYPE total_errors_count counter
total_errors_count ${metrics.errors.totalErrors}

# HELP system_uptime_seconds System uptime in seconds
# TYPE system_uptime_seconds gauge
system_uptime_seconds ${metrics.system.uptime}

# HELP nodejs_heap_size_used_bytes Node.js heap memory used
# TYPE nodejs_heap_size_used_bytes gauge
nodejs_heap_size_used_bytes ${metrics.system.memory.heapUsed}

# HELP nodejs_heap_size_total_bytes Node.js heap memory total
# TYPE nodejs_heap_size_total_bytes gauge
nodejs_heap_size_total_bytes ${metrics.system.memory.heapTotal}

# HELP nodejs_external_memory_bytes Node.js external memory
# TYPE nodejs_external_memory_bytes gauge
nodejs_external_memory_bytes ${metrics.system.memory.external}
`;

    res.setHeader('Content-Type', 'text/plain');
    res.send(prometheusMetrics.trim());
});

export default router;