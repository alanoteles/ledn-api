// src/controllers/TransactionController.ts
import {NextFunction, Request, Response} from 'express';
import {PrismaClient} from '@prisma/client';
import {TransactionService} from '../services/TransactionService';
import {AccountService} from '../services/AccountService';
import {ApiResponse, CreateTransactionRequest} from '../types/api';
import {PaginatedResponse} from '../types/api/responses';
import logger from '../utils/logger';
import {NotFoundError} from '../types/errors';
import {TransactionType} from "../types";

export class TransactionController {
    private transactionService: TransactionService;
    private accountService: AccountService;

    constructor(prisma: PrismaClient) {
        this.transactionService = new TransactionService(prisma);
        this.accountService = new AccountService(prisma);
    }

    /**
     * List all transactions with optional filtering
     */
    public listTransactions = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { page = 1, limit = 10, userEmail, type, startDate, endDate } = req.query;

            logger.info('Listing transactions', {
                page,
                limit,
                userEmail,
                type,
                startDate,
                endDate
            });

            // Convert string to TransactionType
            const parseTransactionType = (typeString: string | undefined): TransactionType | undefined => {
                if (!typeString) return undefined;

                switch (typeString.toLowerCase()) {
                    case 'send':
                        return TransactionType.SEND;
                    case 'receive':
                        return TransactionType.RECEIVE;
                    default:
                        return undefined;
                }
            };

            const pageNum = Math.max(1, Number(page) || 1);
            const limitNum = Math.max(1, Math.min(100, Number(limit) || 10));

            const result = await this.transactionService.listTransactions({
                page: pageNum,
                limit: limitNum,
                userEmail: userEmail as string,
                type: parseTransactionType(type as string),
                startDate: startDate ? new Date(startDate as string) : undefined,
                endDate: endDate ? new Date(endDate as string) : undefined,
            });

