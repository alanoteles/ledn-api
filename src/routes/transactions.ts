/**
 * Transaction routes
 */
import { transactionRateLimit, transferRateLimit } from '../utils/rateLimiter';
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
 * @swagger
 * /api/v1/transactions:
 *   get:
 *     tags:
 *       - Transactions
 *     summary: List all transactions
 *     description: Retrieve a paginated list of transactions with filtering options
 *     parameters:
 *       - $ref: '#/components/parameters/PageQuery'
 *       - $ref: '#/components/parameters/LimitQuery'
 *       - $ref: '#/components/parameters/UserEmailQuery'
 *       - $ref: '#/components/parameters/TransactionTypeQuery'
 *       - $ref: '#/components/parameters/StartDateQuery'
 *       - $ref: '#/components/parameters/EndDateQuery'
 *     responses:
 *       200:
 *         description: Transactions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     transactions:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Transaction'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    '/',
    validateTransactionQuery,
    (req, res, next) => transactionController.listTransactions(req, res, next)
);

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   get:
 *     tags:
 *       - Transactions
 *     summary: Get transaction by ID
 *     description: Retrieve a specific transaction by its UUID
 *     parameters:
 *       - $ref: '#/components/parameters/TransactionIdParam'
 *     responses:
 *       200:
 *         description: Transaction retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    '/:id',
    validateTransactionParams,
    (req, res, next) => transactionController.getTransactionById(req, res, next)
);

/**
 * @swagger
 * /api/v1/transactions:
 *   post:
 *     tags:
 *       - Transactions
 *     summary: Create new transaction
 *     description: Create a new transaction (deposit or withdrawal)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateTransactionRequest'
 *     responses:
 *       201:
 *         description: Transaction created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Transaction created successfully
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         description: Account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Insufficient funds (for SEND transactions)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 error:
 *                   type: string
 *                   example: Insufficient funds. Available $25.50, Required $100.00
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
    '/',
    transactionRateLimit,
    validateCreateTransaction,
    (req, res, next) => transactionController.createTransaction(req, res, next)
);

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   delete:
 *     tags:
 *       - Transactions
 *     summary: Delete transaction
 *     description: Soft delete a transaction and recalculate account balance
 *     parameters:
 *       - $ref: '#/components/parameters/TransactionIdParam'
 *     responses:
 *       200:
 *         description: Transaction deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Transaction deleted successfully
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.delete(
    '/:id',
    validateTransactionParams,
    (req, res, next) => transactionController.deleteTransaction(req, res, next)
);

/**
 * @swagger
 * /api/v1/transactions/transfers:
 *   post:
 *     tags:
 *       - Transactions
 *     summary: Transfer between accounts
 *     description: Transfer funds from one account to another atomically
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TransferRequest'
 *     responses:
 *       201:
 *         description: Transfer completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Transfer completed successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     sendTransaction:
 *                       $ref: '#/components/schemas/Transaction'
 *                     receiveTransaction:
 *                       $ref: '#/components/schemas/Transaction'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         description: One or both accounts not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Insufficient funds or business rule violation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 error:
 *                   type: string
 *                   example: Insufficient funds for transfer
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
    '/transfers',
    transferRateLimit,
    validateTransfer,
    (req, res, next) => transactionController.transfer(req, res, next)
);

export default router;