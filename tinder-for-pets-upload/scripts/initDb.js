const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getDbConfig } = require('../db');

/**
 * Removes DROP DATABASE / CREATE DATABASE / USE statements from SQL files
 * so they work both on local MySQL and on managed cloud MySQL databases
 * where the target database is pre-provisioned (e.g. defaultdb / railway).
 */
function stripDatabaseDirectives(sql) {
  return sql
    .replace(/^\s*DROP\s+DATABASE\s+IF\s+EXISTS\s+[^;]+;\s*$/gim, '')
    .replace(/^\s*CREATE\s+DATABASE\s+[^;]+;\s*$/gim, '')
    .replace(/^\s*USE\s+[^;]+;\s*$/gim, '');
}

async function ensureDatabaseAndTables({ reset = false } = {}) {
  const targetConfig = getDbConfig(true);
  const dbName = targetConfig.database;

  // Try creating the database if permitted (works locally; cloud providers may restrict CREATE DATABASE)
  try {
    const serverConn = await mysql.createConnection(getDbConfig(false));
    await serverConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await serverConn.end();
  } catch (err) {
    console.warn(`Note: Skipping CREATE DATABASE (${err.code || err.message}); connecting directly to "${dbName}".`);
  }

  const conn = await mysql.createConnection(targetConfig);
  try {
    const [existingTables] = await conn.query(
      `SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ? AND table_name = 'users'`,
      [dbName]
    );

    const hasTables = existingTables[0].cnt > 0;
    if (hasTables && !reset) {
      const [userRows] = await conn.query('SELECT COUNT(*) AS cnt FROM users');
      if (userRows[0].cnt > 0) {
        console.log(`Database "${dbName}" is already initialized (${userRows[0].cnt} users found).`);
        return { initialized: false, message: 'Already initialized' };
      }
    }

    if (reset && hasTables) {
      await conn.query(`
        SET FOREIGN_KEY_CHECKS = 0;
        DROP TABLE IF EXISTS reviews, adoptions, adoption_applications, matches, swipes, pet_medical_records, pets, pet_breeds, shelters, users;
        SET FOREIGN_KEY_CHECKS = 1;
      `);
    }

    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
    const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');

    const schemaRaw = fs.readFileSync(schemaPath, 'utf8');
    const schemaSql = stripDatabaseDirectives(schemaRaw)
      .replace(/CREATE TABLE /g, 'CREATE TABLE IF NOT EXISTS ');

    await conn.query(schemaSql);
    console.log(`Schema created in "${dbName}".`);

    const [userCheck] = await conn.query('SELECT COUNT(*) AS cnt FROM users');
    if (userCheck[0].cnt === 0) {
      const seedRaw = fs.readFileSync(seedPath, 'utf8');
      const seedSql = stripDatabaseDirectives(seedRaw);
      await conn.query(seedSql);
      console.log(`Seed data inserted into "${dbName}".`);
    }

    return { initialized: true, message: `Initialized "${dbName}" successfully.` };
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  ensureDatabaseAndTables({ reset })
    .then((res) => {
      console.log(res.message);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseAndTables };
