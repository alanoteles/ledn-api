/**
 * Global error handling middleware
 */

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../types';
import { ApiResponse } from '../types';
import logger from '../utils/logger';
import config from '../config/environment';

export function errorHandler(
    error: Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    // Log error details
    logger.error('Request error', {
        error: error.message,
        stack: error.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
    });

    // Handle known application errors
    if (error instanceof AppError) {
        const response: ApiResponse = {
            success: false,
            error: error.message,
        };
        res.status(error.statusCode).json(response);
        return;
    }

    // Handle Prisma errors
    if (error.name === 'PrismaClientKnownRequestError') {
        const response: ApiResponse = {
            success: false,
            error: 'Database operation failed',
        };
        res.status(400).json(response);
        return;
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
        const response: ApiResponse = {
            success: false,
            error: error.message,
        };
        res.status(400).json(response);
        return;
    }

    // Handle unexpected errors
    const response: ApiResponse = {
        success: false,
        error: config.isProduction
            ? 'Internal server error'
            : error.message,
    };

    res.status(500).json(response);
}