import {
    Transaction,
    CreateTransactionRequest,
    ListTransactionsParams,
    ListTransactionsResult,
    TransferParams,
    TransferResult
} from '../types';
import { TransactionRepository } from '../repositories/TransactionRepository';
import { AccountRepository } from '../repositories/AccountRepository';
import { InsufficientFundsError, NotFoundError } from '../types/errors';
import logger from '../utils/logger';
import {PrismaClient} from "@prisma/client";


export class TransactionService {
    private transactionRepository: TransactionRepository;
    private accountRepository: AccountRepository;

    constructor(prisma: PrismaClient) {
        this.transactionRepository = new TransactionRepository();
        this.accountRepository = new AccountRepository(prisma);
    }

    /**
     * List transactions with filtering and pagination
     */
    async listTransactions(params: ListTransactionsParams): Promise<ListTransactionsResult> {
        logger.info('Listing transactions with params', params);

        const { transactions, total } = await this.transactionRepository.findMany({
            page: params.page,
            limit: params.limit,
            filters: {
                ...(params.userEmail && { userEmail: params.userEmail }),
                ...(params.type && { type: params.type }),
                ...(params.startDate && { startDate: params.startDate }),
                ...(params.endDate && { endDate: params.endDate }),
            },
        });

        const totalPages = Math.ceil(total / params.limit);

        return {
            transactions,
            pagination: {
                page: params.page,
                limit: params.limit,
                total,
                totalPages,
                hasNext: params.page < totalPages,
                hasPrev: params.page > 1,
            },
        };
    }

    /**
     * Get a transaction by ID
     */
    async getTransactionById(id: string): Promise<Transaction | null> {
        logger.info('Getting transaction by ID', { id });
        return this.transactionRepository.findById(id);
    }

    /**
     * Create a new transaction
     */
    async createTransaction(data: CreateTransactionRequest): Promise<Transaction> {
        logger.info('Creating transaction', data);

        // Verify account exists
        const account = await this.accountRepository.findByEmail(data.userEmail);
        if (!account) {
            throw new NotFoundError(`Account with email ${data.userEmail} not found`);
        }

        // For send transactions, verify sufficient balance
        if (data.type === 'send') {
            const currentBalance = await this.transactionRepository.calculateBalance(data.userEmail);
            if (currentBalance < data.amount) {
                throw new InsufficientFundsError(currentBalance, data.amount);
            }
        }

        const transaction = await this.transactionRepository.create({
            userEmail: data.userEmail,
            amount: data.amount,
            type: data.type,
        });

        console.log('Transaction created, now updating balance...');

        return transaction;
    }

    /**
     * Delete a transaction (soft delete)
     */
    async deleteTransaction(id: string): Promise<void> {
        logger.info('Deleting transaction', { id });

        const transaction = await this.transactionRepository.findById(id);
        if (!transaction) {
            throw new NotFoundError(`Transaction with id ${id} not found`);
        }

        await this.transactionRepository.delete(id);

        // Recalculate account balance
        const newBalance = await this.transactionRepository.calculateBalance(transaction.userEmail);
        await this.accountRepository.updateBalance(transaction.userEmail, newBalance);

        logger.info('Transaction deleted successfully', {
            id,
            userEmail: transaction.userEmail,
            newBalance
        });
    }

    /**
     * Transfer money between accounts
     */
    async transfer(params: TransferParams): Promise<TransferResult> {
        logger.info('Processing transfer', params);

        const { fromEmail, toEmail, amount } = params;

        // Verify both accounts exist
        const [fromAccount, toAccount] = await Promise.all([
            this.accountRepository.findByEmail(fromEmail),
            this.accountRepository.findByEmail(toEmail),
        ]);

        if (!fromAccount) {
            throw new NotFoundError(`Source account with email ${fromEmail} not found`);
        }

        if (!toAccount) {
            throw new NotFoundError(`Destination account with email ${toEmail} not found`);
        }

        // Check sufficient balance
        const fromBalance = await this.transactionRepository.calculateBalance(fromEmail);
        if (fromBalance < amount) {
            throw new InsufficientFundsError(fromBalance, amount);
        }

        // Execute transfer in a transaction
        const result = await this.transactionRepository.executeTransfer({
            fromEmail,
            toEmail,
            amount,
        });

        // Update both account balances
        const [newFromBalance, newToBalance] = await Promise.all([
            this.transactionRepository.calculateBalance(fromEmail),
            this.transactionRepository.calculateBalance(toEmail),
        ]);

        await Promise.all([
            this.accountRepository.updateBalance(fromEmail, newFromBalance),
            this.accountRepository.updateBalance(toEmail, newToBalance),
        ]);

        logger.info('Transfer completed successfully', {
            fromEmail,
            toEmail,
            amount,
            sendTransactionId: result.sendTransaction.id,
            receiveTransactionId: result.receiveTransaction.id,
            newFromBalance,
            newToBalance,
        });

        return result;
    }

    /**
     * Get account balance from transactions
     */
    async getAccountBalance(userEmail: string): Promise<number> {
        const account = await this.accountRepository.findByEmail(userEmail);
        if (!account) {
            throw new NotFoundError(`Account with email ${userEmail} not found`);
        }

        const transactions = await this.transactionRepository.findByUserEmail(userEmail, {
            page: 1,
            limit: 999999
        });

        let balance = account.balance; // Balance inicial

        for (const transaction of transactions.transactions) {
            if (transaction.type ===  'receive') {
                balance += transaction.amount;
            } else {
                balance -= transaction.amount;
            }
        }

        return balance;
    }
}