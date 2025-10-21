# 🚀 SafeReceipt Backend - Setup Completo

## 📋 Prerequisiti

- Node.js 18+
- MariaDB 10.6+
- npm 9+

---

## 🔧 Setup Passo-Passo

### 1. Installa MariaDB (macOS)

```bash
# Installa MariaDB
brew install mariadb

# Avvia il servizio
brew services start mariadb

# Accedi per la prima volta (senza password)
mysql -u root
```

### 2. Crea Database e Utente

```sql
-- Crea database
CREATE DATABASE safereceipt_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Crea utente
CREATE USER 'safereceipt_user'@'localhost' IDENTIFIED BY 'YourSecurePassword123!';

-- Assegna permessi
GRANT ALL PRIVILEGES ON safereceipt_db.* TO 'safereceipt_user'@'localhost';
FLUSH PRIVILEGES;

-- Esci
EXIT;
```

### 3. Importa lo Schema del Database

```bash
cd SafeReceipt
mysql -u safereceipt_user -p safereceipt_db < backend/src/database/schema.sql
```

### 4. Configura il Backend

```bash
cd backend

# Installa le dipendenze
npm install

# Genera chiavi di sicurezza
node generate-keys.js
```

**Output esempio:**
```
🔐 SafeReceipt - Security Keys Generator

# JWT Configuration
JWT_SECRET=8f9c3e7a2b1d4e6f5a9c8d7b3e4f2a1c9e8d7f6a5b4c3d2e1f0a9b8c7d6e5f4
JWT_REFRESH_SECRET=6d5e4f3c2b1a9e8d7f6c5b4a3d2e1f0c9b8a7d6e5f4c3b2a1d0e9f8c7b6a5d4

# Encryption Configuration
ENCRYPTION_KEY=1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b
ENCRYPTION_IV=9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b
```

### 5. Crea il File .env

**IMPORTANTE:** Il file `.env` deve essere creato in `backend/src/.env`

```bash
# Copia il template
cp .env.example src/.env

# Apri il file con il tuo editor
nano src/.env
# oppure
code src/.env
```

### 6. Configura le Variabili d'Ambiente

Modifica `backend/src/.env` con i tuoi valori:

```env
# Server Configuration
NODE_ENV=development
PORT=3000
API_VERSION=v1

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=safereceipt_user
DB_PASSWORD=YourSecurePassword123!
DB_NAME=safereceipt_db
DB_CONNECTION_LIMIT=10

# JWT Configuration (usa i valori generati da generate-keys.js)
JWT_SECRET=8f9c3e7a2b1d4e6f5a9c8d7b3e4f2a1c9e8d7f6a5b4c3d2e1f0a9b8c7d6e5f4
JWT_REFRESH_SECRET=6d5e4f3c2b1a9e8d7f6c5b4a3d2e1f0c9b8a7d6e5f4c3b2a1d0e9f8c7b6a5d4
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=30d

# Encryption Configuration (usa i valori generati)
ENCRYPTION_KEY=1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b
ENCRYPTION_IV=9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b

# AWS S3 (opzionale per ora)
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_REGION=eu-west-1
S3_BUCKET_NAME=safereceipt-images

# Apple IAP (configura dopo aver creato l'app in App Store Connect)
APPLE_SHARED_SECRET=your_shared_secret
APPLE_BUNDLE_ID=com.safereceipt.app

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS
CORS_ORIGIN=http://localhost:3000,https://safereceipt.com

# Logging
LOG_LEVEL=info
LOG_FILE_PATH=./logs/app.log

# Base URL
API_BASE_URL=http://localhost:3000
```

### 7. Verifica la Configurazione

```bash
# Test connessione database
node -e "import('./src/config/database.js')"

# Dovrebbe stampare: ✅ MariaDB connected successfully
```

### 8. Avvia il Server

```bash
# Development mode (con auto-reload)
npm run dev

# Production mode
npm start
```

