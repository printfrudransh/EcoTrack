import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

// Dependency-ordered tables so parent foreign keys always exist before child rows
const MIGRATION_TABLES = [
  'users',
  'campaigns',
  'campaign_reward_rules',
  'activity_point_rules',
  'activity_point_rule_tiers',
  'activity_point_rule_history',
  'environmental_factors',
  'activities',
  'activity_status_history',
  'campaign_participants',
  'reports',
  'report_status_history',
  'points_transactions',
  'environmental_impacts',
  'user_points_adjustments',
  'user_account_history',
  'admin_audit_logs',
  'verification_tokens',
];

function getTiDBConfig() {
  if (process.env.TIDB_HOST) {
    return {
      host: process.env.TIDB_HOST,
      port: parseInt(process.env.TIDB_PORT || '4000', 10),
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE || 'ecotrack_db',
      ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      },
      charset: 'utf8mb4',
    };
  }

  if (process.env.DATABASE_URL) {
    const parsed = new URL(process.env.DATABASE_URL);
    return {
      host: parsed.hostname,
      port: parseInt(parsed.port || '4000', 10),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname && parsed.pathname.length > 1
        ? decodeURIComponent(parsed.pathname.slice(1))
        : 'ecotrack_db',
      ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      },
      charset: 'utf8mb4',
    };
  }

  return null;
}

function getLocalMySQLConfig() {
  const config = {
    host: process.env.LOCAL_DB_HOST || process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.LOCAL_DB_PORT || process.env.DB_PORT || '3306', 10),
    user: process.env.LOCAL_DB_USER || process.env.DB_USER || 'root',
    password: process.env.LOCAL_DB_PASSWORD ?? process.env.DB_PASSWORD ?? '',
    database: process.env.LOCAL_DB_NAME || process.env.DB_NAME || 'ecotrack_db',
    charset: 'utf8mb4',
  };
  if (process.env.DB_SOCKET) {
    config.socketPath = process.env.DB_SOCKET;
  }
  return config;
}

async function runMigration() {
  const isDryRun = process.argv.includes('--dry-run');
  const tidbConfig = getTiDBConfig();

  if (!tidbConfig || !tidbConfig.host || !tidbConfig.user) {
    console.error('❌ Missing TiDB Cloud credentials.');
    console.error('Set TIDB_HOST, TIDB_PORT, TIDB_USER, TIDB_PASSWORD, TIDB_DATABASE (or DATABASE_URL) and re-run.');
    process.exit(1);
  }

  console.log(`🔄 EcoTrack Safe MySQL → TiDB Cloud Migration (${isDryRun ? 'DRY RUN' : 'LIVE'})`);
  console.log(`   Source: Local MySQL (${getLocalMySQLConfig().database})`);
  console.log(`   Target: TiDB Cloud (${tidbConfig.host}:${tidbConfig.port}/${tidbConfig.database}, TLSv1.2)\n`);

  const localConn = await mysql.createConnection(getLocalMySQLConfig());

  // Ensure target database exists before connecting directly to it
  const targetDb = tidbConfig.database;
  const bootstrapConfig = { ...tidbConfig };
  delete bootstrapConfig.database;
  const tidbBootstrap = await mysql.createConnection(bootstrapConfig);
  await tidbBootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${targetDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await tidbBootstrap.end();

  const tidbConn = await mysql.createConnection(tidbConfig);

  try {
    // 1. Initialize schema non-destructively on TiDB by reusing db.js initializer with TiDB env
    if (!isDryRun) {
      const { initializeDatabase, pool } = await import('../backend/src/config/db.js');
      await initializeDatabase();
      await pool.end();
    }

    // 2. Copy data row-by-row with INSERT IGNORE (never drops, truncates, or overwrites existing records)
    for (const table of MIGRATION_TABLES) {
      const [localRows] = await localConn.query(`SELECT * FROM \`${table}\``);
      const [[tidbBefore]] = await tidbConn.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``).catch(() => [[{ cnt: 0 }]]);

      if (localRows.length === 0) {
        console.log(`• ${table}: 0 source rows (TiDB has ${tidbBefore.cnt})`);
        continue;
      }

      if (isDryRun) {
        console.log(`• ${table}: would migrate ${localRows.length} rows safely via INSERT IGNORE (TiDB currently has ${tidbBefore.cnt})`);
        continue;
      }

      const columns = Object.keys(localRows[0]);
      const colSql = columns.map((c) => `\`${c}\``).join(', ');
      const placeholders = columns.map(() => '?').join(', ');
      const insertSql = `INSERT IGNORE INTO \`${table}\` (${colSql}) VALUES (${placeholders})`;

      let inserted = 0;
      for (const row of localRows) {
        const values = columns.map((col) => {
          const val = row[col];
          // Serialize JSON objects/arrays safely for mysql2 prepared statements
          if (val !== null && typeof val === 'object' && !(val instanceof Date) && !Buffer.isBuffer(val)) {
            return JSON.stringify(val);
          }
          return val;
        });
        const [res] = await tidbConn.query(insertSql, values);
        inserted += res.affectedRows || 0;
      }

      const [[tidbAfter]] = await tidbConn.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
      console.log(`✅ ${table}: source=${localRows.length}, newly_inserted=${inserted}, tidb_total=${tidbAfter.cnt}`);
    }

    console.log('\n🎉 Migration check finished cleanly with zero destructive operations.');
  } finally {
    await localConn.end();
    await tidbConn.end();
  }
}

runMigration().catch((err) => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
