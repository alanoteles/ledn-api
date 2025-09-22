// tests/unit/services/TransactionService.test.ts

import { TransactionService } from '../../../src/services/TransactionService';
import { TransactionRepository } from '../../../src/repositories/TransactionRepository';
import { AccountRepository } from '../../../src/repositories/AccountRepository';
import { Transaction, TransactionType, Account } from '../../../src/types/models';
import {
    InsufficientFundsError,
    NotFoundError
} from '../../../src/types/errors';
import { PrismaClient } from '@prisma/client';

// Mock the repositories at module level
jest.mock('../../../src/repositories/TransactionRepository');
jest.mock('../../../src/repositories/AccountRepository');

const MockedTransactionRepository = TransactionRepository as jest.MockedClass<typeof TransactionRepository>;
const MockedAccountRepository = AccountRepository as jest.MockedClass<typeof AccountRepository>;

describe('TransactionService', () => {
    let transactionService: TransactionService;
    let mockTransactionRepositoryInstance: jest.Mocked<TransactionRepository>;
    let mockAccountRepositoryInstance: jest.Mocked<AccountRepository>;

    // Test data factories
    const createMockAccount = (overrides: Partial<Account> = {}): Account => ({
        userEmail: 'test@example.com',
        balance: 100.00,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        deletedAt: null,
        ...overrides
    });

    const createMockTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
        id: 'uuid-123',
        userEmail: 'test@example.com',
        amount: 50.00,
        type: TransactionType.RECEIVE,
        createdAt: new Date('2024-01-01'),
        deletedAt: undefined,
        ...overrides
    });

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Create mock instances
        mockTransactionRepositoryInstance = {
            findMany: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
            delete: jest.fn(),
            executeTransfer: jest.fn(),
            calculateBalance: jest.fn(),
            findByUserEmail: jest.fn(),
            getTransactionCount: jest.fn(),
            findByEmailWithLock: jest.fn(),
        } as any;

        mockAccountRepositoryInstance = {
            findByEmail: jest.fn(),
            updateBalance: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            findAll: jest.fn(),
            delete: jest.fn(),
            restore: jest.fn(),
        } as any;

        // Mock constructors to return our instances
        MockedTransactionRepository.mockImplementation(() => mockTransactionRepositoryInstance);
        MockedAccountRepository.mockImplementation(() => mockAccountRepositoryInstance);

        // Create service instance
        const mockPrisma = {} as PrismaClient;
        transactionService = new TransactionService(mockPrisma);
    });

    describe('listTransactions', () => {
        it('should list transactions with pagination', async () => {
            const mockTransactions = [
                createMockTransaction({ id: '1' }),
                createMockTransaction({ id: '2' })
            ];

            mockTransactionRepositoryInstance.findMany.mockResolvedValue({
                transactions: mockTransactions,
                total: 2
            });

            const params = {
                page: 1,
                limit: 10,
                userEmail: 'test@example.com'
            };

            const result = await transactionService.listTransactions(params);

            expect(result.transactions).toEqual(mockTransactions);
            expect(result.pagination.total).toBe(2);
            expect(result.pagination.page).toBe(1);
            expect(result.pagination.totalPages).toBe(1);
        });
    });

    describe('getTransactionById', () => {
        it('should return transaction when found', async () => {
            const mockTransaction = createMockTransaction();
            mockTransactionRepositoryInstance.findById.mockResolvedValue(mockTransaction);

            const result = await transactionService.getTransactionById('test-id');

            expect(result).toEqual(mockTransaction);
            expect(mockTransactionRepositoryInstance.findById).toHaveBeenCalledWith('test-id');
        });

        it('should return null when transaction not found', async () => {
            mockTransactionRepositoryInstance.findById.mockResolvedValue(null);

            const result = await transactionService.getTransactionById('non-existent');

            expect(result).toBeNull();
        });
    });

    describe('createTransaction', () => {
        const createRequest = {
            userEmail: 'test@example.com',
            amount: 50.00,
            type: TransactionType.RECEIVE
        };

        it('should create RECEIVE transaction successfully', async () => {
            const mockAccount = createMockAccount();
            const mockTransaction = createMockTransaction(createRequest);

            mockAccountRepositoryInstance.findByEmail.mockResolvedValue(mockAccount);
            mockTransactionRepositoryInstance.create.mockResolvedValue(mockTransaction);

            const result = await transactionService.createTransaction(createRequest);

            expect(result).toEqual(mockTransaction);
            expect(mockAccountRepositoryInstance.findByEmail).toHaveBeenCalledWith('test@example.com');
        });

        it('should validate account exists before creating transaction', async () => {
            mockAccountRepositoryInstance.findByEmail.mockResolvedValue(null);

            await expect(transactionService.createTransaction(createRequest))
                .rejects.toThrow(NotFoundError);

            expect(mockTransactionRepositoryInstance.create).not.toHaveBeenCalled();
        });

        it('should validate sufficient funds for SEND transactions', async () => {
            const sendRequest = { ...createRequest, type: TransactionType.SEND };
            const mockAccount = createMockAccount();

            mockAccountRepositoryInstance.findByEmail.mockResolvedValue(mockAccount);
            mockTransactionRepositoryInstance.calculateBalance.mockResolvedValue(25.00); // Insufficient

            await expect(transactionService.createTransaction(sendRequest))
                .rejects.toThrow(InsufficientFundsError);

            expect(mockTransactionRepositoryInstance.create).not.toHaveBeenCalled();
        });
    });

    describe('transfer', () => {
        const fromAccount = createMockAccount({ userEmail: 'sender@example.com' });
        const toAccount = createMockAccount({ userEmail: 'receiver@example.com' });
        const transferParams = {
            fromEmail: 'sender@example.com',
            toEmail: 'receiver@example.com',
            amount: 50.00
        };

        it('should execute transfer successfully', async () => {
            const mockTransferResult = {
                sendTransaction: createMockTransaction({
                    userEmail: 'sender@example.com',
                    type: TransactionType.SEND
                }),
                receiveTransaction: createMockTransaction({
                    userEmail: 'receiver@example.com',
                    type: TransactionType.RECEIVE
                })
            };

            // Setup mocks
            mockAccountRepositoryInstance.findByEmail
                .mockResolvedValueOnce(fromAccount)
                .mockResolvedValueOnce(toAccount);

            mockTransactionRepositoryInstance.calculateBalance
                .mockResolvedValueOnce(100.00) // From balance check
                .mockResolvedValueOnce(50.00)  // New from balance
                .mockResolvedValueOnce(150.00); // New to balance

            mockTransactionRepositoryInstance.executeTransfer.mockResolvedValue(mockTransferResult);

            const result = await transactionService.transfer(transferParams);

            expect(result).toEqual(mockTransferResult);
            expect(mockTransactionRepositoryInstance.executeTransfer).toHaveBeenCalledWith(transferParams);
        });

        it('should validate sender account exists', async () => {
            mockAccountRepositoryInstance.findByEmail
                .mockResolvedValueOnce(null) // Sender doesn't exist
                .mockResolvedValueOnce(toAccount);

            await expect(transactionService.transfer(transferParams))
                .rejects.toThrow(NotFoundError);

            expect(mockTransactionRepositoryInstance.executeTransfer).not.toHaveBeenCalled();
        });

        it('should validate receiver account exists', async () => {
            mockAccountRepositoryInstance.findByEmail
                .mockResolvedValueOnce(fromAccount)
                .mockResolvedValueOnce(null); // Receiver doesn't exist

            await expect(transactionService.transfer(transferParams))
                .rejects.toThrow(NotFoundError);

            expect(mockTransactionRepositoryInstance.executeTransfer).not.toHaveBeenCalled();
        });

        it('should validate sufficient balance for transfer', async () => {
            mockAccountRepositoryInstance.findByEmail
                .mockResolvedValueOnce(fromAccount)
                .mockResolvedValueOnce(toAccount);

            mockTransactionRepositoryInstance.calculateBalance.mockResolvedValue(25.00); // Insufficient

            await expect(transactionService.transfer(transferParams))
                .rejects.toThrow(InsufficientFundsError);

            expect(mockTransactionRepositoryInstance.executeTransfer).not.toHaveBeenCalled();
        });
    });

    describe('deleteTransaction', () => {
        it('should delete transaction and update balance', async () => {
            const mockTransaction = createMockTransaction();

            mockTransactionRepositoryInstance.findById.mockResolvedValue(mockTransaction);
            mockTransactionRepositoryInstance.calculateBalance.mockResolvedValue(75.00);

            await transactionService.deleteTransaction('test-id');

            expect(mockTransactionRepositoryInstance.findById).toHaveBeenCalledWith('test-id');
            expect(mockTransactionRepositoryInstance.delete).toHaveBeenCalledWith('test-id');
            expect(mockAccountRepositoryInstance.updateBalance).toHaveBeenCalledWith('test@example.com', 75.00);
        });

        it('should throw NotFoundError when transaction does not exist', async () => {
            mockTransactionRepositoryInstance.findById.mockResolvedValue(null);

            await expect(transactionService.deleteTransaction('non-existent'))
                .rejects.toThrow(NotFoundError);

            expect(mockTransactionRepositoryInstance.delete).not.toHaveBeenCalled();
        });
    });

    describe('getAccountBalance', () => {
        it('should calculate balance correctly from transactions', async () => {
            const userEmail = 'test@example.com';
            const mockAccount = createMockAccount({ userEmail, balance: 100.00 });
            const mockTransactions = [
                createMockTransaction({ amount: 50.00, type: TransactionType.RECEIVE }),
                createMockTransaction({ amount: 30.00, type: TransactionType.SEND }),
                createMockTransaction({ amount: 25.00, type: TransactionType.RECEIVE })
            ];

            mockAccountRepositoryInstance.findByEmail.mockResolvedValue(mockAccount);
            mockTransactionRepositoryInstance.findByUserEmail.mockResolvedValue({
                transactions: mockTransactions,
                total: 3
            });

            const result = await transactionService.getAccountBalance(userEmail);

            // Initial balance: 100
            // + 50 (receive) - 30 (send) + 25 (receive) = 145
            expect(result).toBe(145.00);
        });

        it('should throw NotFoundError when account does not exist', async () => {
            const userEmail = 'nonexistent@example.com';
            mockAccountRepositoryInstance.findByEmail.mockResolvedValue(null);

            await expect(transactionService.getAccountBalance(userEmail))
                .rejects.toThrow(NotFoundError);
        });
    });
});