            const response: PaginatedResponse<any> = {
                success: true,
                data: result.transactions,
                pagination: {
                    page: result.pagination.page,
                    limit: result.pagination.limit,
                    total: result.pagination.total,
                    totalPages: result.pagination.totalPages,
                    hasNext: result.pagination.hasNext,
                    hasPrev: result.pagination.hasPrev,
                },
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Failed to list transactions', { error });
            next(error);
        }
    };

    /**
     * Get a specific transaction by ID
     */
    public getTransactionById = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { id } = req.params;

            logger.info('Getting transaction by ID', { id });

            const transaction = await this.transactionService.getTransactionById(id);

            if (!transaction) {
                throw new NotFoundError(`Transaction with id ${id} not found`);
            }

            const response: ApiResponse = {
                success: true,
                data: transaction,
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Failed to get transaction by ID', { id: req.params.id, error });
            next(error);
        }
    };

    /**
     * Create a new transaction
     */
    public createTransaction = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { userEmail, amount, type } = req.body as CreateTransactionRequest;

            logger.info('Creating transaction', { userEmail, amount, type });

            const transaction = await this.transactionService.createTransaction({
                userEmail,
                amount,
                type,
            });

            const response: ApiResponse = {
                success: true,
                data: transaction,
            };

            res.status(201).json(response);
        } catch (error) {
            logger.error('Failed to create transaction', { body: req.body, error });
            next(error);
        }
    };

    /**
     * Delete a transaction
     */
    public deleteTransaction = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { id } = req.params;

            logger.info('Deleting transaction', { id });

            await this.transactionService.deleteTransaction(id);

            const response: ApiResponse = {
                success: true,
                message: 'Transaction deleted successfully',
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Failed to delete transaction', { id: req.params.id, error });
            next(error);
        }
    };

    /**
     * Get all transactions for a specific account
     */
    public getAccountTransactions = async (
        req: Request<{ userEmail: string }>,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { userEmail } = req.params;
            const { page = 1, limit = 10, type, startDate, endDate } = req.query;

            logger.info('Getting account transactions', {
                userEmail,
                page,
                limit,
                type,
                startDate,
                endDate
            });

            // Verify account exists
            const account = await this.accountService.getAccount(userEmail);
            if (!account) {
                throw new NotFoundError(`Account with email ${userEmail} not found`);
            }

            // Função para converter string para TransactionType
            const parseTransactionType = (typeString: string | undefined): TransactionType | undefined => {
                if (!typeString) return undefined;

                switch (typeString.toLowerCase()) {
                    case 'send':
                        return TransactionType.SEND;
                    case 'receive':
                        return TransactionType.RECEIVE;
                    default:
                        return undefined;
                }
            };

            const result = await this.transactionService.listTransactions({
                page: Number(page),
                limit: Number(limit),
                userEmail,
                type: parseTransactionType(type as string),
                startDate: startDate ? new Date(startDate as string) : undefined,
                endDate: endDate ? new Date(endDate as string) : undefined,
            });

            const response: PaginatedResponse<any> = {
                success: true,
                data: result.transactions,
                pagination: {
                    page: result.pagination.page,
                    limit: result.pagination.limit,
                    total: result.pagination.total,
                    totalPages: result.pagination.totalPages,
                    hasNext: result.pagination.hasNext,
                    hasPrev: result.pagination.hasPrev,
                },
            };

            res.status(200).json(response);
        } catch (error) {
            logger.error('Failed to get account transactions', {
                userEmail: req.params.userEmail,
                error
            });
            next(error);
        }
    };

    /**
     * Deposit money into an account
     */
    public deposit = async (
        req: Request<{ userEmail: string }>,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { userEmail } = req.params;
            const { amount } = req.body;

            logger.info('Processing deposit', { userEmail, amount });

            // Verify account exists
            const account = await this.accountService.getAccount(userEmail);
            if (!account) {
                throw new NotFoundError(`Account with email ${userEmail} not found`);
            }

            const transaction = await this.transactionService.createTransaction({
                userEmail,
                amount,
                type: TransactionType.RECEIVE,
            });

            const response: ApiResponse = {
                success: true,
                data: transaction,
            };

            res.status(201).json(response);
        } catch (error) {
            logger.error('Failed to process deposit', {
                userEmail: req.params.userEmail,
                body: req.body,
                error
            });
            next(error);
        }
    };

    /**
     * Withdraw money from an account
     */
    public withdraw = async (
        req: Request<{ userEmail: string }>,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { userEmail } = req.params;
            const { amount } = req.body;

            logger.info('Processing withdrawal', { userEmail, amount });

            // Verify account exists and has sufficient balance
            const account = await this.accountService.getAccount(userEmail);
            if (!account) {
                throw new NotFoundError(`Account with email ${userEmail} not found`);
            }

            const transaction = await this.transactionService.createTransaction({
                userEmail,
                amount,
                type: TransactionType.SEND,
            });

            const response: ApiResponse = {
                success: true,
                data: transaction,
            };

            res.status(201).json(response);
        } catch (error) {
            logger.error('Failed to process withdrawal', {
                userEmail: req.params.userEmail,
                body: req.body,
                error
            });
            next(error);
        }
    };

    /**
     * Transfer money between accounts
     */
    public transfer = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { fromEmail, toEmail, amount } = req.body;

            logger.info('Processing transfer', { fromEmail, toEmail, amount });

            // Validate accounts exist
            const [fromAccount, toAccount] = await Promise.all([
                this.accountService.getAccount(fromEmail),
                this.accountService.getAccount(toEmail),
            ]);

            if (!fromAccount) {
                throw new NotFoundError(`Source account with email ${fromEmail} not found`);
            }

            if (!toAccount) {
                throw new NotFoundError(`Destination account with email ${toEmail} not found`);
            }

            const { sendTransaction, receiveTransaction } = await this.transactionService.transfer({
                fromEmail,
                toEmail,
                amount,
            });

            const response: ApiResponse = {
                success: true,
                data: {
                    transferId: sendTransaction.id,
                    fromEmail,
                    toEmail,
                    amount,
                    sendTransaction,
                    receiveTransaction,
                    timestamp: sendTransaction.createdAt,
                },
            };

            res.status(201).json(response);
        } catch (error) {
            logger.error('Failed to process transfer', { body: req.body, error });
            next(error);
        }
    };
}