/**
 * Express application configuration
 */
import { setupSwagger } from './config/swagger';
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { generalRateLimit } from './utils/rateLimiter';
import { compressionMiddleware } from './middleware/compression';
import { performanceMiddleware } from './config/monitoring';
import { businessMetricsMiddleware, errorMetricsMiddleware } from './middleware/metricsMiddleware';
// import metricsRoutes from './routes/metrics';
import prometheusRoutes from './routes/prometheus';

// Configuration
import config from './config/environment';
import { morganFormat, morganStream } from './utils/logger';

// Routes and middleware
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFound';

// Create Express application
const app: Application = express();

app.use(compressionMiddleware);
app.use(performanceMiddleware);
app.use(generalRateLimit);

// Security middleware
app.use(helmet());
app.use(cors({
    origin: config.corsOrigin,
    credentials: true,
}));

// Performance middleware
// app.use(compression());

// Logging middleware
app.use(morgan(morganFormat, { stream: morganStream }));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

setupSwagger(app);

app.use(businessMetricsMiddleware);

// Routes
app.use('/', routes);
app.use('/api/v1/metrics', prometheusRoutes);

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);
app.use(errorMetricsMiddleware);

export default app;