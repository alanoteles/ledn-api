/**
 * Account Service - Business Logic Layer
 */

import { PrismaClient } from '@prisma/client';
import { Account } from '../types/models/account';
import { CreateAccountRequest, PaginationQuery } from '../types/api/requests';
import { PaginatedResponse } from '../types/api/responses';
import {
    AccountNotFoundError,
    DuplicateAccountError,
    ValidationError
} from '../types/errors';
import { IAccountRepository, AccountRepository } from '../repositories/AccountRepository';

export interface IAccountService {
    getAccount(userEmail: string): Promise<Account>;
    getAllAccounts(query: PaginationQuery): Promise<PaginatedResponse<Account>>;
    createAccount(data: CreateAccountRequest): Promise<Account>;
    updateAccount(userEmail: string, data: Partial<Account>): Promise<Account>;
    deleteAccount(userEmail: string): Promise<void>;
    restoreAccount(userEmail: string): Promise<Account>;
    checkAccountExists(userEmail: string): Promise<boolean>;
}

export class AccountService implements IAccountService {
    private accountRepository: IAccountRepository;

    constructor(
        prisma: PrismaClient,
        accountRepository?: IAccountRepository
    ) {
        this.accountRepository = accountRepository || new AccountRepository(prisma);
    }

    async getAccount(userEmail: string): Promise<Account> {
        this.validateEmail(userEmail);

        const account = await this.accountRepository.findByEmail(userEmail);

        if (!account) {
            throw new AccountNotFoundError(userEmail);
        }

        return account;
    }

    async getAllAccounts(query: PaginationQuery = {}): Promise<PaginatedResponse<Account>> {
        // Validate pagination parameters
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(Math.max(1, query.limit || 10), 100);

        const { accounts, total } = await this.accountRepository.findAll({ page, limit });

        const totalPages =  Math.ceil(total / limit)

        return {
            success: true,
            data: accounts,
            pagination: {
                page,
                limit,
                total,
                totalPages: totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
            },
        };
    }

    async createAccount(data: CreateAccountRequest): Promise<Account> {
        // Validate input
        this.validateCreateAccountData(data);

        // Check if account already exists
        const existingAccount = await this.accountRepository.findByEmail(data.userEmail, true);
        if (existingAccount && !existingAccount.deletedAt) {
            throw new DuplicateAccountError(data.userEmail);
        }

        // If account was soft-deleted, restore it
        if (existingAccount && existingAccount.deletedAt) {
            return await this.restoreAccount(data.userEmail);
        }

        // Create new account
        const initialBalance = data.initialBalance || 0;
        if (initialBalance < 0) {
            throw new ValidationError('Initial balance cannot be negative');
        }

        const account = await this.accountRepository.create(data.userEmail, initialBalance);

        return account;
    }

    async updateAccount(userEmail: string, data: Partial<Account>): Promise<Account> {
        this.validateEmail(userEmail);

        // Ensure account exists
        await this.getAccount(userEmail);

        // Validate update data
        this.validateUpdateAccountData(data);

        // If trying to update userEmail, check for conflicts
        if (data.userEmail && data.userEmail !== userEmail) {
            const existingAccount = await this.accountRepository.findByEmail(data.userEmail);
            if (existingAccount) {
                throw new DuplicateAccountError(data.userEmail);
            }
        }

        const updatedAccount = await this.accountRepository.update(userEmail, data);

        return updatedAccount;
    }

    async deleteAccount(userEmail: string): Promise<void> {
        this.validateEmail(userEmail);

        // Ensure account exists
        await this.getAccount(userEmail);

        // Soft delete the account
        await this.accountRepository.softDelete(userEmail);
    }

    async restoreAccount(userEmail: string): Promise<Account> {
        this.validateEmail(userEmail);

        // Find the deleted account
        const deletedAccount = await this.accountRepository.findByEmail(userEmail, true);

        if (!deletedAccount) {
            throw new AccountNotFoundError(userEmail);
        }

        if (!deletedAccount.deletedAt) {
            throw new ValidationError('Account is not deleted');
        }

        // Restore the account
        const restoredAccount = await this.accountRepository.restore(userEmail);

        return restoredAccount;
    }

    async checkAccountExists(userEmail: string): Promise<boolean> {
        this.validateEmail(userEmail);
        return await this.accountRepository.exists(userEmail);
    }

    /**
     * Private validation methods
     */
    private validateEmail(userEmail: string): void {
        if (!userEmail || typeof userEmail !== 'string') {
            throw new ValidationError('User email is required');
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(userEmail)) {
            throw new ValidationError('Invalid email format');
        }
    }

    private validateCreateAccountData(data: CreateAccountRequest): void {
        if (!data || typeof data !== 'object') {
            throw new ValidationError('Invalid account data');
        }

        this.validateEmail(data.userEmail);

        if (data.initialBalance !== undefined) {
            if (typeof data.initialBalance !== 'number' || data.initialBalance < 0) {
                throw new ValidationError('Initial balance must be a non-negative number');
            }
        }
    }

    private validateUpdateAccountData(data: Partial<Account>): void {
        if (!data || typeof data !== 'object') {
            throw new ValidationError('Invalid update data');
        }

        // Validate userEmail if provided
        if (data.userEmail !== undefined) {
            this.validateEmail(data.userEmail);
        }

        // Validate balance if provided
        if (data.balance !== undefined) {
            if (typeof data.balance !== 'number' || data.balance < 0) {
                throw new ValidationError('Balance must be a non-negative number');
            }
        }

        // Prevent updating system fields
        if (data.createdAt !== undefined) {
            throw new ValidationError('Cannot update createdAt field');
        }

        if (data.deletedAt !== undefined) {
            throw new ValidationError('Cannot update deletedAt field directly. Use delete/restore methods.');
        }
    }
}