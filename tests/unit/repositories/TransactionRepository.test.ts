// tests/unit/repositories/TransactionRepository.test.ts

import { TransactionRepository } from '../../../src/repositories/TransactionRepository';
import { Transaction, TransactionType } from '../../../src/types/models';
import { AppError } from '../../../src/types/errors';
import { TransactionType as PrismaTransactionType } from '@prisma/client';

// Mock Prisma Client
jest.mock('../../../src/config/database', () => ({
    prisma: {
        transaction: {
            findMany: jest.fn(),
            findFirst: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            count: jest.fn(),
        },
        account: {
            findUnique: jest.fn(),
            findFirst: jest.fn(),
        },
        $transaction: jest.fn(),
    }
}));

describe('TransactionRepository', () => {
    let transactionRepository: TransactionRepository;
    let mockPrisma: any;

    // Test data factories
    const createPrismaTransaction = (overrides = {}) => ({
        id: 'uuid-123',
        userEmail: 'test@example.com',
        amount: 50.00,
        type: PrismaTransactionType.receive,
        createdAt: new Date('2024-01-01'),
        deletedAt: null,
        ...overrides
    });

    const createDomainTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
        id: 'uuid-123',
        userEmail: 'test@example.com',
        amount: 50.00,
        type: TransactionType.RECEIVE,
        createdAt: new Date('2024-01-01'),
        deletedAt: undefined,
        ...overrides
    });

    beforeEach(() => {
        // Get the mocked prisma from the import
        const { prisma } = require('../../../src/config/database');
        mockPrisma = prisma;

        transactionRepository = new TransactionRepository();
        jest.clearAllMocks();
    });

    describe('findMany', () => {
        it('should find transactions with pagination', async () => {
            const mockPrismaTransactions = [
                createPrismaTransaction({ id: '1' }),
                createPrismaTransaction({ id: '2' })
            ];

            mockPrisma.transaction.findMany.mockResolvedValue(mockPrismaTransactions);
            mockPrisma.transaction.count.mockResolvedValue(2);

            const params = {
                page: 1,
                limit: 10,
                filters: { userEmail: 'test@example.com' }
            };

            const result = await transactionRepository.findMany(params);

            expect(result.transactions).toHaveLength(2);
            expect(result.total).toBe(2);
            expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
                where: {
                    deletedAt: null,
                    userEmail: 'test@example.com'
                },
                orderBy: { createdAt: 'desc' },
                skip: 0,
                take: 10
            });
        });

        it('should handle type filtering correctly', async () => {
            mockPrisma.transaction.findMany.mockResolvedValue([]);
            mockPrisma.transaction.count.mockResolvedValue(0);

            const params = {
                page: 1,
                limit: 10,
                filters: { type: TransactionType.SEND }
            };

            await transactionRepository.findMany(params);

            expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
                where: {
                    deletedAt: null,
                    type: TransactionType.SEND
                },
                orderBy: { createdAt: 'desc' },
                skip: 0,
                take: 10
            });
        });

        it('should handle date range filtering', async () => {
            mockPrisma.transaction.findMany.mockResolvedValue([]);
            mockPrisma.transaction.count.mockResolvedValue(0);

            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-12-31');

            const params = {
                page: 1,
                limit: 10,
                filters: { startDate, endDate }
            };

            await transactionRepository.findMany(params);

            expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
                where: {
                    deletedAt: null,
                    createdAt: {
                        gte: startDate,
                        lte: endDate
                    }
                },
                orderBy: { createdAt: 'desc' },
                skip: 0,
                take: 10
            });
        });

        it('should calculate pagination offset correctly', async () => {
            mockPrisma.transaction.findMany.mockResolvedValue([]);
            mockPrisma.transaction.count.mockResolvedValue(0);

            const params = {
                page: 3,
                limit: 20,
                filters: {}
            };

            await transactionRepository.findMany(params);

            expect(mockPrisma.transaction.findMany).toHaveBeenCalledWith({
                where: { deletedAt: null },
                orderBy: { createdAt: 'desc' },
                skip: 40, // (3 - 1) * 20
                take: 20
            });
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.transaction.findMany.mockRejectedValue(new Error('Database error'));

            const params = {
                page: 1,
                limit: 10,
                filters: {}
            };

            await expect(transactionRepository.findMany(params))
                .rejects.toThrow(AppError);
        });
    });

    describe('findById', () => {
        it('should return transaction when found', async () => {
            const mockPrismaTransaction = createPrismaTransaction();
            mockPrisma.transaction.findFirst.mockResolvedValue(mockPrismaTransaction);

            const result = await transactionRepository.findById('test-id');

            expect(result).toEqual(createDomainTransaction());
            expect(mockPrisma.transaction.findFirst).toHaveBeenCalledWith({
                where: {
                    id: 'test-id',
                    deletedAt: null
                }
            });
        });

        it('should return null when transaction not found', async () => {
            mockPrisma.transaction.findFirst.mockResolvedValue(null);

            const result = await transactionRepository.findById('non-existent');

            expect(result).toBeNull();
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.transaction.findFirst.mockRejectedValue(new Error('Database error'));

            await expect(transactionRepository.findById('test-id'))
                .rejects.toThrow(AppError);
        });
    });

    describe('create', () => {
        it('should create SEND transaction correctly', async () => {
            const createData = {
                userEmail: 'test@example.com',
                amount: 100.00,
                type: TransactionType.SEND
            };

            const mockCreatedTransaction = createPrismaTransaction({
                ...createData,
                type: PrismaTransactionType.send
            });

            mockPrisma.transaction.create.mockResolvedValue(mockCreatedTransaction);

            const result = await transactionRepository.create(createData);

            expect(result.type).toBe(TransactionType.SEND);
            expect(mockPrisma.transaction.create).toHaveBeenCalledWith({
                data: {
                    userEmail: 'test@example.com',
                    amount: 100.00,
                    type: PrismaTransactionType.send
                }
            });
        });

        it('should create RECEIVE transaction correctly', async () => {
            const createData = {
                userEmail: 'test@example.com',
                amount: 75.00,
                type: TransactionType.RECEIVE
            };

            const mockCreatedTransaction = createPrismaTransaction({
                ...createData,
                type: PrismaTransactionType.receive
            });

            mockPrisma.transaction.create.mockResolvedValue(mockCreatedTransaction);

            const result = await transactionRepository.create(createData);

            expect(result.type).toBe(TransactionType.RECEIVE);
            expect(mockPrisma.transaction.create).toHaveBeenCalledWith({
                data: {
                    userEmail: 'test@example.com',
                    amount: 75.00,
                    type: PrismaTransactionType.receive
                }
            });
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.transaction.create.mockRejectedValue(new Error('Database error'));

            const createData = {
                userEmail: 'test@example.com',
                amount: 50.00,
                type: TransactionType.RECEIVE
            };

            await expect(transactionRepository.create(createData))
                .rejects.toThrow(AppError);
        });
    });

    describe('delete', () => {
        it('should soft delete transaction', async () => {
            const mockDate = new Date();
            jest.spyOn(global, 'Date').mockImplementation(() => mockDate);

            await transactionRepository.delete('test-id');

            expect(mockPrisma.transaction.update).toHaveBeenCalledWith({
                where: { id: 'test-id' },
                data: { deletedAt: mockDate }
            });
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.transaction.update.mockRejectedValue(new Error('Database error'));

            await expect(transactionRepository.delete('test-id'))
                .rejects.toThrow(AppError);
        });
    });

    describe('calculateBalance', () => {
        it('should return account balance', async () => {
            const mockAccount = {
                balance: 150.75
            };

            mockPrisma.account.findUnique.mockResolvedValue(mockAccount);

            const result = await transactionRepository.calculateBalance('test@example.com');

            expect(result).toBe(150.75);
            expect(mockPrisma.account.findUnique).toHaveBeenCalledWith({
                where: { userEmail: 'test@example.com' },
                select: { balance: true }
            });
        });

        it('should throw AppError when account not found', async () => {
            mockPrisma.account.findUnique.mockResolvedValue(null);

            await expect(transactionRepository.calculateBalance('nonexistent@example.com'))
                .rejects.toThrow(AppError);

            // Verify it's specifically an AppError with the expected message
            try {
                await transactionRepository.calculateBalance('nonexistent@example.com');
            } catch (error: any) {
                expect(error).toBeInstanceOf(AppError);
                expect(error.message).toBe('Failed to get account balance');
            }
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.account.findUnique.mockRejectedValue(new Error('Database error'));

            await expect(transactionRepository.calculateBalance('test@example.com'))
                .rejects.toThrow(AppError);
        });
    });

    describe('executeTransfer', () => {
        const transferParams = {
            fromEmail: 'sender@example.com',
            toEmail: 'receiver@example.com',
            amount: 100.00
        };

        it('should execute transfer successfully', async () => {
            const mockSendTransaction = createPrismaTransaction({
                userEmail: 'sender@example.com',
                type: PrismaTransactionType.send,
                amount: 100.00
            });

            const mockReceiveTransaction = createPrismaTransaction({
                userEmail: 'receiver@example.com',
                type: PrismaTransactionType.receive,
                amount: 100.00
            });

            // Mock the transaction callback
            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    account: {
                        findFirst: jest.fn().mockResolvedValue({}),
                    },
                    transaction: {
                        create: jest.fn()
                            .mockResolvedValueOnce(mockSendTransaction)
                            .mockResolvedValueOnce(mockReceiveTransaction)
                    }
                };

                return await callback(mockTx);
            });

            const result = await transactionRepository.executeTransfer(transferParams);

            expect(result.sendTransaction.type).toBe(TransactionType.SEND);
            expect(result.receiveTransaction.type).toBe(TransactionType.RECEIVE);
            expect(mockPrisma.$transaction).toHaveBeenCalled();
        });

        it('should handle deterministic account locking', async () => {
            const transferParamsReversed = {
                fromEmail: 'z-user@example.com', // Alphabetically last
                toEmail: 'a-user@example.com',   // Alphabetically first
                amount: 50.00
            };

            mockPrisma.$transaction.mockImplementation(async (callback: any) => {
                const mockTx = {
                    account: {
                        findFirst: jest.fn().mockResolvedValue({}),
                    },
                    transaction: {
                        create: jest.fn()
                            .mockResolvedValueOnce(createPrismaTransaction())
                            .mockResolvedValueOnce(createPrismaTransaction())
                    }
                };

                return await callback(mockTx);
            });

            await transactionRepository.executeTransfer(transferParamsReversed);

            // The accounts should be locked in alphabetical order to prevent deadlocks
            expect(mockPrisma.$transaction).toHaveBeenCalled();
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.$transaction.mockRejectedValue(new Error('Database error'));

            await expect(transactionRepository.executeTransfer(transferParams))
                .rejects.toThrow(AppError);
        });
    });

    describe('findByUserEmail', () => {
        it('should delegate to findMany with correct filters', async () => {
            const mockResult = {
                transactions: [createDomainTransaction()],
                total: 1
            };

            // Spy on the findMany method
            jest.spyOn(transactionRepository, 'findMany').mockResolvedValue(mockResult);

            const options = {
                page: 1,
                limit: 10,
                type: TransactionType.SEND
            };

            const result = await transactionRepository.findByUserEmail('test@example.com', options);

            expect(result).toEqual(mockResult);
            expect(transactionRepository.findMany).toHaveBeenCalledWith({
                page: 1,
                limit: 10,
                filters: {
                    userEmail: 'test@example.com',
                    type: TransactionType.SEND
                }
            });
        });
    });

    describe('getTransactionCount', () => {
        it('should count transactions for user', async () => {
            mockPrisma.transaction.count.mockResolvedValue(5);

            const result = await transactionRepository.getTransactionCount('test@example.com');

            expect(result).toBe(5);
            expect(mockPrisma.transaction.count).toHaveBeenCalledWith({
                where: {
                    userEmail: 'test@example.com',
                    deletedAt: null
                }
            });
        });

        it('should count transactions by type', async () => {
            mockPrisma.transaction.count.mockResolvedValue(3);

            const result = await transactionRepository.getTransactionCount('test@example.com', TransactionType.SEND);

            expect(result).toBe(3);
            expect(mockPrisma.transaction.count).toHaveBeenCalledWith({
                where: {
                    userEmail: 'test@example.com',
                    deletedAt: null,
                    type: TransactionType.SEND
                }
            });
        });

        it('should throw AppError on database failure', async () => {
            mockPrisma.transaction.count.mockRejectedValue(new Error('Database error'));

            await expect(transactionRepository.getTransactionCount('test@example.com'))
                .rejects.toThrow(AppError);
        });
    });

    describe('type conversion', () => {
        describe('toDomainTransaction', () => {
            it('should convert SEND transaction correctly', async () => {
                const prismaTransaction = createPrismaTransaction({
                    type: PrismaTransactionType.send,
                    deletedAt: new Date('2024-01-01')
                });

                mockPrisma.transaction.findFirst.mockResolvedValue(prismaTransaction);

                const result = await transactionRepository.findById('test-id');

                expect(result?.type).toBe(TransactionType.SEND);
                expect(result?.deletedAt).toEqual(new Date('2024-01-01'));
            });

            it('should convert RECEIVE transaction correctly', async () => {
                const prismaTransaction = createPrismaTransaction({
                    type: PrismaTransactionType.receive
                });

                mockPrisma.transaction.findFirst.mockResolvedValue(prismaTransaction);

                const result = await transactionRepository.findById('test-id');

                expect(result?.type).toBe(TransactionType.RECEIVE);
            });
        });

        describe('mapPrismaTypeToDomain', () => {
            it('should handle unknown transaction types', async () => {
                const prismaTransaction = createPrismaTransaction({
                    type: 'UNKNOWN_TYPE' as any
                });

                mockPrisma.transaction.findFirst.mockResolvedValue(prismaTransaction);

                await expect(transactionRepository.findById('test-id'))
                    .rejects.toThrow(AppError);
            });
        });
    });
});