/**
 * 404 Not Found middleware
 */

import { Request, Response } from 'express';
import { ApiResponse } from '../types';
import logger from '../utils/logger';

export function notFoundHandler(req: Request, res: Response): void {
    logger.warn('Route not found', {
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
    });

    const response: ApiResponse = {
        success: false,
        error: `Route ${req.method} ${req.originalUrl} not found`,
    };

    res.status(404).json(response);
}