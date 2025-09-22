/**
 * Account routes
 */

import { Router } from 'express';
import { AccountController } from '../controllers/AccountController';
import { TransactionController } from '../controllers/TransactionController';
import { prisma } from '../config/database';
import {
    validateCreateAccount,
    validateUpdateAccount,
    validateAccountParams,
    validatePagination,
    validateAccountTransactionQuery,
    validateDepositWithdraw
} from '../middleware/validation';

const router = Router();
const accountController = new AccountController(prisma);
const transactionController = new TransactionController(prisma);

/**
 * @swagger
 * /api/v1/accounts:
 *   get:
 *     tags:
 *       - Accounts
 *     summary: List all accounts
 *     description: Retrieve a paginated list of all accounts with optional filtering
 *     parameters:
 *       - $ref: '#/components/parameters/PageQuery'
 *       - $ref: '#/components/parameters/LimitQuery'
 *     responses:
 *       200:
 *         description: Accounts retrieved successfully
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
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Account'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    '/',
    validatePagination,
    (req, res, next) => accountController.getAllAccounts(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}:
 *   get:
 *     tags:
 *       - Accounts
 *     summary: Get account by email
 *     description: Retrieve account details with real-time balance calculation
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     responses:
 *       200:
 *         description: Account retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Account'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    '/:userEmail',
    validateAccountParams,
    (req, res, next) => accountController.getAccount(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts:
 *   post:
 *     tags:
 *       - Accounts
 *     summary: Create new account
 *     description: Create a new user account with optional initial balance
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateAccountRequest'
 *     responses:
 *       201:
 *         description: Account created successfully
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
 *                   example: Account created successfully
 *                 data:
 *                   $ref: '#/components/schemas/Account'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
    '/',
    validateCreateAccount,
    (req, res, next) => accountController.createAccount(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}:
 *   put:
 *     tags:
 *       - Accounts
 *     summary: Update account
 *     description: Update account email or balance
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateAccountRequest'
 *     responses:
 *       200:
 *         description: Account updated successfully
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
 *                   example: Account updated successfully
 *                 data:
 *                   $ref: '#/components/schemas/Account'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.put(
    '/:userEmail',
    validateAccountParams,
    validateUpdateAccount,
    (req, res, next) => accountController.updateAccount(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}:
 *   delete:
 *     tags:
 *       - Accounts
 *     summary: Delete account
 *     description: Soft delete an account (can be restored)
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     responses:
 *       200:
 *         description: Account deleted successfully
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
 *                   example: Account deleted successfully
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.delete(
    '/:userEmail',
    validateAccountParams,
    (req, res, next) => accountController.deleteAccount(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}/restore:
 *   post:
 *     tags:
 *       - Accounts
 *     summary: Restore deleted account
 *     description: Restore a soft-deleted account
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     responses:
 *       200:
 *         description: Account restored successfully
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
 *                   example: Account restored successfully
 *                 data:
 *                   $ref: '#/components/schemas/Account'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
    '/:userEmail/restore',
    validateAccountParams,
    (req, res, next) => accountController.restoreAccount(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}:
 *   head:
 *     tags:
 *       - Accounts
 *     summary: Check account existence
 *     description: Check if an account exists without returning data
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     responses:
 *       200:
 *         description: Account exists
 *       404:
 *         description: Account not found
 */
router.head(
    '/:userEmail',
    validateAccountParams,
    (req, res, next) => accountController.checkAccountExists(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}/transactions:
 *   get:
 *     tags:
 *       - Account Transactions
 *     summary: Get account transactions
 *     description: Retrieve all transactions for a specific account
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *       - $ref: '#/components/parameters/PageQuery'
 *       - $ref: '#/components/parameters/LimitQuery'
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
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
    '/:userEmail/transactions',
    validateAccountParams,
    validateAccountTransactionQuery,
    (req, res, next) => transactionController.getAccountTransactions(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}/deposit:
 *   post:
 *     tags:
 *       - Account Transactions
 *     summary: Deposit to account
 *     description: Add funds to an account
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/DepositWithdrawRequest'
 *     responses:
 *       201:
 *         description: Deposit completed successfully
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
 *                   example: Deposit completed successfully
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
    '/:userEmail/deposit',
    validateAccountParams,
    validateDepositWithdraw,
    (req, res, next) => transactionController.deposit(req as any, res, next)
);

/**
 * @swagger
 * /api/v1/accounts/{userEmail}/withdraw:
 *   post:
 *     tags:
 *       - Account Transactions
 *     summary: Withdraw from account
 *     description: Remove funds from an account (requires sufficient balance)
 *     parameters:
 *       - $ref: '#/components/parameters/EmailParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/DepositWithdrawRequest'
 *     responses:
 *       201:
 *         description: Withdrawal completed successfully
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
 *                   example: Withdrawal completed successfully
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         description: Insufficient funds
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
 *                   example: Insufficient funds
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
    '/:userEmail/withdraw',
    validateAccountParams,
    validateDepositWithdraw,
    (req, res, next) => transactionController.withdraw(req as any, res, next)
);

export default router;