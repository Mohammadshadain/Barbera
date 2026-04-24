import mysql from 'mysql2/promise';
import sqlite3 from 'better-sqlite3';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env file
dotenv.config({ path: path.join(__dirname, '.env') });

const isMySQLConfigured = process.env.DB_HOST && process.env.DB_USER;

let db;

if (isMySQLConfigured) {
  console.log('Using MySQL database');

  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'barber_db',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  db = {
    query: async (sql, params) => {
      const [rows] = await pool.query(sql, params);
      return [rows];
    }
  };

} else {
  console.log('MySQL not configured or unavailable. Falling back to SQLite.');

  const sqlite = new sqlite3(path.join(process.cwd(), 'database.sqlite'));

  db = {
    query: async (sql, params = []) => {
      let sqliteSql = sql
        .replace(/INT AUTO_INCREMENT PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
        .replace(/AUTO_INCREMENT/g, 'AUTOINCREMENT')
        .replace(/INT /g, 'INTEGER ')
        .replace(/DECIMAL\(10, 2\)/g, 'REAL')
        .replace(/TIMESTAMP DEFAULT CURRENT_TIMESTAMP/g, 'DATETIME DEFAULT CURRENT_TIMESTAMP');

      if (sqliteSql.trim().toUpperCase().startsWith('INSERT')) {
        const stmt = sqlite.prepare(sqliteSql);
        const info = stmt.run(...params);
        return [{ insertId: info.lastInsertRowid }];
      }

      if (sqliteSql.trim().toUpperCase().startsWith('SELECT')) {
        const stmt = sqlite.prepare(sqliteSql);
        const rows = stmt.all(...params);

        if (sqliteSql.includes('COUNT(*)')) {
          const countKey = Object.keys(rows[0])[0];
          return [[{ count: rows[0][countKey] }]];
        }

        return [rows];
      }

      const stmt = sqlite.prepare(sqliteSql);
      const info = stmt.run(...params);
      return [info];
    }
  };
}

export default db;