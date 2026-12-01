import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { seedCampusAnalyticsData } from './seedAnalyticsData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Build mysql2 connection configuration supporting:
 * 1) Explicit DB_* variables (local or custom MySQL)
 * 2) Vercel TiDB Cloud integration variables (TIDB_HOST, TIDB_PORT, TIDB_USER, TIDB_PASSWORD, TIDB_DATABASE)
 * 3) Connection URI via DATABASE_URL
 */
export function buildDbConfig() {
  const forceLocal = process.env.DB_TARGET === 'local';
  let host = process.env.DB_HOST || '127.0.0.1';
  let port = parseInt(process.env.DB_PORT || '3306', 10);
  let user = process.env.DB_USER || 'root';
  let password = process.env.DB_PASSWORD ?? '';
  let database = process.env.DB_NAME || 'ecotrack_db';
  let urlRequestsSsl = false;
  let usingCloudSource = false;

  if (!forceLocal && process.env.TIDB_HOST) {
    host = process.env.TIDB_HOST;
    port = parseInt(process.env.TIDB_PORT || '4000', 10);
    user = process.env.TIDB_USER || user;
    password = process.env.TIDB_PASSWORD ?? password;
    database = process.env.TIDB_DATABASE || database;
    usingCloudSource = true;
  } else if (!forceLocal && process.env.DATABASE_URL) {
    try {
      const parsed = new URL(process.env.DATABASE_URL);
      if (parsed.hostname) host = parsed.hostname;
      if (parsed.port) port = parseInt(parsed.port, 10);
      if (parsed.username) user = decodeURIComponent(parsed.username);
      if (parsed.password) password = decodeURIComponent(parsed.password);
      if (parsed.pathname && parsed.pathname.length > 1) {
        database = decodeURIComponent(parsed.pathname.slice(1));
      }
      const sslParam = parsed.searchParams.get('ssl') || parsed.searchParams.get('sslaccept') || parsed.searchParams.get('ssl-mode');
      if (sslParam && sslParam !== 'false' && sslParam !== 'disabled') {
        urlRequestsSsl = true;
      }
      usingCloudSource = true;
    } catch (err) {
      console.warn('[Database Config] Failed to parse DATABASE_URL, falling back to discrete env vars:', err.message);
    }
  }

  const isLocalHost = host === '127.0.0.1' || host === 'localhost';
  const isTiDBHost = Boolean(!forceLocal && process.env.TIDB_HOST) || host.endsWith('.tidbcloud.com') || urlRequestsSsl;
  const sslEnabled =
    process.env.DB_SSL === 'true' ||
    (process.env.DB_SSL !== 'false' && (isTiDBHost || (!isLocalHost && Boolean(process.env.VERCEL))));

  const config = {
    host,
    port: Number.isFinite(port) ? port : (isTiDBHost ? 4000 : 3306),
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: process.env.VERCEL ? 5 : 10,
    maxIdle: process.env.VERCEL ? 3 : 10,
    idleTimeout: 60000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    queueLimit: 0,
    charset: 'utf8mb4',
  };

  // Only use Unix socket when explicitly targeting local MySQL without TiDB/DATABASE_URL
  if (isLocalHost && !usingCloudSource && process.env.DB_SOCKET) {
    config.socketPath = process.env.DB_SOCKET;
  }

  if (sslEnabled) {
    config.ssl = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
    };
  }

  return config;
}

const dbConfig = buildDbConfig();

export const dbConnectionMeta = {
  host: dbConfig.host,
  port: dbConfig.port,
  database: dbConfig.database,
  sslEnabled: Boolean(dbConfig.ssl),
  isTiDB: Boolean(process.env.TIDB_HOST) || dbConfig.host.endsWith('.tidbcloud.com'),
};

export const pool = mysql.createPool(dbConfig);

/**
 * Initialize database schema and seed default admin account (idempotent & non-destructive)
 */
