/**
 * Server initialization and lifecycle management
 */

import app from './app';
import config from './config/environment';
import databaseManager from './config/database';
import logger from './utils/logger';

// Server instance
let server: any;

// Graceful shutdown handler
async function gracefulShutdown(signal: string): Promise<void> {
    logger.info(`Received ${signal}, shutting down gracefully...`);

    // Stop accepting new connections
    if (server) {
        server.close(async () => {
            logger.info('HTTP server closed');

            // Disconnect from database
            try {
                await databaseManager.disconnect();
            } catch (error) {
                logger.error('Database disconnection error:', error);
            }

            logger.info('Graceful shutdown completed');
            process.exit(0);
        });
    } else {
        await databaseManager.disconnect();
        process.exit(0);
    }
}

// Start server
async function startServer(): Promise<void> {
    try {
        // Connect to database
        await databaseManager.connect();

        // Start HTTP server
        server = app.listen(config.port, () => {
            logger.info(`--> Server running on port ${config.port}`);
            logger.info(`--> Health check: http://localhost:${config.port}/health`);
            logger.info(`--> API: http://localhost:${config.port}/api/${config.apiVersion}`);
            logger.info(`--> Environment: ${config.nodeEnv}`);
        });

        // Handle server errors
        server.on('error', (error: any) => {
            if (error.syscall !== 'listen') {
                throw error;
            }

            switch (error.code) {
                case 'EACCES':
                    logger.error(`Port ${config.port} requires elevated privileges`);
                    process.exit(1);
                    break;
                case 'EADDRINUSE':
                    logger.error(`Port ${config.port} is already in use`);
                    process.exit(1);
                    break;
                default:
                    throw error;
            }
        });

    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Signal handlers
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason: any) => {
    logger.error('Unhandled Rejection:', reason);
    process.exit(1);
});

// Start the server
if (require.main === module) {
    startServer();
}

export default app;