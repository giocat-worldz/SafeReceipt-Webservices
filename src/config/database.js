import mariadb from 'mariadb';
import { config } from './env.js';
import { logger } from './logger.js';

// Create connection pool
const pool = mariadb.createPool({
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.name,
  connectionLimit: config.database.connectionLimit,
  acquireTimeout: 30000,
  connectTimeout: 10000
});

// Test connection
pool.getConnection()
  .then(conn => {
    logger.info('✅ MariaDB connected successfully');
    conn.release();
  })
  .catch(err => {
    logger.error('❌ MariaDB connection failed:', err);
    process.exit(1);
  });

export default pool;
