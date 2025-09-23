/**
 * Winston logger configuration
 */

import winston from 'winston';
// import DailyRotateFile from 'winston-daily-rotate-file';
import config from '../config/environment';

// Create logger instance
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()  // Importante: formato JSON
    ),
    defaultMeta: {
        service: 'ledn-api',
        version: '1.0.0'
    },
    transports: [
        new winston.transports.File({
            filename: 'logs/error.log',
            level: 'error'
        }),
        new winston.transports.File({
            filename: 'logs/combined.log'
        }),
    ],
});


// Morgan stream integration
export const morganStream = {
    write: (message: string) => {
        logger.info(message.trim(), { type: 'http' });
    },
};

// Morgan format
export const morganFormat = config.isDevelopment ? 'dev' : 'combined';

export default logger;