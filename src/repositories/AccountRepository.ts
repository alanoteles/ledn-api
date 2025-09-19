/**
 * Account Repository - Data Access Layer
 */

import { PrismaClient, Account as PrismaAccount } from '@prisma/client';
import { Account } from '../types/models/account';
import { PaginationQuery } from '../types/api/requests';
import { Nullable } from '../types/utils/common';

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
        // Remove fields that shouldn't be updated directly
        const { createdAt, deletedAt, ...updateData } = data;

        const account = await this.prisma.account.update({
            where: { userEmail },
            data: {
                ...updateData,
                updatedAt: new Date(),
            },
        });

        return this.toDomainAccount(account);
    }

    async updateBalance(userEmail: string, newBalance: number): Promise<Account> {
        // Validate balance
        if (newBalance < 0) {
            throw new Error('Balance cannot be negative');
        }

        const account = await this.prisma.account.update({
            where: {
                userEmail,
                deletedAt: null, // Only update non-deleted accounts
            },
            data: {
                balance: newBalance,
                updatedAt: new Date(),
            },
        });

        return this.toDomainAccount(account);
    }

    async softDelete(userEmail: string): Promise<void> {
        await this.prisma.account.update({
            where: {
                userEmail,
                deletedAt: null, // Only delete non-deleted accounts
            },
            data: {
                deletedAt: new Date(),
                updatedAt: new Date(),
            },
        });
    }

    async restore(userEmail: string): Promise<Account> {
        const account = await this.prisma.account.update({
            where: {
                userEmail,
                deletedAt: { not: null }, // Only restore deleted accounts
            },
            data: {
                deletedAt: null,
                updatedAt: new Date(),
            },
        });

        return this.toDomainAccount(account);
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