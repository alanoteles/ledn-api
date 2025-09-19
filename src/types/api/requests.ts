/**
 * API Request DTOs
 */

import { TransactionType } from '../models/transaction';

// Account requests
export interface CreateAccountRequest {
    userEmail: string;
    initialBalance?: number;
}

export interface UpdateAccountRequest {
    userEmail?: string;
}

// Transaction requests
export interface CreateTransactionRequest {
    userEmail: string;
    amount: number;
    type: TransactionType;
}

// Transfer requests
export interface TransferRequest {
    fromEmail: string;
    toEmail: string;
    amount: number;
}

// Query parameters
export interface PaginationQuery {
    page?: number;
    limit?: number;
}

export interface TransactionQuery extends PaginationQuery {
    type?: TransactionType;
    startDate?: string;
    endDate?: string;
}