import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SafeReceipt API',
      version: '1.0.0',
      description: 'SafeReceipt API for managing receipts, warranties, and subscriptions with end-to-end encryption',
      contact: {
        name: 'SafeReceipt Team',
        email: 'support@safereceipt.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: `http://localhost:${config.port}/api/${config.apiVersion}`,
        description: 'Development server'
      },
      {
        url: `https://api.safereceipt.com/api/${config.apiVersion}`,
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            details: {
              type: 'array',
              items: {
                type: 'object'
              },
              description: 'Additional error details'
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'User unique identifier'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Account creation timestamp'
            }
          }
        },
        Receipt: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'Receipt unique identifier'
            },
            merchantName: {
              type: 'string',
              description: 'Name of the merchant'
            },
            category: {
              type: 'string',
              enum: ['electronics', 'appliances', 'furniture', 'clothing', 'automotive', 'healthcare', 'groceries', 'entertainment', 'travel', 'other'],
              description: 'Receipt category'
            },
            amount: {
              type: 'number',
              format: 'decimal',
              description: 'Purchase amount'
            },
            currency: {
              type: 'string',
              description: 'Currency code (ISO 4217)',
              default: 'USD'
            },
            purchaseDate: {
              type: 'string',
              format: 'date-time',
              description: 'Date of purchase'
            },
            warrantyEndDate: {
              type: 'string',
              format: 'date-time',
              description: 'Warranty expiration date',
              nullable: true
            },
            notes: {
              type: 'string',
              description: 'Additional notes',
              nullable: true
            },
            imageUrl: {
              type: 'string',
              description: 'URL to receipt image',
              nullable: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Record creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Record last update timestamp'
            }
          }
        },
        Subscription: {
          type: 'object',
          properties: {
            isPremium: {
              type: 'boolean',
              description: 'Premium subscription status'
            },
            expiresAt: {
              type: 'string',
              format: 'date-time',
              description: 'Subscription expiration date',
              nullable: true
            },
            productId: {
              type: 'string',
              description: 'Apple product identifier',
              nullable: true
            }
          }
        },
        SyncStatus: {
          type: 'object',
          properties: {
            lastSync: {
              type: 'string',
              format: 'date-time',
              description: 'Last sync timestamp',
              nullable: true
            },
            pendingChanges: {
              type: 'integer',
              description: 'Number of pending changes'
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and account management'
      },
      {
        name: 'Receipts',
        description: 'Receipt management operations'
      },
      {
        name: 'Sync',
        description: 'Data synchronization between devices'
      },
      {
        name: 'Subscription',
        description: 'Premium subscription management'
      },
      {
        name: 'GDPR',
        description: 'GDPR compliance and data privacy operations'
      },
      {
        name: 'Health',
        description: 'API health check'
      }
    ]
  },
  apis: [
    join(__dirname, '../routes/*.js'),
    join(__dirname, '../server.js')
  ]
};

export const swaggerSpec = swaggerJsdoc(options);
