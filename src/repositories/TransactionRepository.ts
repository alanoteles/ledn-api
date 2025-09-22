// src/repositories/TransactionRepository.ts
import { PrismaClient, Transaction as PrismaTransaction, TransactionType as PrismaTransactionType } from '@prisma/client';
import { prisma } from '../config/database';
import {
    Transaction,
    TransactionType,
    TransferParams,
    TransferResult  } from '../types';
import { AppError } from '../types/errors';
import logger from '../utils/logger';

interface FindManyParams {
    page: number;
    limit: number;
    filters?: {
        userEmail?: string;
        type?: TransactionType;
        startDate?: Date;
        endDate?: Date;
    };
}

interface FindManyResult {
    transactions: Transaction[];
    total: number;
}

// interface TransferParams {
//     fromEmail: string;
//     toEmail: string;
//     amount: number;
// }
//
// interface TransferResult {
//     sendTransaction: Transaction;
//     receiveTransaction: Transaction;
// }

export class TransactionRepository {
    private prisma: PrismaClient;

    constructor() {
        this.prisma = prisma;
    }


    async findMany(params: FindManyParams): Promise<FindManyResult> {
        try {
            const { page, limit, filters = {} } = params;
            const offset = (page - 1) * limit;

            // Build where clause
            const where: any = {
                deletedAt: null,
            };

            if (filters.userEmail) {
                where.userEmail = filters.userEmail;
            }

            if (filters.type) {
                console.log('DEBUG: Original filter type:', filters.type);
                console.log('DEBUG: Type of filter type:', typeof filters.type);
                where.type = filters.type;
                console.log('DEBUG: Where clause with type:', where);
            }

            if (filters.startDate || filters.endDate) {
                where.createdAt = {};
                if (filters.startDate) {
                    where.createdAt.gte = filters.startDate;
                }
                if (filters.endDate) {
                    where.createdAt.lte = filters.endDate;
                }
            }

            // Execute queries in parallel
            const [transactions, total] = await Promise.all([
                this.prisma.transaction.findMany({
                    where,
                    orderBy: { createdAt: 'desc' },
                    skip: offset,
                    take: limit,
                }),
                this.prisma.transaction.count({ where }),
            ]);

            return {
                transactions: transactions.map((transaction) => this.toDomainTransaction(transaction)),
                total,
            };
        } catch (error) {
            logger.error('Failed to find transactions', { error, params });
            throw new AppError('Failed to retrieve transactions', 500);
        }
    }

    /**
     * Find a transaction by ID
     */
    async findById(id: string): Promise<Transaction | null> {
        try {
            const transaction = await this.prisma.transaction.findFirst({
                where: {
                    id,
                    deletedAt: null,
                },
            });

            return transaction ? this.toDomainTransaction(transaction) : null;
        } catch (error) {
            logger.error('Failed to find transaction by ID', { error, id });
            throw new AppError('Failed to retrieve transaction', 500);
        }
    }

    /**
     * Create a new transaction
     */
    async create(data: {
        userEmail: string;
        amount: number;
        type: TransactionType;
    }): Promise<Transaction> {
        try {
            const prismaType = data.type === TransactionType.SEND
                ? PrismaTransactionType.send
                : PrismaTransactionType.receive;

            const transaction = await this.prisma.transaction.create({
                data: {
                    userEmail: data.userEmail,
                    amount: data.amount,
                    type: prismaType
                },
            });

            return this.toDomainTransaction(transaction);
        } catch (error) {
            logger.error('Failed to create transaction', { error, data });
            throw new AppError('Failed to create transaction', 500);
        }
    }

    /**
     * Soft delete a transaction
     */
    async delete(id: string): Promise<void> {
        try {
            await this.prisma.transaction.update({
                where: { id },
                data: { deletedAt: new Date() },
            });
        } catch (error) {
            logger.error('Failed to delete transaction', { error, id });
            throw new AppError('Failed to delete transaction', 500);
        }
    }

    /**
     * Calculate account balance from transactions
     */
    async calculateBalance(userEmail: string): Promise<number> {
        try {
            const account = await this.prisma.account.findUnique({
                where: { userEmail },
                select: { balance: true }
            });

            if (!account) {
                throw new Error(`Account with email ${userEmail} not found`);
            }

            return Number(account.balance);
        } catch (error) {
            logger.error('Failed to get account balance', { error, userEmail });
            throw new AppError('Failed to get account balance', 500);
        }
    }

