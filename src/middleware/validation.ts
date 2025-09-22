/**
 * Request validation middleware using Joi
 */

import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from '../types/errors';

// Account validation schemas (existing)
export const accountSchemas = {
    create: Joi.object({
        userEmail: Joi.string().email().required().messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'User email is required'
        }),
        initialBalance: Joi.number().min(0).optional().messages({
            'number.min': 'Initial balance cannot be negative'
        })
    }),

    update: Joi.object({
        userEmail: Joi.string().email().optional().messages({
            'string.email': 'Please provide a valid email address'
        }),
        balance: Joi.number().min(0).optional().messages({
            'number.min': 'Balance cannot be negative'
        })
    }).min(1).messages({
        'object.min': 'At least one field must be provided for update'
    }),

    params: Joi.object({
        userEmail: Joi.string().email().required().messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'User email is required in URL'
        })
    })
};

// Transaction validation schemas (new)
export const transactionSchemas = {
    create: Joi.object({
        userEmail: Joi.string().email().required().messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'User email is required'
        }),
        amount: Joi.number().positive().precision(8).required().messages({
            'number.positive': 'Amount must be a positive number',
            'any.required': 'Amount is required'
        }),
        type: Joi.string().valid('send', 'receive').required().messages({
            'any.only': 'Type must be either "send" or "receive"',
            'any.required': 'Transaction type is required'
        })
    }),

    params: Joi.object({
        id: Joi.string().uuid().required().messages({
            'string.guid': 'Transaction ID must be a valid UUID',
            'any.required': 'Transaction ID is required in URL'
        })
    }),

    query: Joi.object({
        page: Joi.number().integer().min(1).default(1).messages({
            'number.integer': 'Page must be an integer',
            'number.min': 'Page must be at least 1'
        }),
        limit: Joi.number().integer().min(1).max(100).default(10).messages({
            'number.integer': 'Limit must be an integer',
            'number.min': 'Limit must be at least 1',
            'number.max': 'Limit cannot exceed 100'
        }),
        userEmail: Joi.string().email().optional().messages({
            'string.email': 'Please provide a valid email address'
        }),
        type: Joi.string().valid('send', 'receive').optional().messages({
            'any.only': 'Type must be either "send" or "receive"'
        }),
        startDate: Joi.date().iso().optional().messages({
            'date.format': 'Start date must be a valid ISO date'
        }),
        endDate: Joi.date().iso().min(Joi.ref('startDate')).optional().messages({
            'date.format': 'End date must be a valid ISO date',
            'date.min': 'End date must be after start date'
        })
    })
};

// Account transaction specific schemas
export const accountTransactionSchemas = {
    query: Joi.object({
        page: Joi.number().integer().min(1).default(1).messages({
            'number.integer': 'Page must be an integer',
            'number.min': 'Page must be at least 1'
        }),
        limit: Joi.number().integer().min(1).max(100).default(10).messages({
            'number.integer': 'Limit must be an integer',
            'number.min': 'Limit must be at least 1',
            'number.max': 'Limit cannot exceed 100'
        }),
        type: Joi.string().valid('send', 'receive').optional().messages({
            'any.only': 'Type must be either "send" or "receive"'
        }),
        startDate: Joi.date().iso().optional().messages({
            'date.format': 'Start date must be a valid ISO date'
        }),
        endDate: Joi.date().iso().min(Joi.ref('startDate')).optional().messages({
            'date.format': 'End date must be a valid ISO date',
            'date.min': 'End date must be after start date'
        })
    })
};

// Deposit/Withdraw schemas
export const operationSchemas = {
    depositWithdraw: Joi.object({
        amount: Joi.number().positive().precision(8).required().messages({
            'number.positive': 'Amount must be a positive number',
            'any.required': 'Amount is required'
        })
    })
};

// Transfer schemas
export const transferSchemas = {
    create: Joi.object({
        fromEmail: Joi.string().email().required().messages({
            'string.email': 'From email must be a valid email address',
            'any.required': 'From email is required'
        }),
        toEmail: Joi.string().email().required()
            .invalid(Joi.ref('fromEmail')).messages({
                'string.email': 'To email must be a valid email address',
                'any.required': 'To email is required',
                'any.invalid': 'Cannot transfer to the same account'
            }),
        amount: Joi.number().positive().precision(8).required().messages({
            'number.positive': 'Amount must be a positive number',
            'any.required': 'Amount is required'
        })
    })
};

// Pagination schema (existing)
export const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).optional().messages({
        'number.integer': 'Page must be an integer',
        'number.min': 'Page must be at least 1'
    }),
    limit: Joi.number().integer().min(1).max(100).optional().messages({
        'number.integer': 'Limit must be an integer',
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100'
    })
});

/**
 * Generic validation middleware factory
 */
export function validateRequest(schema: Joi.ObjectSchema, property: 'body' | 'params' | 'query' = 'body') {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const { error } = schema.validate(req[property], {
            abortEarly: false,
            stripUnknown: true,
            convert: true,
        });

        if (error) {
            const errorMessage = error.details
                .map(detail => detail.message)
                .join(', ');

            throw new ValidationError(errorMessage);
        }

        next();
    };
}

/**
 * Specific validation middlewares for accounts
 */
export const validateCreateAccount = validateRequest(accountSchemas.create, 'body');
export const validateUpdateAccount = validateRequest(accountSchemas.update, 'body');
export const validateAccountParams = validateRequest(accountSchemas.params, 'params');
export const validatePagination = validateRequest(paginationSchema, 'query');

/**
 * Specific validation middlewares for transactions
 */
export const validateCreateTransaction = validateRequest(transactionSchemas.create, 'body');
export const validateTransactionParams = validateRequest(transactionSchemas.params, 'params');
export const validateTransactionQuery = validateRequest(transactionSchemas.query, 'query');

/**
 * Specific validation middlewares for account transactions
 */
export const validateAccountTransactionQuery = validateRequest(accountTransactionSchemas.query, 'query');

/**
 * Specific validation middlewares for operations
 */
export const validateDepositWithdraw = validateRequest(operationSchemas.depositWithdraw, 'body');

/**
 * Specific validation middlewares for transfers
 */
export const validateTransfer = validateRequest(transferSchemas.create, 'body');