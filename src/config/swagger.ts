// src/config/swagger.ts

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Application } from 'express';

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Ledn Backend Challenge API',
            version: '1.0.0',
            description: 'RESTful API for token account management with PostgreSQL',
            contact: {
                name: 'API Support',
                email: 'support@alanoteles.com'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Development server'
            },
            {
                url: 'https://ledn-api.alanoteles.com',
                description: 'Production server'
            }
        ],
        components: {
            schemas: {
                Account: {
                    type: 'object',
                    required: ['userEmail', 'balance', 'createdAt', 'updatedAt'],
                    properties: {
                        userEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'User email address (unique identifier)',
                            example: 'new.user@example.com'
                        },
                        balance: {
                            type: 'number',
                            format: 'float',
                            minimum: 0,
                            description: 'Account balance calculated from transactions',
                            example: 150.75
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account creation timestamp',
                            example: '2024-01-01T10:00:00.000Z'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Last update timestamp',
                            example: '2024-01-15T14:30:00.000Z'
                        },
                        deletedAt: {
                            type: 'string',
                            format: 'date-time',
                            nullable: true,
                            description: 'Soft delete timestamp (null if active)',
                            example: null
                        }
                    }
                },
                Transaction: {
                    type: 'object',
                    required: ['id', 'userEmail', 'amount', 'type', 'createdAt'],
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            description: 'Unique transaction identifier',
                            example: '550e8400-e29b-41d4-a716-446655440000'
                        },
                        userEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'Account email associated with transaction',
                            example: 'new.user@example.com'
                        },
                        amount: {
                            type: 'number',
                            format: 'float',
                            minimum: 0.01,
                            description: 'Transaction amount (always positive)',
                            example: 100.50
                        },
                        type: {
                            type: 'string',
                            enum: ['send', 'receive'],
                            description: 'Transaction type',
                            example: 'receive'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Transaction timestamp',
                            example: '2024-01-01T10:00:00.000Z'
                        },
                        deletedAt: {
                            type: 'string',
                            format: 'date-time',
                            nullable: true,
                            description: 'Soft delete timestamp',
                            example: null
                        }
                    }
                },
                CreateAccountRequest: {
                    type: 'object',
                    required: ['userEmail'],
                    properties: {
                        userEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'User email address',
                            example: 'new.user@example.com'
                        },
                        initialBalance: {
                            type: 'number',
                            format: 'float',
                            minimum: 0,
                            default: 0,
                            description: 'Initial account balance',
                            example: 100.00
                        }
                    }
                },
                UpdateAccountRequest: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        userEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'New email address',
                            example: 'updated@example.com'
                        },
                        balance: {
                            type: 'number',
                            format: 'float',
                            minimum: 0,
                            description: 'New balance',
                            example: 250.00
                        }
                    }
                },
                CreateTransactionRequest: {
                    type: 'object',
                    required: ['userEmail', 'amount', 'type'],
                    properties: {
                        userEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'Account email',
                            example: 'new.user@example.com'
                        },
                        amount: {
                            type: 'number',
                            format: 'float',
                            minimum: 0.01,
                            description: 'Transaction amount',
                            example: 75.50
                        },
                        type: {
                            type: 'string',
                            enum: ['send', 'receive'],
                            description: 'Transaction type',
                            example: 'receive'
                        }
                    }
                },
                TransferRequest: {
                    type: 'object',
                    required: ['fromEmail', 'toEmail', 'amount'],
                    properties: {
                        fromEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'Sender account email',
                            example: 'sender@example.com'
                        },
                        toEmail: {
                            type: 'string',
                            format: 'email',
                            description: 'Receiver account email',
                            example: 'receiver@example.com'
                        },
                        amount: {
                            type: 'number',
                            format: 'float',
                            minimum: 0.01,
                            description: 'Transfer amount',
                            example: 100.00
                        }
                    }
                },
                DepositWithdrawRequest: {
                    type: 'object',
                    required: ['amount'],
                    properties: {
                        amount: {
                            type: 'number',
                            format: 'float',
                            minimum: 0.01,
                            description: 'Amount to deposit or withdraw',
                            example: 50.00
                        }
                    }
                },
                Pagination: {
                    type: 'object',
                    properties: {
                        page: {
                            type: 'integer',
                            minimum: 1,
                            description: 'Current page number',
                            example: 1
                        },
                        limit: {
                            type: 'integer',
                            minimum: 1,
                            maximum: 100,
                            description: 'Items per page',
                            example: 10
                        },
                        total: {
                            type: 'integer',
                            minimum: 0,
                            description: 'Total number of items',
                            example: 25
                        },
                        totalPages: {
                            type: 'integer',
                            minimum: 0,
                            description: 'Total number of pages',
                            example: 3
                        },
                        hasNext: {
                            type: 'boolean',
                            description: 'Whether there are more pages',
                            example: true
                        },
                        hasPrev: {
                            type: 'boolean',
                            description: 'Whether there are previous pages',
                            example: false
                        }
                    }
                },
                SuccessResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Operation completed successfully'
                        },
                        data: {
                            type: 'object',
                            description: 'Response data'
                        }
                    }
                },
                ErrorResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        error: {
                            type: 'string',
                            description: 'Error message',
                            example: 'Resource not found'
                        },
                        code: {
                            type: 'string',
                            description: 'Error code',
                            example: 'RESOURCE_NOT_FOUND'
                        }
                    }
                },
                ValidationErrorResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        error: {
                            type: 'string',
                            example: 'Validation failed'
                        },
                        details: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    field: {
                                        type: 'string',
                                        example: 'userEmail'
                                    },
                                    message: {
                                        type: 'string',
                                        example: 'must be a valid email'
                                    }
                                }
                            }
                        }
                    }
                }
            },
            responses: {
                BadRequest: {
                    description: 'Bad Request - Invalid input data',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/ValidationErrorResponse'
                            }
                        }
                    }
                },
                NotFound: {
                    description: 'Resource not found',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/ErrorResponse'
                            }
                        }
                    }
                },
                Conflict: {
                    description: 'Conflict - Resource already exists or business rule violation',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/ErrorResponse'
                            }
                        }
                    }
                },
                InternalServerError: {
                    description: 'Internal Server Error',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/ErrorResponse'
                            }
                        }
                    }
                }
            },
            parameters: {
                EmailParam: {
                    name: 'userEmail',
                    in: 'path',
                    required: true,
                    description: 'User email address',
                    schema: {
                        type: 'string',
                        format: 'email'
                    },
                    example: 'new.user@example.com'
                },
                TransactionIdParam: {
                    name: 'id',
                    in: 'path',
                    required: true,
                    description: 'Transaction UUID',
                    schema: {
                        type: 'string',
                        format: 'uuid'
                    },
                    example: '550e8400-e29b-41d4-a716-446655440000'
                },
                PageQuery: {
                    name: 'page',
                    in: 'query',
                    description: 'Page number for pagination',
                    schema: {
                        type: 'integer',
                        minimum: 1,
                        default: 1
                    },
                    example: 1
                },
                LimitQuery: {
                    name: 'limit',
                    in: 'query',
                    description: 'Number of items per page',
                    schema: {
                        type: 'integer',
                        minimum: 1,
                        maximum: 100,
                        default: 10
                    },
                    example: 10
                },
                TransactionTypeQuery: {
                    name: 'type',
                    in: 'query',
                    description: 'Filter by transaction type',
                    schema: {
                        type: 'string',
                        enum: ['send', 'receive']
                    },
                    example: 'receive'
                },
                UserEmailQuery: {
                    name: 'userEmail',
                    in: 'query',
                    description: 'Filter by user email',
                    schema: {
                        type: 'string',
                        format: 'email'
                    },
                    example: 'new.user@example.com'
                },
                StartDateQuery: {
                    name: 'startDate',
                    in: 'query',
                    description: 'Filter transactions from this date',
                    schema: {
                        type: 'string',
                        format: 'date-time'
                    },
                    example: '2024-01-01T00:00:00.000Z'
                },
                EndDateQuery: {
                    name: 'endDate',
                    in: 'query',
                    description: 'Filter transactions up to this date',
                    schema: {
                        type: 'string',
                        format: 'date-time'
                    },
                    example: '2025-12-31T23:59:59.999Z'
                }
            }
        }
    },
    apis: [
	'./src/routes/*.ts',
        './dist/routes/*.js',
        '/app/dist/routes/*.ts',
        '/app/dist/controllers/*.ts'
    ]
};

const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Application): void => {
    // Swagger UI
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'Ledn API Documentation'
    }));

    // JSON endpoint
    app.get('/api-docs.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.send(specs);
    });
};

export { specs };
