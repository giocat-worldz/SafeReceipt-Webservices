# SafeReceipt Backend API

A secure Node.js backend API for SafeReceipt application built with Express.js and MariaDB.

## 🚀 Features

- **User Authentication**: JWT-based authentication with access and refresh tokens
- **Receipt Management**: Secure encrypted receipt storage and retrieval
- **Subscription Management**: Apple In-App Purchase validation and management
- **Data Encryption**: AES-256-GCM encryption for sensitive data
- **GDPR Compliance**: Data export and deletion capabilities
- **Sync Capabilities**: Multi-device synchronization
- **Rate Limiting**: Protection against abuse
- **Comprehensive Logging**: Winston-based logging system

## 📋 Prerequisites

- Node.js (v16 or higher)
- MariaDB (v10.5 or higher)
- npm or yarn

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd SafeReceipt/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   - Database credentials
   - JWT secrets (generate secure random keys)
   - Encryption keys
   - Apple In-App Purchase configuration
   - AWS S3 credentials (for image uploads)

4. **Database Setup**
   ```bash
   # Create the database
   mysql -u root -p
   CREATE DATABASE safereceipt_db;
   
   # Import schema
   mysql -u root -p safereceipt_db < database/schema.sql
   ```

## 🚀 Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on port 3000 (or your configured PORT).

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication Endpoints
- `POST /auth/register` - Register new user
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Logout user
- `DELETE /auth/account` - Delete user account

### Receipt Endpoints
- `GET /receipts` - Get user receipts
- `POST /receipts` - Create new receipt
- `GET /receipts/:id` - Get specific receipt
- `PUT /receipts/:id` - Update receipt
- `DELETE /receipts/:id` - Delete receipt

### Subscription Endpoints
- `POST /subscription/validate` - Validate Apple receipt
- `GET /subscription/status` - Get subscription status
- `POST /subscription/webhook` - Apple webhook handler

### GDPR Endpoints
- `GET /gdpr/export` - Export user data
- `POST /gdpr/consent` - Update consent preferences

### Sync Endpoints
- `GET /sync/receipts` - Get receipts for sync
- `POST /sync/receipts` - Upload receipts for sync

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | Environment (development/production) | Yes |
| `PORT` | Server port | No (default: 3000) |
| `DB_HOST` | Database host | Yes |
| `DB_PORT` | Database port | Yes |
| `DB_USER` | Database username | Yes |
| `DB_PASSWORD` | Database password | Yes |
| `DB_NAME` | Database name | Yes |
| `JWT_SECRET` | JWT access token secret | Yes |
| `JWT_REFRESH_SECRET` | JWT refresh token secret | Yes |
| `ENCRYPTION_KEY` | AES encryption key | Yes |
| `APPLE_SHARED_SECRET` | Apple shared secret | Yes |
| `AWS_ACCESS_KEY_ID` | AWS access key | Yes |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key | Yes |
| `S3_BUCKET_NAME` | S3 bucket name | Yes |

### Security

- All sensitive data is encrypted using AES-256-GCM
- JWT tokens with short-lived access tokens and long-lived refresh tokens
- Rate limiting to prevent abuse
- CORS protection
- Helmet.js for security headers
- Input validation using express-validator

## 🏗️ Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js      # Database connection
│   │   ├── env.js          # Environment configuration
│   │   ├── jwt.js          # JWT configuration
│   │   └── logger.js       # Logging configuration
│   ├── controllers/
│   │   ├── AuthController.js       # Authentication logic
│   │   ├── GDPRController.js       # GDPR compliance
│   │   ├── ReceiptsController.js   # Receipt management
│   │   ├── SubscriptionController.js # Subscription handling
│   │   └── SyncController.js       # Sync functionality
│   ├── middleware/
│   │   ├── auth.js         # Authentication middleware
│   │   ├── errorHandler.js # Error handling
│   │   └── rateLimiter.js  # Rate limiting
│   ├── routes/
│   │   ├── auth.routes.js      # Auth routes
│   │   ├── gdpr.routes.js      # GDPR routes
│   │   ├── receipts.routes.js  # Receipt routes
│   │   ├── subscription.routes.js # Subscription routes
│   │   ├── sync.routes.js      # Sync routes
│   │   └── index.js           # Route aggregation
│   ├── services/
│   │   └── EncryptionService.js # Encryption utilities
│   ├── database/
│   │   └── schema.sql      # Database schema
│   └── server.js          # Application entry point
├── logs/                  # Application logs
├── .env.example          # Environment template
├── .gitignore           # Git ignore rules
├── package.json         # Dependencies and scripts
└── README.md           # This file
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📝 Logging

The application uses Winston for logging with the following levels:
- `error`: Error conditions
- `warn`: Warning conditions
- `info`: Informational messages
- `debug`: Debug-level messages

Logs are written to:
- `logs/error.log` - Error logs only
- `logs/combined.log` - All logs
- Console output (development mode)

## 🔒 Security Considerations

1. **Environment Variables**: Never commit `.env` file to version control
2. **Database**: Use strong passwords and limit database user permissions
3. **JWT Secrets**: Generate cryptographically secure random keys
4. **Encryption Keys**: Use proper key management and rotation
5. **HTTPS**: Always use HTTPS in production
6. **Regular Updates**: Keep dependencies updated

## 📈 Monitoring

The application provides a health check endpoint:
```
GET /health
```

Returns server status and timestamp.

## 🚀 Deployment

### Using PM2
```bash
npm install -g pm2
pm2 start src/server.js --name "safereceipt-api"
```

### Using Docker
```dockerfile
# Dockerfile example
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "src/server.js"]
```

## 📄 License

This project is proprietary and confidential.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📞 Support

For support, please contact the development team or create an issue in the repository.