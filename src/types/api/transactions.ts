/**
 * Transaction API Types
 * Contains all transaction-related API types that were missing
 */

import { TransactionType, Transaction } from '../models/transaction';
import { PaginationQuery } from './requests';

// Base pagination interface
export interface PaginationParams {
    page: number;
    limit: number;
}

// List transactions parameters
export interface ListTransactionsParams extends PaginationParams {
    userEmail?: string;
    type?: TransactionType;
    startDate?: Date;
    endDate?: Date;
}

// List transactions result with pagination
export interface ListTransactionsResult {
    transactions: Transaction[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}

// Transfer operation parameters
export interface TransferParams {
    fromEmail: string;
    toEmail: string;
    amount: number;
}

// Transfer operation result
export interface TransferResult {
    sendTransaction: Transaction;
    receiveTransaction: Transaction;
}

// Account transaction query parameters
export interface AccountTransactionQuery extends PaginationQuery {
    type?: TransactionType;
    startDate?: string;
    endDate?: string;
}

// Deposit/Withdraw request
export interface DepositWithdrawRequest {
    amount: number;
}