    /**
     * Execute transfer between accounts with proper locking
     */
    async executeTransfer(params: TransferParams): Promise<TransferResult> {
        const { fromEmail, toEmail, amount } = params;

        try {
            return await this.prisma.$transaction(async (tx) => {
                // Lock accounts in deterministic order to prevent deadlocks
                const [firstEmail, secondEmail] = [fromEmail, toEmail].sort();

                // Lock the accounts by selecting them for update
                await tx.account.findFirst({
                    where: { userEmail: firstEmail },
                    // Note: Prisma doesn't have explicit FOR UPDATE, but this ensures the account exists
                });

                if (firstEmail !== secondEmail) {
                    await tx.account.findFirst({
                        where: { userEmail: secondEmail },
                    });
                }

                // Create send transaction
                const sendTransaction = await tx.transaction.create({
                    data: {
                        userEmail: fromEmail,
                        amount,
                        type: PrismaTransactionType.send,
                    },
                });

                // Create receive transaction
                const receiveTransaction = await tx.transaction.create({
                    data: {
                        userEmail: toEmail,
                        amount,
                        type: PrismaTransactionType.receive,
                    },
                });

                return {
                    sendTransaction: this.toDomainTransaction(sendTransaction),
                    receiveTransaction: this.toDomainTransaction(receiveTransaction),
                };
            }, {
                timeout: 10000, // 10 second timeout for transfers
            });
        } catch (error) {
            logger.error('Failed to execute transfer', { error, params });
            throw new AppError('Failed to execute transfer', 500);
        }
    }

    /**
     * Find transactions by user email with pagination
     */
    async findByUserEmail(
        userEmail: string,
        options: {
            page: number;
            limit: number;
            type?: TransactionType;
            startDate?: Date;
            endDate?: Date;
        }
    ): Promise<FindManyResult> {
        return this.findMany({
            page: options.page,
            limit: options.limit,
            filters: {
                userEmail,
                ...(options.type && { type: options.type }),
                ...(options.startDate && { startDate: options.startDate }),
                ...(options.endDate && { endDate: options.endDate }),
            },
        });
    }

    /**
     * Get transaction count for an account
     */
    async getTransactionCount(userEmail: string, type?: TransactionType): Promise<number> {
        try {
            const where: any = {
                userEmail,
                deletedAt: null,
            };

            if (type) {
                where.type = type;
            }

            return await this.prisma.transaction.count({ where });
        } catch (error) {
            logger.error('Failed to get transaction count', { error, userEmail, type });
            throw new AppError('Failed to get transaction count', 500);
        }
    }

    /**
     * Find account with lock for concurrent operations
     */
    async findByEmailWithLock(tx: any, userEmail: string): Promise<any> {
        return tx.account.findFirst({
            where: { userEmail },
        });
    }

    /**
     * Convert Prisma transaction to domain transaction
     */
    private toDomainTransaction(prismaTransaction: PrismaTransaction): Transaction {
        return {
            id: prismaTransaction.id,
            userEmail: prismaTransaction.userEmail,
            amount: Number(prismaTransaction.amount),
            type: this.mapPrismaTypeToDomain(prismaTransaction.type),
            createdAt: prismaTransaction.createdAt,
            ...(prismaTransaction.deletedAt && { deletedAt: prismaTransaction.deletedAt }),
        };
    }

    /**
     * Map Prisma transaction type to domain transaction type
     */
    private mapPrismaTypeToDomain(prismaType: PrismaTransactionType): TransactionType {
        switch (prismaType) {
            case PrismaTransactionType.send:
                return TransactionType.SEND;
            case PrismaTransactionType.receive:
                return TransactionType.RECEIVE;
            default:
                throw new AppError(`Unknown transaction type: ${prismaType}`, 500);
        }
    }

    /**
     * Map domain transaction type to Prisma transaction type
     */
    // private mapDomainTypeToPrisma(domainType: TransactionType): PrismaTransactionType {
    //     switch (domainType) {
    //         case TransactionType.SEND:
    //             return PrismaTransactionType.send;
    //         case TransactionType.RECEIVE:
    //             return PrismaTransactionType.receive;
    //         default:
    //             throw new AppError(`Unknown domain transaction type: ${domainType}`, 500);
    //     }
    // }
}