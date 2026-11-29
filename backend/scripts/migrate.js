// Creates the database if needed and applies database/schema.sql.
// Usage: npm run db:migrate
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

// schema.sql only creates missing tables, so column changes made after a
// database was first created are applied here. Each step checks the current
// structure first, so running the migration again is safe. Existing rows are
// kept: columns are only added or relaxed to allow NULL, never dropped.
async function upgradeApplications(connection, database) {
  const [columns] = await connection.query(
    `SELECT COLUMN_NAME AS name, IS_NULLABLE AS nullable
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'applications'`,
    [database],
  );
  const existing = new Map(columns.map((column) => [column.name, column.nullable === 'YES']));

  const added = {
    has_passport: "ENUM('yes','no') NULL AFTER preferred_position",
    emigration_check: "ENUM('ecr','ecnr') NULL AFTER has_passport",
    declaration_at: 'DATETIME NULL AFTER consent_at',
  };
  for (const [column, definition] of Object.entries(added)) {
    if (!existing.has(column)) {
      await connection.query(`ALTER TABLE applications ADD COLUMN ${column} ${definition}`);
      console.log(`applications: added column ${column}`);
    }
  }

  const relaxed = {
    email: 'VARCHAR(190) NULL',
    gender: "ENUM('male','female','other','prefer_not_to_say') NULL",
    profession: 'VARCHAR(150) NULL',
    preferred_opportunity: 'VARCHAR(40) NULL',
    preferred_position: 'VARCHAR(150) NULL',
  };
  for (const [column, definition] of Object.entries(relaxed)) {
    if (existing.get(column) === false) {
      await connection.query(`ALTER TABLE applications MODIFY COLUMN ${column} ${definition}`);
      console.log(`applications: ${column} is now optional`);
    }
  }
}

async function migrate() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    const name = env.db.database.replace(/`/g, '');
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await connection.query(`USE \`${name}\``);
    await connection.query(fs.readFileSync(path.join(env.rootDir, 'database', 'schema.sql'), 'utf8'));
    await upgradeApplications(connection, name);

    const [tables] = await connection.query('SHOW TABLES');
    console.log(`Database "${name}" is ready (${tables.length} tables).`);
  } finally {
    await connection.end();
  }
}

migrate().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exit(1);
});
