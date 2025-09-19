// Database models
export interface Account {
  userEmail: string;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface Transaction {
  id: string;
  userEmail: string;
  amount: number;
  type: TransactionType;
  createdAt: Date;
  deletedAt?: Date;
}

export enum TransactionType {
  SEND = 'send',
  RECEIVE = 'receive',
}

// API Request/Response types
export interface CreateAccountRequest {
  userEmail: string;
  initialBalance?: number;
}

export interface UpdateAccountRequest {
  userEmail?: string;
}

export interface CreateTransactionRequest {
  userEmail: string;
  amount: number;
  type: TransactionType;
}

export interface TransferRequest {
  fromEmail: string;
  toEmail: string;
  amount: number;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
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

// Error types
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public isOperational: boolean = true
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404);
  }
}

export class InsufficientFundsError extends AppError {
  constructor(currentBalance: number, attemptedAmount: number) {
    super(
      `Insufficient funds: current balance ${currentBalance}, attempted ${attemptedAmount}`,
      400
    );
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

// Utility types
export type Nullable<T> = T | null;
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
