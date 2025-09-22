import { AppError } from './base';

export class InsufficientFundsError extends AppError {
    constructor(currentBalance: number, attemptedAmount: number) {
        super(
            `Insufficient funds: current balance ${currentBalance}, attempted ${attemptedAmount}`,
            409
        );
    }
}

export class AccountNotFoundError extends AppError {
    constructor(userEmail: string) {
        super(`Account with email ${userEmail} not found`, 404);
    }
}

export class TransactionNotFoundError extends AppError {
    constructor(transactionId: string) {
        super(`Transaction with id ${transactionId} not found`, 404);
    }
}

export class DuplicateAccountError extends AppError {
    constructor(userEmail: string) {
        super(`Account with email ${userEmail} already exists`, 409);
    }
}

export class InvalidTransactionAmountError extends AppError {
    constructor(amount: number) {
        super(`Invalid transaction amount: ${amount}. Must be positive.`, 400);
    }
}

export class SameAccountTransferError extends AppError {
    constructor() {
        super('Cannot transfer to the same account', 400);
    }
}