export async function initializeDatabase() {
  let connection;
  try {
    connection = await pool.getConnection();
    console.log(`[MySQL] Connected to '${dbConfig.database}' on ${dbConfig.host}:${dbConfig.port} (TLS: ${dbConfig.ssl ? 'enabled' : 'disabled'})`);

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

    // 2. Activities Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activities (
        activity_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        category_id VARCHAR(100) NOT NULL,
        category_name VARCHAR(255) NOT NULL,
        activity_name VARCHAR(255) NOT NULL,
        statement TEXT NOT NULL,
        quantity VARCHAR(100) DEFAULT NULL,
        unit VARCHAR(50) DEFAULT NULL,
        activity_date VARCHAR(50) NOT NULL,
        location VARCHAR(255) DEFAULT 'College Campus',
        campaign_id VARCHAR(100) DEFAULT NULL,
        photo_url VARCHAR(500) DEFAULT NULL,
        status ENUM('Pending', 'Under Review', 'Approved', 'Rejected', 'Flagged', 'Correction Requested') DEFAULT 'Pending',
        risk_level ENUM('Low Risk', 'Medium Risk', 'High Risk') DEFAULT 'Low Risk',
        correction_instructions TEXT DEFAULT NULL,
        points_awarded INT DEFAULT 0,
        admin_note TEXT DEFAULT NULL,
        rejection_reason TEXT DEFAULT NULL,
        reviewed_by INT DEFAULT NULL,
        reviewed_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_act_user (user_id),
        INDEX idx_act_status (status),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Migrate activities table columns if needed
    const [actCols] = await connection.query(`SHOW COLUMNS FROM activities`);
    const actColNames = actCols.map((c) => c.Field);
    if (!actColNames.includes('risk_level')) {
      await connection.query(`ALTER TABLE activities ADD COLUMN risk_level ENUM('Low Risk', 'Medium Risk', 'High Risk') DEFAULT 'Low Risk'`);
    }
    if (!actColNames.includes('correction_instructions')) {
      await connection.query(`ALTER TABLE activities ADD COLUMN correction_instructions TEXT DEFAULT NULL`);
    }
    if (!actColNames.includes('baseline_transport_mode')) {
      await connection.query(`ALTER TABLE activities ADD COLUMN baseline_transport_mode VARCHAR(100) DEFAULT NULL`);
    }
    if (!actColNames.includes('waste_category')) {
      await connection.query(`ALTER TABLE activities ADD COLUMN waste_category VARCHAR(100) DEFAULT NULL`);
    }
    if (!actColNames.includes('waste_activity_type')) {
      await connection.query(`ALTER TABLE activities ADD COLUMN waste_activity_type VARCHAR(100) DEFAULT NULL`);
    }
    // Update activities.status enum only if missing expected values (avoids redundant DDL on TiDB)
    const statusCol = actCols.find((c) => c.Field === 'status');
    if (statusCol && !String(statusCol.Type || '').includes("'Correction Requested'")) {
      await connection.query(`ALTER TABLE activities MODIFY COLUMN status ENUM('Pending', 'Under Review', 'Approved', 'Rejected', 'Flagged', 'Correction Requested') DEFAULT 'Pending'`);
    }


    // 3. Activity Status History Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_status_history (
        history_id INT AUTO_INCREMENT PRIMARY KEY,
        activity_id INT NOT NULL,
        status VARCHAR(50) NOT NULL,
        note TEXT DEFAULT NULL,
        changed_by INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_hist_act (activity_id),
        FOREIGN KEY (activity_id) REFERENCES activities(activity_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 4. Environmental Reports Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS reports (
        report_id INT AUTO_INCREMENT PRIMARY KEY,
        reference_id VARCHAR(100) NOT NULL UNIQUE,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        location VARCHAR(255) NOT NULL,
        date_observed VARCHAR(50) NOT NULL,
        photo_url VARCHAR(500) DEFAULT NULL,
        status ENUM('Pending', 'Under Review', 'In Progress', 'Resolved', 'Rejected') DEFAULT 'Pending',
        priority ENUM('Low', 'Medium', 'High', 'Urgent') DEFAULT 'Medium',
        assigned_to VARCHAR(255) DEFAULT NULL,
        admin_note TEXT DEFAULT NULL,
        resolution_note TEXT DEFAULT NULL,
        rejection_reason TEXT DEFAULT NULL,
        reviewed_by INT DEFAULT NULL,
        resolved_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_rep_user (user_id),
        INDEX idx_rep_status (status),
        INDEX idx_rep_ref (reference_id),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Migrate reports table columns if needed
    const [repCols] = await connection.query(`SHOW COLUMNS FROM reports`);
    const repColNames = repCols.map((c) => c.Field);
    if (!repColNames.includes('priority')) {
      await connection.query(`ALTER TABLE reports ADD COLUMN priority ENUM('Low', 'Medium', 'High', 'Urgent') DEFAULT 'Medium'`);
    }
    if (!repColNames.includes('assigned_to')) {
      await connection.query(`ALTER TABLE reports ADD COLUMN assigned_to VARCHAR(255) DEFAULT NULL`);
    }

    // 5. Report Status History Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS report_status_history (
        history_id INT AUTO_INCREMENT PRIMARY KEY,
        report_id INT NOT NULL,
        status VARCHAR(50) NOT NULL,
        note TEXT DEFAULT NULL,
        changed_by INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_hist_rep (report_id),
        FOREIGN KEY (report_id) REFERENCES reports(report_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 6. Campaigns Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        campaign_id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        status ENUM('Upcoming', 'Active', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Active',
        start_date VARCHAR(50) NOT NULL,
        end_date VARCHAR(50) DEFAULT NULL,
        registration_start_date VARCHAR(50) DEFAULT NULL,
        registration_end_date VARCHAR(50) DEFAULT NULL,
        time VARCHAR(100) DEFAULT NULL,
        location VARCHAR(255) DEFAULT 'Campus',
        organizer VARCHAR(255) DEFAULT 'Campus Sustainability Team',
        description TEXT DEFAULT NULL,
        target_participants INT DEFAULT 100,
        impact_goal VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_camp_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure registration date columns exist in campaigns
    const [campCols] = await connection.query(`SHOW COLUMNS FROM campaigns`);
    const campColNames = campCols.map((c) => c.Field);
    if (!campColNames.includes('registration_start_date')) {
      await connection.query(`ALTER TABLE campaigns ADD COLUMN registration_start_date VARCHAR(50) DEFAULT NULL AFTER end_date`);
    }
    if (!campColNames.includes('registration_end_date')) {
      await connection.query(`ALTER TABLE campaigns ADD COLUMN registration_end_date VARCHAR(50) DEFAULT NULL AFTER registration_start_date`);
    }

    // 7. Campaign Participants Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS campaign_participants (
        participant_id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id VARCHAR(100) NOT NULL,
        user_id INT NOT NULL,
        status ENUM('Active', 'Completed', 'Cancelled') DEFAULT 'Active',
        role VARCHAR(100) DEFAULT 'Volunteer Participant',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_cp_user (user_id),
        INDEX idx_cp_camp (campaign_id),
        UNIQUE KEY uk_cp_camp_user (campaign_id, user_id),
        FOREIGN KEY (campaign_id) REFERENCES campaigns(campaign_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure unique key uk_cp_camp_user exists in campaign_participants
    const [cpIndexes] = await connection.query(`SHOW INDEX FROM campaign_participants`);
    const cpIndexNames = cpIndexes.map((i) => i.Key_name);
    if (!cpIndexNames.includes('uk_cp_camp_user')) {
      await connection.query(`ALTER TABLE campaign_participants ADD UNIQUE KEY uk_cp_camp_user (campaign_id, user_id)`);
    }

    // 8. Admin Audit Logs Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        log_id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        action_type VARCHAR(100) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id VARCHAR(100) NOT NULL,
        description TEXT NOT NULL,
        details JSON DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_audit_admin (admin_id),
        INDEX idx_audit_created (created_at),
        INDEX idx_audit_action (action_type),
        FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 9. User Points Adjustments Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_points_adjustments (
        adjustment_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        admin_id INT NOT NULL,
        points_change INT NOT NULL,
        reason VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_adj_user (user_id),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 10. User Account Management & Status Migration
    const [userCols] = await connection.query(`SHOW COLUMNS FROM users`);
    const userColNames = userCols.map((c) => c.Field);

    if (!userColNames.includes('account_status')) {
      await connection.query(`
        ALTER TABLE users
        ADD COLUMN account_status ENUM('Active', 'Suspended', 'Deactivated') DEFAULT 'Active',
        ADD COLUMN suspension_reason TEXT DEFAULT NULL,
        ADD COLUMN suspended_at TIMESTAMP NULL DEFAULT NULL,
        ADD COLUMN suspended_by INT DEFAULT NULL,
        ADD COLUMN student_id VARCHAR(100) DEFAULT NULL,
        ADD COLUMN admin_notes TEXT DEFAULT NULL
      `);
      console.log('[MySQL] Added account_status and administration fields to users table.');
    }



    // 11. User Account History Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_account_history (
        history_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        action_type VARCHAR(50) NOT NULL,
        previous_value VARCHAR(255) DEFAULT NULL,
        new_value VARCHAR(255) DEFAULT NULL,
        note TEXT DEFAULT NULL,
        performed_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_uah_user (user_id),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 12. Activity Points Rules Table (Central configuration for dynamic rewards)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_point_rules (
        rule_id INT AUTO_INCREMENT PRIMARY KEY,
        category_id VARCHAR(100) NOT NULL,
        category_name VARCHAR(255) NOT NULL,
        activity_name VARCHAR(255) NOT NULL,
        reward_method ENUM('fixed', 'quantity_based', 'points_per_unit', 'tier_based', 'base_plus_quantity', 'custom_formula') DEFAULT 'fixed',
        fixed_points INT NOT NULL DEFAULT 20,
        base_points INT NOT NULL DEFAULT 0,
        points_per_unit DECIMAL(10,2) DEFAULT 0.00,
        formula_expression VARCHAR(500) DEFAULT NULL,
        tier_ranges_json JSON DEFAULT NULL,
        unit VARCHAR(50) DEFAULT NULL,
        maximum_points INT NOT NULL DEFAULT 100,
        minimum_quantity DECIMAL(10,2) DEFAULT 0.00,
        daily_limit INT DEFAULT NULL,
        weekly_limit INT DEFAULT NULL,
        monthly_limit INT DEFAULT NULL,
        is_enabled TINYINT(1) DEFAULT 1,
        current_version INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        updated_by INT DEFAULT NULL,
        UNIQUE KEY unique_category_activity (category_id, activity_name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure columns exist if table was created previously
    try {
      const [cols] = await connection.query(
        `SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'activity_point_rules'`,
        [dbConfig.database]
      );
      const colNames = cols.map(c => c.COLUMN_NAME);
      const rewardMethodCol = cols.find((c) => c.COLUMN_NAME === 'reward_method');
      if (rewardMethodCol && !String(rewardMethodCol.COLUMN_TYPE || '').includes("'custom_formula'")) {
        await connection.query(`ALTER TABLE activity_point_rules MODIFY COLUMN reward_method ENUM('fixed', 'quantity_based', 'points_per_unit', 'tier_based', 'base_plus_quantity', 'custom_formula') DEFAULT 'fixed'`);
      }
      if (!colNames.includes('base_points')) {
        await connection.query(`ALTER TABLE activity_point_rules ADD COLUMN base_points INT NOT NULL DEFAULT 0 AFTER fixed_points`);
      }
      if (!colNames.includes('formula_expression')) {
        await connection.query(`ALTER TABLE activity_point_rules ADD COLUMN formula_expression VARCHAR(500) DEFAULT NULL AFTER points_per_unit`);
      }
      if (!colNames.includes('tier_ranges_json')) {
        await connection.query(`ALTER TABLE activity_point_rules ADD COLUMN tier_ranges_json JSON DEFAULT NULL AFTER formula_expression`);
      }
      if (!colNames.includes('monthly_limit')) {
        await connection.query(`ALTER TABLE activity_point_rules ADD COLUMN monthly_limit INT DEFAULT NULL AFTER weekly_limit`);
      }
    } catch (e) {
      console.log('[MySQL] activity_point_rules column check:', e.message);
    }

    // 12b. Activity Point Rule Tiers Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_point_rule_tiers (
        tier_id INT AUTO_INCREMENT PRIMARY KEY,
        rule_id INT NOT NULL,
        min_quantity DECIMAL(10,2) NOT NULL,
        max_quantity DECIMAL(10,2) DEFAULT NULL,
        reward_points INT NOT NULL,
        INDEX idx_aprt_rule (rule_id),
        FOREIGN KEY (rule_id) REFERENCES activity_point_rules(rule_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 13. Activity Point Rule Version History Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_point_rule_history (
        history_id INT AUTO_INCREMENT PRIMARY KEY,
        rule_id INT NOT NULL,
        activity_name VARCHAR(255) NOT NULL,
        previous_configuration JSON NOT NULL,
        new_configuration JSON NOT NULL,
        version INT NOT NULL,
        changed_by INT NOT NULL,
        change_reason VARCHAR(255) DEFAULT NULL,
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_aprh_rule (rule_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 14. Points Transactions Table (Campus Source-of-Truth Ledger)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS points_transactions (
        transaction_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        transaction_type ENUM('Activity Reward', 'Campaign Bonus', 'Special Event Reward', 'Manual Adjustment', 'Reversal', 'Correction') NOT NULL,
        points_delta INT NOT NULL,
        reference_type VARCHAR(50) DEFAULT NULL,
        reference_id VARCHAR(100) DEFAULT NULL,
        rule_version INT DEFAULT NULL,
        calculation_details TEXT DEFAULT NULL,
        reason VARCHAR(255) DEFAULT NULL,
        created_by INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pt_user (user_id),
        INDEX idx_pt_type (transaction_type),
        INDEX idx_pt_date (created_at),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 15. Campaign Reward Rules Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS campaign_reward_rules (
        reward_rule_id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id VARCHAR(100) NOT NULL,
        reward_condition ENUM('verified_participation', 'completion', 'approved_activity', 'goal_achieved') DEFAULT 'verified_participation',
        points INT NOT NULL DEFAULT 50,
        maximum_eligible_participants INT DEFAULT NULL,
        is_enabled TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_crr_camp (campaign_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Seed default activity points rules if table is empty
    const [ruleCount] = await connection.query(`SELECT COUNT(*) as count FROM activity_point_rules`);
    if (ruleCount[0].count === 0) {
      const defaultRules = [
        // Waste & Recycling
        ['waste-recycling', 'Waste & Recycling', 'Recycled plastic, paper, glass, or metal', 'quantity_based', 15, 3.0, 'kg', 50, 1.0, 100, 300, 1, 1],
        ['waste-recycling', 'Waste & Recycling', 'Segregated wet and dry waste', 'fixed', 20, 0.0, 'kg', 50, 0.0, 40, 120, 1, 1],
        ['waste-recycling', 'Waste & Recycling', 'Composted food or garden waste', 'quantity_based', 25, 5.0, 'kg', 75, 1.0, 100, 300, 1, 1],
        ['waste-recycling', 'Waste & Recycling', 'Participated in a litter cleanup', 'fixed', 35, 0.0, 'hours', 100, 0.0, 70, 200, 1, 1],
        ['waste-recycling', 'Waste & Recycling', 'Disposed of e-waste through an authorized collection point', 'fixed', 30, 0.0, 'kg', 100, 0.0, 60, 180, 1, 1],
        ['waste-recycling', 'Waste & Recycling', 'Recycled plastic bottles and containers', 'quantity_based', 15, 3.0, 'kg', 50, 0.5, 100, 300, 1, 1],
        ['waste-recycling', 'Waste & Recycling', 'Recycled paper and cardboard', 'quantity_based', 10, 2.0, 'kg', 40, 0.5, 80, 240, 1, 1],

        // Tree Planting & Biodiversity
        ['tree-planting', 'Tree Planting & Biodiversity', 'Planted a sapling', 'fixed', 20, 0.0, 'saplings', 100, 1.0, 80, 240, 1, 1],
        ['tree-planting', 'Tree Planting & Biodiversity', 'Planted Native Sapling', 'fixed', 25, 0.0, 'saplings', 100, 1.0, 100, 300, 1, 1],
        ['tree-planting', 'Tree Planting & Biodiversity', 'Maintained or watered an existing sapling', 'fixed', 15, 0.0, 'saplings', 50, 1.0, 30, 90, 1, 1],
        ['tree-planting', 'Tree Planting & Biodiversity', 'Participated in a native-planting drive', 'fixed', 40, 0.0, 'saplings', 150, 1.0, 120, 360, 1, 1],
        ['tree-planting', 'Tree Planting & Biodiversity', 'Helped maintain a community garden', 'fixed', 25, 0.0, 'hours', 100, 0.0, 50, 150, 1, 1],
        ['tree-planting', 'Tree Planting & Biodiversity', 'Participated in a habitat or biodiversity cleanup', 'fixed', 30, 0.0, 'hours', 100, 0.0, 60, 180, 1, 1],

        // Sustainable Transport
        ['sustainable-transport', 'Sustainable Transport', 'Cycled instead of using a motor vehicle', 'quantity_based', 10, 2.0, 'km', 50, 1.0, 60, 180, 1, 1],
        ['sustainable-transport', 'Sustainable Transport', 'Cycled to Campus', 'quantity_based', 15, 2.5, 'km', 60, 1.0, 80, 240, 1, 1],
        ['sustainable-transport', 'Sustainable Transport', 'Walked instead of taking a motor vehicle', 'quantity_based', 10, 2.0, 'km', 40, 1.0, 50, 150, 1, 1],
        ['sustainable-transport', 'Sustainable Transport', 'Used public transport', 'fixed', 15, 0.0, 'trips', 50, 1.0, 45, 135, 1, 1],
        ['sustainable-transport', 'Sustainable Transport', 'Carpooled with others', 'fixed', 20, 0.0, 'trips', 60, 1.0, 60, 180, 1, 1],
        ['sustainable-transport', 'Sustainable Transport', 'Participated in a cycle-to-campus campaign', 'fixed', 30, 0.0, 'trips', 100, 1.0, 60, 180, 1, 1],

        // Energy & Water Conservation
        ['energy-water', 'Energy & Water Conservation', 'Switched off unused lights or equipment', 'fixed', 15, 0.0, 'kWh', 50, 0.0, 45, 135, 1, 1],
        ['energy-water', 'Energy & Water Conservation', 'Used Natural Daylight', 'fixed', 15, 0.0, 'hrs', 50, 0.0, 45, 135, 1, 1],
        ['energy-water', 'Energy & Water Conservation', 'Identified and reported a water leak', 'fixed', 25, 0.0, 'litres', 100, 0.0, 50, 150, 1, 1],
        ['energy-water', 'Energy & Water Conservation', 'Participated in a water-saving initiative', 'quantity_based', 15, 1.0, 'litres', 60, 5.0, 60, 180, 1, 1],
        ['energy-water', 'Energy & Water Conservation', 'Adopted a personal reusable water bottle to reduce tap-side spills', 'fixed', 10, 0.0, 'instances', 30, 0.0, 20, 60, 1, 1],

        // Community & Awareness
        ['community-awareness', 'Community & Awareness', 'Conducted an environmental awareness session', 'fixed', 35, 0.0, 'hours', 100, 1.0, 70, 210, 1, 1],
        ['community-awareness', 'Community & Awareness', 'Created campus posters or digital campaign flyers', 'fixed', 20, 0.0, 'items', 60, 1.0, 40, 120, 1, 1],
        ['community-awareness', 'Community & Awareness', 'Organized a sustainability quiz or campus booth', 'fixed', 30, 0.0, 'hours', 100, 1.0, 60, 180, 1, 1],
        ['community-awareness', 'Community & Awareness', 'Attended an invited green lecture or workshop', 'fixed', 15, 0.0, 'hours', 50, 1.0, 30, 90, 1, 1],
        ['community-awareness', 'Community & Awareness', 'Volunteered for a sustainability campaign', 'fixed', 40, 0.0, 'hours', 120, 1.0, 80, 240, 1, 1],
      ];

      for (const r of defaultRules) {
        await connection.query(`
          INSERT INTO activity_point_rules
          (category_id, category_name, activity_name, reward_method, fixed_points, points_per_unit, unit, maximum_points, minimum_quantity, daily_limit, weekly_limit, is_enabled, current_version)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
        `, r);
      }
      console.log('[MySQL] Seeded default activity points rules.');
    }

    // Backfill points_transactions ledger from approved activities if ledger is empty
    const [txCount] = await connection.query(`SELECT COUNT(*) as count FROM points_transactions`);
    if (txCount[0].count === 0) {
      // 1. Backfill approved activities
      const [approvedActs] = await connection.query(`
        SELECT activity_id, user_id, activity_name, points_awarded, reviewed_by, reviewed_at, created_at
        FROM activities
        WHERE status = 'Approved' AND points_awarded > 0
      `);

      for (const a of approvedActs) {
        await connection.query(`
          INSERT INTO points_transactions
          (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by, created_at)
          VALUES (?, 'Activity Reward', ?, 'activity', CONCAT('ACT', LPAD(?, 3, '0')), 'Verified activity approval', CONCAT('Approved activity: ', ?), ?, COALESCE(?, ?))
        `, [a.user_id, a.points_awarded, a.activity_id, a.activity_name, a.reviewed_by || 2, a.reviewed_at, a.created_at]);
      }

      // 2. Backfill manual adjustments
      const [adjustments] = await connection.query(`
        SELECT adjustment_id, user_id, admin_id, points_change, reason, created_at
        FROM user_points_adjustments
      `);

      for (const adj of adjustments) {
        await connection.query(`
          INSERT INTO points_transactions
          (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by, created_at)
          VALUES (?, 'Manual Adjustment', ?, 'adjustment', CONCAT('ADJ', ?), 'Administrative manual point adjustment', ?, ?, ?)
        `, [adj.user_id, adj.points_change, adj.adjustment_id, adj.reason, adj.admin_id, adj.created_at]);
      }

      console.log('[MySQL] Reconciled and backfilled points_transactions ledger from historical activities.');
    }

    // Seed administrator account securely in MySQL for faculty/student evaluation
    const demoEmail = 'admin@ecotrack.demo';
    const [demoRows] = await connection.query(`SELECT user_id FROM users WHERE email = ?`, [demoEmail]);

    let adminUserId = null;
    if (demoRows.length === 0) {
      const hashedDemoPass = await bcrypt.hash('6769', 10);
      const [ins] = await connection.query(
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
      adminUserId = ins.insertId;
      console.log('[MySQL] Seeded demo admin user in database.');
    } else {
      adminUserId = demoRows[0].user_id;
    }

    // Seed initial campaigns if table is empty
    const [campRows] = await connection.query(`SELECT COUNT(*) as count FROM campaigns`);
    if (campRows[0].count === 0) {
      await connection.query(`
        INSERT INTO campaigns (campaign_id, title, category, status, start_date, end_date, time, location, organizer, description, target_participants, impact_goal)
        VALUES
        ('camp-cleanup-2026', 'Campus Cleanup Drive', 'Cleanup', 'Active', '2026-11-15', '2026-11-15', '09:00 AM - 12:30 PM', 'North Campus Quad & Quadrangle Lawns', 'EcoTrack Campus Green Team', 'Join students and faculty for an organized plastic collection and recycling drive across the academic quads and student cafeteria zones.', 150, 'Collect and segregate 300+ kg of recyclable campus waste'),
        ('camp-tree-plantation-2026', 'Tree Plantation Week', 'Plantation', 'Active', '2026-12-01', '2026-12-07', '10:00 AM - 02:00 PM', 'Campus Botanical Zone & Sports Fields', 'Department of Environmental Engineering', 'Help plant 100 native saplings including Neem, Peepal, and Gulmohar to enhance canopy shade and local bird biodiversity.', 80, 'Plant 100 native trees and install drip watering guides'),
        ('camp-save-water-2027', 'Save Water Campaign', 'Conservation', 'Upcoming', '2027-01-10', '2027-01-20', 'All Day Initiative', 'Campus Hostels, Laboratories & Mess Facilities', 'Campus Sustainability Council', 'Comprehensive water conservation audit and aerator nozzle installation across university washrooms and laboratory sinks.', 60, 'Reduce average daily tap discharge by 35% across campus blocks'),
        ('camp-e-waste-drive-2026', 'Campus E-Waste Collection Marathon', 'Waste & Recycling', 'Active', '2026-10-10', '2026-11-10', '10:00 AM - 04:00 PM', 'Technology Quad Central Dropzone', 'Department of Computer Science & Green Council', 'Safely collect old motherboards, cables, dead cells, and depleted electronics for authorized zero-landfill e-waste processing.', 120, 'Segregate 200+ kg of toxic electronic scrap from municipal streams'),
        ('camp-green-induction-2025', 'Green Campus Induction & Energy Drive', 'Energy & Water', 'Completed', '2025-08-01', '2025-08-15', 'Morning Sessions', 'Main Auditorium & Solar Arrays', 'Dean of Student Affairs', 'Orientation sessions for incoming freshmen on daylight harvesting, vampire energy reduction, and campus recycling hubs.', 200, 'Audit 40 campus study rooms and install daylight monitoring guides')
      `);
      console.log('[MySQL] Seeded campaigns table.');
    }

    // 16. Official Environmental Factors Registry (Government of India Baseline Standards)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS environmental_factors (
        factor_id INT AUTO_INCREMENT PRIMARY KEY,
        factor_key VARCHAR(100) UNIQUE NOT NULL,
        factor_name VARCHAR(255) NOT NULL,
        category VARCHAR(50) NOT NULL,
        numerical_value DECIMAL(10, 4) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        financial_year VARCHAR(20) NOT NULL,
        version VARCHAR(50) NOT NULL,
        authority VARCHAR(255) NOT NULL,
        source_url VARCHAR(500) NOT NULL,
        methodology_description TEXT DEFAULT NULL,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_ef_cat (category),
        INDEX idx_ef_key (factor_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 17. Student Environmental Impacts Table (Campus Verified Physical Metrics)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS environmental_impacts (
        impact_id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        activity_id INT NOT NULL,
        impact_type ENUM('co2_avoided', 'electricity_saved', 'water_conserved', 'waste_recycled', 'trees_planted', 'distance_travelled') NOT NULL,
        waste_type VARCHAR(50) DEFAULT NULL,
        impact_quantity DECIMAL(12, 4) NOT NULL,
        impact_unit VARCHAR(50) NOT NULL,
        baseline_value DECIMAL(12, 4) DEFAULT NULL,
        actual_value DECIMAL(12, 4) DEFAULT NULL,
        calculation_method VARCHAR(100) NOT NULL,
        calculation_formula VARCHAR(255) NOT NULL,
        emission_factor DECIMAL(10, 4) DEFAULT NULL,
        emission_factor_unit VARCHAR(50) DEFAULT NULL,
        emission_factor_source VARCHAR(255) DEFAULT NULL,
        emission_factor_version VARCHAR(50) DEFAULT NULL,
        applicable_financial_year VARCHAR(20) DEFAULT NULL,
        source_url VARCHAR(500) DEFAULT NULL,
        is_estimated TINYINT(1) DEFAULT 0,
        equipment_name VARCHAR(100) DEFAULT NULL,
        rated_power_watts DECIMAL(10, 2) DEFAULT NULL,
        operating_hours DECIMAL(10, 2) DEFAULT NULL,
        assumptions TEXT DEFAULT NULL,
        verification_status ENUM('Verified', 'Estimated', 'Unquantifiable') DEFAULT 'Verified',
        transport_method VARCHAR(100) DEFAULT NULL,
        baseline_transport_mode VARCHAR(100) DEFAULT NULL,
        distance_km DECIMAL(10, 2) DEFAULT NULL,
        emission_factor_g_per_km DECIMAL(10, 2) DEFAULT NULL,
        calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uk_act_impact (activity_id, impact_type),
        INDEX idx_ei_student (student_id),
        INDEX idx_ei_act (activity_id),
        INDEX idx_ei_type (impact_type),
        INDEX idx_ei_date (calculated_at),
        FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (activity_id) REFERENCES activities(activity_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Column migrations for environmental_impacts table
    const [eiCols] = await connection.query(`SHOW COLUMNS FROM environmental_impacts`);
    const eiColNames = eiCols.map((c) => c.Field);
    if (!eiColNames.includes('transport_method')) {
      await connection.query(`ALTER TABLE environmental_impacts ADD COLUMN transport_method VARCHAR(100) DEFAULT NULL`);
    }
    if (!eiColNames.includes('baseline_transport_mode')) {
      await connection.query(`ALTER TABLE environmental_impacts ADD COLUMN baseline_transport_mode VARCHAR(100) DEFAULT NULL`);
    }
    if (!eiColNames.includes('distance_km')) {
      await connection.query(`ALTER TABLE environmental_impacts ADD COLUMN distance_km DECIMAL(10, 2) DEFAULT NULL`);
    }
    if (!eiColNames.includes('emission_factor_g_per_km')) {
      await connection.query(`ALTER TABLE environmental_impacts ADD COLUMN emission_factor_g_per_km DECIMAL(10, 2) DEFAULT NULL`);
    }
    const impactTypeCol = eiCols.find((c) => c.Field === 'impact_type');
    if (impactTypeCol && !String(impactTypeCol.Type || '').includes("'distance_travelled'")) {
      await connection.query(`ALTER TABLE environmental_impacts MODIFY COLUMN impact_type ENUM('co2_avoided', 'electricity_saved', 'water_conserved', 'waste_recycled', 'trees_planted', 'distance_travelled') NOT NULL`);
    }

    // 18. Express Session Storage Table (for persistent sessions across Vercel serverless invocations)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        sid VARCHAR(128) NOT NULL PRIMARY KEY,
        expires INT UNSIGNED NOT NULL,
        sess MEDIUMTEXT NOT NULL,
        INDEX idx_sessions_expires (expires)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Seed default official factors if table is empty
    const [factorCount] = await connection.query(`SELECT COUNT(*) as count FROM environmental_factors`);
    if (factorCount[0].count === 0) {
      await connection.query(`
        INSERT INTO environmental_factors
        (factor_key, factor_name, category, numerical_value, unit, financial_year, version, authority, source_url, methodology_description)
        VALUES
        ('CEA_GRID_ELECTRICITY_2025_26', 'CEA Indian National Grid Weighted-Average Emission Factor (FY 2025-26)', 'electricity', 0.6750, 'kg CO2/kWh', '2025-26', 'Version 22.0', 'Central Electricity Authority (CEA), Ministry of Power, Government of India', 'https://cea.nic.in/cdm-co2-baseline-database/?lang=en', 'CO2 avoided (kg) = Verified electricity saved (kWh) × CEA grid emission factor (0.675 kg CO2/kWh). Based on Central Electricity Authority CDM CO2 Baseline Database Version 22.0 user guide.'),
        ('BEE_ENERGY_CONSERVATION', 'Bureau of Energy Efficiency Impact Assessment Protocol', 'energy', 1.0000, 'kWh', '2025-26', 'BEE Impact Assessment June 2023', 'Bureau of Energy Efficiency (BEE), Ministry of Power, Government of India', 'https://beeindia.gov.in/', 'Energy saved (kWh) = Baseline electricity consumption (kWh) - Actual electricity consumption (kWh), or Equipment Power (W) × Operating hours ÷ 1000.'),
        ('CWC_WATER_CONSERVATION', 'CWC / Ministry of Jal Shakti Water Balance Audit Methodology', 'water', 1.0000, 'L', '2025-26', 'Draft Guideline 2023', 'Central Water Commission (CWC), Ministry of Jal Shakti, Government of India', 'https://cwc.gov.in/sites/default/files/DraftGuideline_Water_Audit.pdf', 'Water saved (L) = Baseline water use (L) - Actual water use (L), or verified meter reduction.'),
        ('MOEFCC_SWM_RECYCLING', 'Solid Waste Management Rules 2016 Material Diversion Protocol', 'waste', 1.0000, 'kg', '2025-26', 'SWM Rules 2016', 'Ministry of Environment, Forest and Climate Change (MoEFCC), Government of India', 'https://moef.gov.in/', 'Physical material segregated and diverted from municipal landfill streams in kilograms. Separated by waste stream.'),
        ('MOEFCC_TREE_AFFORESTATION', 'National Afforestation Protocol Direct Verified Count', 'trees', 1.0000, 'trees', '2025-26', 'NAP Guidelines', 'Ministry of Environment, Forest and Climate Change (MoEFCC), Government of India', 'https://moef.gov.in/', 'Verified physical count of native saplings planted and monitored on campus. Carbon sequestration accounted separately.')
      `);
      console.log('[MySQL] Seeded environmental_factors table with official Indian standards.');
    }

    // Seed transport baseline emission factors
    const defaultTransportFactors = [
      ['TRANSPORT_BASELINE_PETROL_CAR', 'Petrol Car Baseline Emission Factor', 'transport', 120.0000, 'g CO2/km', '2025-26', 'Approximate Baseline v1.0', 'Transport Emission Estimation Framework', 'https://beeindia.gov.in/', 'Estimated baseline emissions: Petrol car ~120 g CO2 per passenger-km. Estimated CO2 avoided (kg) = Distance (km) × 120 / 1000.'],
      ['TRANSPORT_BASELINE_PETROL_2W', 'Petrol Two-Wheeler Baseline Emission Factor', 'transport', 40.0000, 'g CO2/km', '2025-26', 'Approximate Baseline v1.0', 'Transport Emission Estimation Framework', 'https://beeindia.gov.in/', 'Estimated baseline emissions: Petrol two-wheeler ~40 g CO2 per km. Estimated CO2 avoided (kg) = Distance (km) × 40 / 1000.'],
      ['TRANSPORT_BASELINE_WALKING', 'Walking Direct Operational Emission Factor', 'transport', 0.0000, 'g CO2/km', '2025-26', 'Zero Emission Standard', 'Active Mobility Baseline', 'https://moef.gov.in/', 'Zero direct operational CO2 emissions for non-motorized pedestrian travel.'],
      ['TRANSPORT_BASELINE_CYCLING', 'Cycling Direct Operational Emission Factor', 'transport', 0.0000, 'g CO2/km', '2025-26', 'Zero Emission Standard', 'Active Mobility Baseline', 'https://moef.gov.in/', 'Zero direct operational CO2 emissions for non-motorized bicycle travel.']
    ];
    for (const tf of defaultTransportFactors) {
      await connection.query(`
        INSERT INTO environmental_factors
        (factor_key, factor_name, category, numerical_value, unit, financial_year, version, authority, source_url, methodology_description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          numerical_value = VALUES(numerical_value),
          methodology_description = VALUES(methodology_description),
          updated_at = CURRENT_TIMESTAMP
      `, tf);
    }

    // Campus analytics data seeding disabled to maintain clean production/evaluation state
    // await seedCampusAnalyticsData();

    console.log('[MySQL] Database schema initialized and verified successfully.');
    return true;
  } catch (err) {
    console.error('[MySQL Error] Database initialization failed:', err.message);
    throw err;
  } finally {
    if (connection) connection.release();
  }
}
