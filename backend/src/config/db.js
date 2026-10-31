import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ecotrack_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
};

if (process.env.DB_SOCKET) {
  dbConfig.socketPath = process.env.DB_SOCKET;
}

export const pool = mysql.createPool(dbConfig);

/**
 * Initialize database schema and seed default admin account
 */
export async function initializeDatabase() {
  try {
    const connection = await pool.getConnection();
    console.log(`[MySQL] Connected to '${dbConfig.database}' on ${dbConfig.host}:${dbConfig.port}`);

    // Create or migrate users table to exact Phase 1 specification
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        college VARCHAR(255) NOT NULL,
        department VARCHAR(255) DEFAULT NULL,
        role VARCHAR(50) DEFAULT 'student',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Migrate old column names if they exist from previous test table
    const [columns] = await connection.query(`SHOW COLUMNS FROM users`);
    const colNames = columns.map((c) => c.Field);

    if (colNames.includes('id') && !colNames.includes('user_id')) {
      await connection.query(`ALTER TABLE users CHANGE COLUMN id user_id INT AUTO_INCREMENT`);
    }
    if (colNames.includes('name') && !colNames.includes('full_name')) {
      await connection.query(`ALTER TABLE users CHANGE COLUMN name full_name VARCHAR(255) NOT NULL`);
    }
    if (colNames.includes('institution') && !colNames.includes('college')) {
      await connection.query(`ALTER TABLE users CHANGE COLUMN institution college VARCHAR(255) NOT NULL`);
    }

    // Seed administrator account securely in MySQL for faculty/student evaluation
    const demoEmail = 'admin@ecotrack.demo';
    const [demoRows] = await connection.query(`SELECT user_id FROM users WHERE email = ?`, [demoEmail]);

    if (demoRows.length === 0) {
      const hashedDemoPass = await bcrypt.hash('6769', 10);
      await connection.query(
        `INSERT INTO users (full_name, email, password_hash, college, department, role)
         VALUES (?, ?, ?, ?, ?, 'admin')`,
        [
          'Demo Admin Presenter',
          demoEmail,
          hashedDemoPass,
          'BMS College of Engineering',
          'Department of Environmental Studies',
        ]
      );
      console.log('[MySQL] Seeded demo admin user in database.');
    }

    connection.release();
    console.log('[MySQL] Database schema initialized and verified successfully.');
    return true;
  } catch (err) {
    console.error('[MySQL Error] Database initialization failed:', err.message);
    throw err;
  }
}
