/**
 * Account Controller - HTTP Request Handler
 */

import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { Account } from '../types/models/account';
import { CreateAccountRequest, PaginationQuery } from '../types/api/requests';
import { ApiResponse, PaginatedResponse } from '../types/api/responses';
import { IAccountService, AccountService } from '../services/AccountService';
import logger from '../utils/logger';
import {NotFoundError} from "../types";
import {TransactionService} from "../services/TransactionService";

export interface AccountParamsRequest extends Request {
    params: {
        userEmail: string;
    };
}

export interface CreateAccountRequestBody extends Request {
    body: CreateAccountRequest;
}

export interface UpdateAccountRequestBody extends Request {
    body: Partial<Account>;
}


export class AccountController {
    private accountService: IAccountService;
    private transactionService: TransactionService;

    constructor(
        prisma: PrismaClient,
        accountService?: IAccountService
    ) {
        this.accountService = accountService || new AccountService(prisma);
        this.transactionService = new TransactionService(prisma);
    }

    /**
     * GET /api/v1/accounts
     * Get all accounts with pagination
     */
    async getAllAccounts(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const query: PaginationQuery = req.query;

            logger.info('Getting all accounts', {
                query,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            const result: PaginatedResponse<Account> = await this.accountService.getAllAccounts(query);

            const response: ApiResponse<PaginatedResponse<Account>> = {
                success: true,
                data: result,
                message: `Retrieved ${result.data.length} accounts`
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Error getting all accounts', {
                error: error instanceof Error ? error.message : 'Unknown error',
                query: req.query,
                ip: req.ip
            });
            next(error);
        }
    }

    /**
     * GET /api/v1/accounts/:userEmail
     * Get single account by email
     */
    async getAccount(
        req: AccountParamsRequest,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { userEmail } = req.params;

            logger.info('Getting account', {
                userEmail,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            const account = await this.accountService.getAccount(userEmail);
            if (!account) {
                throw new NotFoundError(`Account with email ${userEmail} not found`);
            }

            // Calcular balance atual baseado nas transações
            const currentBalance = await this.transactionService.getAccountBalance(userEmail);

            // Retornar account com balance atualizado
            const accountWithCurrentBalance = {
                ...account,
                balance: currentBalance
            };

            const response: ApiResponse<Account> = {
                success: true,
                data: accountWithCurrentBalance,
                message: 'Account retrieved successfully'
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Error getting account', {
                error: error instanceof Error ? error.message : 'Unknown error',
                userEmail: req.params.userEmail,
                ip: req.ip
            });
            next(error);
        }
    }

    /**
     * POST /api/v1/accounts
     * Create new account
     */
    async createAccount(
        req: CreateAccountRequestBody,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const accountData: CreateAccountRequest = req.body;

            logger.info('Creating account', {
                userEmail: accountData.userEmail,
                initialBalance: accountData.initialBalance,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            const account = await this.accountService.createAccount(accountData);

            const response: ApiResponse<Account> = {
                success: true,
                data: account,
                message: 'Account created successfully'
            };

            res.status(201).json(response);
        } catch (error) {
            logger.error('Error creating account', {
                error: error instanceof Error ? error.message : 'Unknown error',
                accountData: req.body,
                ip: req.ip
            });
            next(error);
        }
    }

    /**
     * PUT /api/v1/accounts/:userEmail
     * Update account
     */
    async updateAccount(
        req: AccountParamsRequest & UpdateAccountRequestBody,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { userEmail } = req.params;
            const updateData: Partial<Account> = req.body;

            logger.info('Updating account', {
                userEmail,
                updateData,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            const account = await this.accountService.updateAccount(userEmail, updateData);

            const response: ApiResponse<Account> = {
                success: true,
                data: account,
                message: 'Account updated successfully'
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Error updating account', {
                error: error instanceof Error ? error.message : 'Unknown error',
                userEmail: req.params.userEmail,
                updateData: req.body,
                ip: req.ip
            });
            next(error);
        }
    }

    /**
     * DELETE /api/v1/accounts/:userEmail
     * Soft delete account
     */
    async deleteAccount(
        req: AccountParamsRequest,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { userEmail } = req.params;

            logger.info('Deleting account', {
                userEmail,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            await this.accountService.deleteAccount(userEmail);

            const response: ApiResponse = {
                success: true,
                message: 'Account deleted successfully'
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Error deleting account', {
                error: error instanceof Error ? error.message : 'Unknown error',
                userEmail: req.params.userEmail,
                ip: req.ip
            });
            next(error);
        }
    }

    /**
     * POST /api/v1/accounts/:userEmail/restore
     * Restore soft-deleted account
     */
    async restoreAccount(
        req: AccountParamsRequest,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { userEmail } = req.params;

            logger.info('Restoring account', {
                userEmail,
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });

            const account = await this.accountService.restoreAccount(userEmail);

            const response: ApiResponse<Account> = {
                success: true,
                data: account,
                message: 'Account restored successfully'
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Error restoring account', {
                error: error instanceof Error ? error.message : 'Unknown error',
                userEmail: req.params.userEmail,
                ip: req.ip
            });
            next(error);
        }
    }

    /**
     * HEAD /api/v1/accounts/:userEmail
     * Check if account exists
     */
    async checkAccountExists(
        req: AccountParamsRequest,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { userEmail } = req.params;

            const exists = await this.accountService.checkAccountExists(userEmail);

            if (exists) {
                res.status(200).end();
            } else {
                res.status(404).end();
            }
        } catch (error) {
            logger.error('Error checking account existence', {
                error: error instanceof Error ? error.message : 'Unknown error',
                userEmail: req.params.userEmail,
                ip: req.ip
            });
            next(error);
        }
    }
}