import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

// Create different rate limiters for different endpoints
export const createRateLimit = (options: {
    windowMs: number;
    max: number;
    message?: string;
    skipSuccessfulRequests?: boolean;
}) => {
    return rateLimit({
        windowMs: options.windowMs,
        max: options.max,
        message: {
            success: false,
            error: options.message || 'Too many requests, please try again later',
            retryAfter: Math.ceil(options.windowMs / 1000),
        },
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: options.skipSuccessfulRequests || false,

        // Custom handler for rate limit exceeded
        handler: (req: Request, res: Response) => {
            console.warn('Rate limit exceeded', {
                ip: req.ip,
                url: req.originalUrl,
                userAgent: req.get('User-Agent'),
            });

            res.status(429).json({
                success: false,
                error: options.message || 'Too many requests, please try again later',
                retryAfter: Math.ceil(options.windowMs / 1000),
            });
        },
    });
};

// Pre-configured rate limiters
export const generalRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // 1000 requests per window
    message: 'Too many requests from this IP',
});

export const transactionRateLimit = createRateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 transactions per minute
    message: 'Transaction rate limit exceeded',
    skipSuccessfulRequests: true,
});

export const transferRateLimit = createRateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 transfers per minute
    message: 'Transfer rate limit exceeded',
});