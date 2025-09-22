/**
 * API Response DTOs
 */

// Base response structure
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
}

// Paginated response
export interface PaginatedResponse<T> {
    success: true;
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: Boolean;
        hasPrev: Boolean;

    };
}

// Success response helpers
export interface SuccessResponse<T> extends ApiResponse<T> {
    success: true;
    data: T;
    message?: string;
}

export interface ErrorResponse extends ApiResponse<never> {
    success: false;
    error: string;
}

// Health check response
export interface HealthCheckResponse {
    timestamp: string;
    uptime: number;
    environment: string;
    version: string;
}