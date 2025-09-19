/**
 * Request validation middleware using Joi
 */

import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from '../types/errors';

// Validation schemas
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