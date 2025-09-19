/**
 * Account routes
 */

import { Router } from 'express';
import { AccountController } from '../controllers/AccountController';
import { prisma } from '../config/database';
import {
    validateCreateAccount,
    validateUpdateAccount,
    validateAccountParams,
    validatePagination
} from '../middleware/validation';

const router = Router();
const accountController = new AccountController(prisma);

/**
 * @route GET /api/v1/accounts
 * @desc Get all accounts with pagination
 * @access Public
 * @query page, limit
 */
router.get(
    '/',
    validatePagination,
    (req, res, next) => accountController.getAllAccounts(req as any, res, next)
);

/**
 * @route GET /api/v1/accounts/:userEmail
 * @desc Get single account by email
 * @access Public
 * @param userEmail - Account email
 */
router.get(
    '/:userEmail',
    validateAccountParams,
    (req, res, next) => accountController.getAccount(req as any, res, next)
);

/**
 * @route POST /api/v1/accounts
 * @desc Create new account
 * @access Public
 * @body userEmail, initialBalance?
 */
router.post(
    '/',
    validateCreateAccount,
    (req, res, next) => accountController.createAccount(req as any, res, next)
);

/**
 * @route PUT /api/v1/accounts/:userEmail
 * @desc Update account
 * @access Public
 * @param userEmail - Account email
 * @body userEmail?, balance?
 */
router.put(
    '/:userEmail',
    validateAccountParams,
    validateUpdateAccount,
    (req, res, next) => accountController.updateAccount(req as any, res, next)
);

/**
 * @route DELETE /api/v1/accounts/:userEmail
 * @desc Soft delete account
 * @access Public
 * @param userEmail - Account email
 */
router.delete(
    '/:userEmail',
    validateAccountParams,
    (req, res, next) => accountController.deleteAccount(req as any, res, next)
);

/**
 * @route POST /api/v1/accounts/:userEmail/restore
 * @desc Restore soft-deleted account
 * @access Public
 * @param userEmail - Account email
 */
router.post(
    '/:userEmail/restore',
    validateAccountParams,
    (req, res, next) => accountController.restoreAccount(req as any, res, next)
);

/**
 * @route HEAD /api/v1/accounts/:userEmail
 * @desc Check if account exists
 * @access Public
 * @param userEmail - Account email
 */
router.head(
    '/:userEmail',
    validateAccountParams,
    (req, res, next) => accountController.checkAccountExists(req as any, res, next)
);

export default router;