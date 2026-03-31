import sqlite3 from 'better-sqlite3';
import path from 'path';

// Create SQLite database file automatically
const sqlite = new sqlite3(path.join(process.cwd(), 'database.sqlite'));

const db = {
  query: async (sql, params = []) => {
    let sqliteSql = sql
      .replace(/INT AUTO_INCREMENT PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
      .replace(/AUTO_INCREMENT/g, 'AUTOINCREMENT')
      .replace(/INT /g, 'INTEGER ')
      .replace(/DECIMAL\(10, 2\)/g, 'REAL')
      .replace(/TIMESTAMP DEFAULT CURRENT_TIMESTAMP/g, 'DATETIME DEFAULT CURRENT_TIMESTAMP');

    // INSERT
    if (sqliteSql.trim().toUpperCase().startsWith('INSERT')) {
      const stmt = sqlite.prepare(sqliteSql);
      const info = stmt.run(...params);
      return [{ insertId: info.lastInsertRowid }];
    }

    // SELECT
    if (sqliteSql.trim().toUpperCase().startsWith('SELECT')) {
      const stmt = sqlite.prepare(sqliteSql);
      const rows = stmt.all(...params);

      if (sqliteSql.includes('COUNT(*)')) {
        const countKey = Object.keys(rows[0])[0];
        return [[{ count: rows[0][countKey] }]];
      }

      return [rows];
    }

    // UPDATE / DELETE / CREATE
    const stmt = sqlite.prepare(sqliteSql);
    const info = stmt.run(...params);
    return [info];
  }
};

export default db;