**Output atteso:**
```
✅ Environment configuration loaded successfully
✅ MariaDB connected successfully
🚀 SafeReceipt API Server running on port 3000
📝 Environment: development
🔐 JWT Authentication enabled
🗄️  Database: localhost:3306/safereceipt_db
```

### 9. Testa l'API

```bash
# Health check
curl http://localhost:3000/health

# Output: {"status":"OK","timestamp":"2025-10-20T..."}
```

---

## 🔒 Sicurezza

### ⚠️ IMPORTANTE: Non Committare Mai!

Questi file NON devono essere committati su Git:
- `backend/src/.env`
- `backend/.env`
- File con chiavi o password

Il `.gitignore` è già configurato per proteggerli.

### 🔑 Gestione Chiavi

1. **Genera nuove chiavi** per ogni ambiente (dev, staging, prod)
2. **Non condividere** le chiavi via email/chat
3. **Usa un password manager** per team (1Password, Bitwarden)
4. **Ruota le chiavi** periodicamente (ogni 3-6 mesi)

### 🛡️ Best Practices

- ✅ Usa password database forti (min 16 caratteri)
- ✅ Abilita firewall MariaDB per accessi esterni
- ✅ Usa HTTPS in produzione (Let's Encrypt)
- ✅ Configura backup automatici del database
- ✅ Monitora i log per attività sospette

---

## 🧪 Testing

```bash
# Test API con curl
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123456!"}'

# Test con Postman
# Importa collection: backend/postman/SafeReceipt.postman_collection.json
```

---

## 📊 Monitoring

### Log Files

I log sono salvati in `backend/logs/`:
- `combined.log` - Tutti i log
- `error.log` - Solo errori

```bash
# Visualizza log in tempo reale
tail -f logs/combined.log
```

### Database Queries

```sql
-- Verifica utenti
SELECT id, email, subscription_tier, created_at FROM users;

-- Verifica receipts
SELECT COUNT(*) as total_receipts FROM receipts;

-- Verifica subscription attive
SELECT * FROM active_premium_users;
```

---

## 🚨 Troubleshooting

### Errore: "Missing required environment variables"

**Soluzione:** Verifica che `backend/src/.env` esista e contenga tutte le variabili richieste.

### Errore: "MariaDB connection failed"

**Soluzione:** 
```bash
# Verifica che MariaDB sia avviato
brew services list | grep mariadb

# Riavvia se necessario
brew services restart mariadb

# Testa connessione manuale
mysql -u safereceipt_user -p safereceipt_db
```

### Errore: "EADDRINUSE: Port 3000 already in use"

**Soluzione:**
```bash
# Trova il processo che usa la porta 3000
lsof -ti:3000

# Termina il processo
kill -9 $(lsof -ti:3000)

# Oppure cambia porta nel .env
PORT=3001
```

### Errore: "Cannot find module 'dotenv'"

**Soluzione:**
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

---

## 📦 Deploy in Produzione

### 1. Prepara l'Ambiente

```bash
# Crea utente Linux per l'app
sudo adduser safereceipt

# Installa Node.js e MariaDB sul server
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs mariadb-server
```

### 2. Configura Variabili Produzione

```env
NODE_ENV=production
PORT=3000
DB_HOST=localhost
# ... altre variabili con valori di produzione
```

### 3. Usa PM2 per Process Management

```bash
npm install -g pm2

# Avvia server
pm2 start src/server.js --name safereceipt-api

# Auto-restart on reboot
pm2 startup
pm2 save
```

### 4. Configura NGINX Reverse Proxy

```nginx
server {
    listen 80;
    server_name api.safereceipt.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 5. Abilita SSL con Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.safereceipt.com
```

---

## 📞 Supporto

Per problemi o domande:
- Email: support@safereceipt.com
- Issues: GitHub Issues

---

**Setup completato! 🎉**
