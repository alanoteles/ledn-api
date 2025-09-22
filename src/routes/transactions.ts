/**
 * Transaction routes
 */

import { Router } from 'express';
import { TransactionController } from '../controllers/TransactionController';
import { prisma } from '../config/database';
import {
    validateCreateTransaction,
    validateTransactionParams,
    validateTransactionQuery,
    validateTransfer
} from '../middleware/validation';

const router = Router();
const transactionController = new TransactionController(prisma);

/**
 * @route GET /api/v1/transactions
 * @desc Get all transactions with filtering and pagination
 * @access Public
 * @query page, limit, userEmail, type, startDate, endDate
 */
router.get(
    '/',
    validateTransactionQuery,
    (req, res, next) => transactionController.listTransactions(req, res, next)
);

/**
 * @route GET /api/v1/transactions/:id
 * @desc Get single transaction by ID
 * @access Public
 * @param id - Transaction ID (UUID)
 */
router.get(
    '/:id',
    validateTransactionParams,
    (req, res, next) => transactionController.getTransactionById(req, res, next)
);

/**
 * @route POST /api/v1/transactions
 * @desc Create new transaction (deposit/withdrawal)
 * @access Public
 * @body userEmail, amount, type
 */
router.post(
    '/',
    validateCreateTransaction,
    (req, res, next) => transactionController.createTransaction(req, res, next)
);

/**
 * @route DELETE /api/v1/transactions/:id
 * @desc Soft delete transaction and recalculate balance
 * @access Public
 * @param id - Transaction ID (UUID)
 */
router.delete(
    '/:id',
    validateTransactionParams,
    (req, res, next) => transactionController.deleteTransaction(req, res, next)
);

/**
 * @route POST /api/v1/transfers
 * @desc Transfer money between accounts
 * @access Public
 * @body fromEmail, toEmail, amount
 */
router.post(
    '/transfers',
    validateTransfer,
    (req, res, next) => transactionController.transfer(req, res, next)
);

export default router;