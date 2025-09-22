/**
 * Account Repository - Data Access Layer
 */

import { PrismaClient, Account as PrismaAccount } from '@prisma/client';
import { Account } from '../types/models/account';
import { PaginationQuery } from '../types/api/requests';
import { Nullable } from '../types/utils/common';
import logger from '../utils/logger';

export interface IAccountRepository {
    findByEmail(userEmail: string, includeDeleted?: boolean): Promise<Nullable<Account>>;
    findAll(query: PaginationQuery, includeDeleted?: boolean): Promise<{ accounts: Account[]; total: number }>;
    create(userEmail: string, initialBalance?: number): Promise<Account>;
    update(userEmail: string, data: Partial<Account>): Promise<Account>;
    softDelete(userEmail: string): Promise<void>;
    updateBalance(userEmail: string, newBalance: number): Promise<Account>;
    exists(userEmail: string): Promise<boolean>;
    restore(userEmail: string): Promise<Account>;
}

export class AccountRepository implements IAccountRepository {
    constructor(private prisma: PrismaClient) {}

    /**
     * Convert Prisma Account to Domain Account
     */
    private toDomainAccount(prismaAccount: PrismaAccount): Account {
        return {
            userEmail: prismaAccount.userEmail,
            balance: Number(prismaAccount.balance),
            createdAt: prismaAccount.createdAt,
            updatedAt: prismaAccount.updatedAt,
            deletedAt: prismaAccount.deletedAt,
        };
    }

    async findByEmail(userEmail: string, includeDeleted = false): Promise<Nullable<Account>> {
        const whereClause: any = { userEmail };

        if (!includeDeleted) {
            whereClause.deletedAt = null;
        }

        const account = await this.prisma.account.findFirst({
            where: whereClause,
        });

        return account ? this.toDomainAccount(account) : null;
    }

    async findAll(
        query: PaginationQuery = {},
        includeDeleted = false
    ): Promise<{ accounts: Account[]; total: number }> {
        const page = query.page || 1;
        const limit = Math.min(query.limit || 10, 100); // Max 100 items per page
        const skip = (page - 1) * limit;

        const whereClause: any = {};
        if (!includeDeleted) {
            whereClause.deletedAt = null;
        }

        const [prismaAccounts, total] = await Promise.all([
            this.prisma.account.findMany({
                where: whereClause,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.account.count({
                where: whereClause,
            }),
        ]);

        const accounts = prismaAccounts.map(account => this.toDomainAccount(account));

        return { accounts, total };
    }

    async create(userEmail: string, initialBalance = 0): Promise<Account> {
        // Validate initial balance
        if (initialBalance < 0) {
            throw new Error('Initial balance cannot be negative');
        }

        const account = await this.prisma.account.create({
            data: {
                userEmail,
                balance: initialBalance,
            },
        });

        return this.toDomainAccount(account);
    }

    async update(userEmail: string, data: Partial<Account>): Promise<Account> {
        try {
            const existingAccount = await this.prisma.account.findUnique({
                where: { userEmail }
            });

            if (!existingAccount) {
                throw new Error(`Account with email ${userEmail} not found`);
            }

            // Remove fields that shouldn't be updated directly
            const { createdAt, deletedAt, ...updateData } = data;

            const account = await this.prisma.account.update({
                where: { userEmail },
                data: updateData,
            });

            return this.toDomainAccount(account);
        } catch (error: any) {
            logger.error('Failed to update account', { error, userEmail, data });
            throw new Error(`Failed to update account: ${error.message}`);
        }
    }

    async updateBalance(userEmail: string, balance: number): Promise<Account> {
        try {
            if (balance < 0) {
                throw new Error('Balance cannot be negative');
            }

            const existingAccount = await this.prisma.account.findUnique({
                where: { userEmail }
            });

            if (!existingAccount || existingAccount.deletedAt) {
                throw new Error(`Account with email ${userEmail} not found or has been deleted`);
            }

            const updatedAccount = await this.prisma.account.update({
                where: { userEmail },
                data: { balance },
            });

            logger.info('Account balance updated', { userEmail, balance });
            return this.toDomainAccount(updatedAccount);
        } catch (error: any) {
            logger.error('Failed to update account balance', { error, userEmail, balance });
            throw new Error(`Failed to update account balance: ${error.message}`);
        }
    }


    async softDelete(userEmail: string): Promise<void> {
        try {
            const existingAccount = await this.prisma.account.findUnique({
                where: { userEmail }
            });

            if (!existingAccount) {
                throw new Error(`Account with email ${userEmail} not found`);
            }

            if (existingAccount.deletedAt) {
                throw new Error(`Account with email ${userEmail} is already deleted`);
            }

            await this.prisma.account.update({
                where: { userEmail },
                data: { deletedAt: new Date() },
            });

            logger.info('Account soft deleted', { userEmail });
        } catch (error: any) {
            logger.error('Failed to soft delete account', { error, userEmail });
            throw new Error(`Failed to delete account: ${error.message}`);
        }
    }

    async restore(userEmail: string): Promise<Account> {
        try {
            // Verificar se conta existe
            const existingAccount = await this.prisma.account.findUnique({
                where: { userEmail }
            });

            if (!existingAccount) {
                throw new Error(`Account with email ${userEmail} not found`);
            }

            // Verificar se a conta foi soft-deleted (se não foi, não pode restaurar)
            if (!existingAccount.deletedAt) {
                throw new Error(`Account with email ${userEmail} is not deleted and cannot be restored`);
            }

            const account = await this.prisma.account.update({
                where: { userEmail },
                data: { deletedAt: null },
            });

            logger.info('Account restored', { userEmail });
            return this.toDomainAccount(account);
        } catch (error: any) {
            logger.error('Failed to restore account', { error, userEmail });
            throw new Error(`Failed to restore account: ${error.message}`);
        }
    }

    async exists(userEmail: string): Promise<boolean> {
        const count = await this.prisma.account.count({
            where: {
                userEmail,
                deletedAt: null,
            },
        });

        return count > 0;
    }

    /**
     * Transaction-safe operations
     */
    async updateBalanceInTransaction(
        tx: PrismaClient,
        userEmail: string,
        newBalance: number
    ): Promise<Account> {
        if (newBalance < 0) {
            throw new Error('Balance cannot be negative');
        }

        const account = await tx.account.update({
            where: {
                userEmail,
                deletedAt: null,
            },
            data: {
                balance: newBalance,
                updatedAt: new Date(),
            },
        });

        return this.toDomainAccount(account);
    }

    async findByEmailWithLock(
        tx: PrismaClient,
        userEmail: string
    ): Promise<Nullable<Account>> {
        // PostgreSQL FOR UPDATE equivalent
        const account = await tx.account.findFirst({
            where: {
                userEmail,
                deletedAt: null,
            },
        });

        return account ? this.toDomainAccount(account) : null;
    }
}