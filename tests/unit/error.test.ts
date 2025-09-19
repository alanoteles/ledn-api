/**
 * Error classes tests
 */

import {
    AppError,
    ValidationError,
    NotFoundError,
    ConflictError,
    InsufficientFundsError,
    AccountNotFoundError,
    TransactionNotFoundError,
    DuplicateAccountError,
    InvalidTransactionAmountError,
    SameAccountTransferError
} from '../../src/types/errors';

describe('Error Classes', () => {
    describe('AppError', () => {
        test('should create error with default values', () => {
            const error = new AppError('Test error');

            expect(error.message).toBe('Test error');
            expect(error.statusCode).toBe(500);
            expect(error.isOperational).toBe(true);
            expect(error.name).toBe('AppError');
        });

        test('should create error with custom values', () => {
            const error = new AppError('Custom error', 400, false);

            expect(error.message).toBe('Custom error');
            expect(error.statusCode).toBe(400);
            expect(error.isOperational).toBe(false);
        });
    });

    describe('ValidationError', () => {
        test('should create validation error', () => {
            const error = new ValidationError('Invalid email format');

            expect(error.message).toBe('Invalid email format');
            expect(error.statusCode).toBe(400);
            expect(error.isOperational).toBe(true);
            expect(error instanceof AppError).toBe(true);
        });
    });

    describe('NotFoundError', () => {
        test('should create not found error', () => {
            const error = new NotFoundError('User');

            expect(error.message).toBe('User not found');
            expect(error.statusCode).toBe(404);
            expect(error instanceof AppError).toBe(true);
        });
    });

    describe('ConflictError', () => {
        test('should create conflict error', () => {
            const error = new ConflictError('Resource already exists');

            expect(error.message).toBe('Resource already exists');
            expect(error.statusCode).toBe(409);
            expect(error instanceof AppError).toBe(true);
        });
    });

    describe('Business Logic Errors', () => {
        test('InsufficientFundsError should format message correctly', () => {
            const error = new InsufficientFundsError(50.25, 100.75);

            expect(error.message).toBe('Insufficient funds: current balance 50.25, attempted 100.75');
            expect(error.statusCode).toBe(400);
            expect(error instanceof AppError).toBe(true);
        });

        test('AccountNotFoundError should include email', () => {
            const error = new AccountNotFoundError('test@example.com');

            expect(error.message).toBe('Account with email test@example.com not found');
            expect(error.statusCode).toBe(404);
        });

        test('TransactionNotFoundError should include ID', () => {
            const error = new TransactionNotFoundError('txn-123');

            expect(error.message).toBe('Transaction with id txn-123 not found');
            expect(error.statusCode).toBe(404);
        });

        test('DuplicateAccountError should include email', () => {
            const error = new DuplicateAccountError('existing@example.com');

            expect(error.message).toBe('Account with email existing@example.com already exists');
            expect(error.statusCode).toBe(409);
        });

        test('InvalidTransactionAmountError should include amount', () => {
            const error = new InvalidTransactionAmountError(-50);

            expect(error.message).toBe('Invalid transaction amount: -50. Must be positive.');
            expect(error.statusCode).toBe(400);
        });

        test('SameAccountTransferError should have correct message', () => {
            const error = new SameAccountTransferError();

            expect(error.message).toBe('Cannot transfer to the same account');
            expect(error.statusCode).toBe(400);
        });
    });

    describe('Error inheritance', () => {
        test('all custom errors should inherit from AppError', () => {
            const errors = [
                new ValidationError('test'),
                new NotFoundError('test'),
                new ConflictError('test'),
                new InsufficientFundsError(10, 20),
                new AccountNotFoundError('test@test.com'),
                new TransactionNotFoundError('123'),
                new DuplicateAccountError('test@test.com'),
                new InvalidTransactionAmountError(-1),
                new SameAccountTransferError()
            ];

            errors.forEach(error => {
                expect(error instanceof AppError).toBe(true);
                expect(error instanceof Error).toBe(true);
                expect(error.statusCode).toBeDefined();
                expect(error.isOperational).toBeDefined();
            });
        });
    });
});