const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const initSqlJs = require('sql.js');
require('dotenv').config();

function shouldUseMysql() {
  if (String(process.env.DB_MODE || '').toLowerCase() === 'sqlite') return false;
  if (process.env.DATABASE_URL || process.env.MYSQL_URL) return true;
  if (process.env.DB_HOST && process.env.DB_PASSWORD && process.env.DB_PASSWORD !== 'your_mysql_password') {
    return true;
  }
  return false;
}

function getDbConfig(includeDatabase = true) {
  const urlString = process.env.DATABASE_URL || process.env.MYSQL_URL;
  const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';

  if (urlString) {
    const parsed = new URL(urlString);
    const dbName = parsed.pathname.replace(/^\//, '') || process.env.DB_NAME || 'tinder_for_pets';
    const sslParam = parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('ssl');
    const enableSsl = useSsl || (sslParam && sslParam.toLowerCase() !== 'disabled' && sslParam.toLowerCase() !== 'false');

    const config = {
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      multipleStatements: true,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    };
    if (includeDatabase) config.database = dbName;
    if (enableSsl) config.ssl = { rejectUnauthorized: false };
    return config;
  }

  const config = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  };
  if (includeDatabase) config.database = process.env.DB_NAME || 'tinder_for_pets';
  if (useSsl) config.ssl = { rejectUnauthorized: false };
  return config;
}

// ---------------------------------------------------------------------------
// Embedded SQLite Adapter (zero external DB / Workbench required)
// ---------------------------------------------------------------------------
let sqliteDb = null;
let sqliteInitPromise = null;
let inTransaction = false;
const sqliteFilePath = path.join(__dirname, 'data', 'tinder_for_pets.sqlite');

function persistSqlite() {
  if (!sqliteDb) return;
  fs.mkdirSync(path.dirname(sqliteFilePath), { recursive: true });
  const data = sqliteDb.export();
  fs.writeFileSync(sqliteFilePath, Buffer.from(data));
}

function normalizeSqlForSqlite(sql) {
  return sql
    .replace(/\bFOR\s+UPDATE\b/gi, '')
    .replace(/\bNOW\(\)/gi, 'CURRENT_TIMESTAMP');
}

function sanitizeParamsForSqlite(params = []) {
  return params.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

async function getSqliteDb() {
  if (sqliteDb) return sqliteDb;
  if (!sqliteInitPromise) {
    sqliteInitPromise = (async () => {
      const SQL = await initSqlJs();
      if (fs.existsSync(sqliteFilePath)) {
        const buffer = fs.readFileSync(sqliteFilePath);
        sqliteDb = new SQL.Database(buffer);
      } else {
        sqliteDb = new SQL.Database();
      }
      sqliteDb.run('PRAGMA foreign_keys = ON;');

      // Auto-initialize schema and seed data if empty
      const check = sqliteDb.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='users';`);
      const hasUsersTable = check.length > 0 && check[0].values.length > 0;
      if (!hasUsersTable) {
        const schemaSql = fs.readFileSync(path.join(__dirname, 'database', 'schema.sqlite.sql'), 'utf8');
        sqliteDb.exec(schemaSql);
      }

      const cntRes = sqliteDb.exec('SELECT COUNT(*) FROM users;');
      const userCount = cntRes[0]?.values?.[0]?.[0] || 0;
      if (userCount === 0) {
        const seedRaw = fs.readFileSync(path.join(__dirname, 'database', 'seed.sql'), 'utf8');
        const seedSql = seedRaw.replace(/^\s*USE\s+[^;]+;\s*$/gim, '');
        sqliteDb.exec(seedSql);
      }
      persistSqlite();
      return sqliteDb;
    })();
  }
  return sqliteInitPromise;
}

async function runSqliteQuery(sql, params = []) {
  const db = await getSqliteDb();
  const cleanSql = normalizeSqlForSqlite(sql).trim();
  const cleanParams = sanitizeParamsForSqlite(params);
  const isSelect = /^(SELECT|WITH|PRAGMA)\b/i.test(cleanSql);

  if (isSelect) {
    const stmt = db.prepare(cleanSql);
    stmt.bind(cleanParams);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return [rows, []];
  }

  const stmt = db.prepare(cleanSql);
  stmt.bind(cleanParams);
  stmt.step();
  stmt.free();

  const affectedRows = db.getRowsModified();
  const lastIdRes = db.exec('SELECT last_insert_rowid() AS id;');
  const insertId = lastIdRes[0]?.values?.[0]?.[0] || 0;

  if (!inTransaction) {
    persistSqlite();
  }
  return [{ insertId, affectedRows }, []];
}

const sqlitePool = {
  async query(sql, params = []) {
    return runSqliteQuery(sql, params);
  },
  async getConnection() {
    const db = await getSqliteDb();
    return {
      query: (sql, params = []) => runSqliteQuery(sql, params),
      async beginTransaction() {
        inTransaction = true;
        db.run('BEGIN TRANSACTION;');
      },
      async commit() {
        db.run('COMMIT;');
        inTransaction = false;
        persistSqlite();
      },
      async rollback() {
        try {
          db.run('ROLLBACK;');
        } catch (_) {}
        inTransaction = false;
      },
      release() {},
    };
  },
};

const useMysql = shouldUseMysql();
const pool = useMysql ? mysql.createPool(getDbConfig(true)) : sqlitePool;

module.exports = {
  pool,
  getDbConfig,
  useMysql,
  dbEngine: useMysql ? 'mysql' : 'sqlite',
};
