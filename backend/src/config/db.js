import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { seedCampusAnalyticsData } from './seedAnalyticsData.js';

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
    // Update activities.status enum to include Flagged and Correction Requested
    await connection.query(`ALTER TABLE activities MODIFY COLUMN status ENUM('Pending', 'Under Review', 'Approved', 'Rejected', 'Flagged', 'Correction Requested') DEFAULT 'Pending'`);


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
        FOREIGN KEY (campaign_id) REFERENCES campaigns(campaign_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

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

    // Seed campaign participants if empty
    const [partRows] = await connection.query(`SELECT COUNT(*) as count FROM campaign_participants`);
    if (partRows[0].count === 0) {
      const [students] = await connection.query(`SELECT user_id FROM users WHERE role = 'student' LIMIT 5`);
      for (const st of students) {
        await connection.query(`
          INSERT INTO campaign_participants (campaign_id, user_id, status, role)
          VALUES ('camp-cleanup-2026', ?, 'Active', 'Volunteer Participant')
        `, [st.user_id]);
      }
      console.log('[MySQL] Seeded campaign participants.');
    }

    // Seed initial admin audit logs if empty
    const [auditRows] = await connection.query(`SELECT COUNT(*) as count FROM admin_audit_logs`);
    if (auditRows[0].count === 0 && adminUserId) {
      await connection.query(`
        INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description, created_at)
        VALUES
        (?, 'APPROVE_ACTIVITY', 'activity', 'A#2', 'Approved activity – Planted a sapling (by Admin)', DATE_SUB(NOW(), INTERVAL 10 MINUTE)),
        (?, 'UPDATE_CAMPAIGN', 'campaign', 'camp-cleanup-2026', 'Updated campaign – "Campus Cleanup Drive"', DATE_SUB(NOW(), INTERVAL 25 MINUTE)),
        (?, 'ADJUST_POINTS', 'points', 'S#7', 'Added points (+50) to Student ID #7 (Maya Patel)', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
        (?, 'RESOLVE_REPORT', 'report', 'R#2', 'Resolved report – Overflowing bin near chemistry labs', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
        (?, 'APPROVE_ACTIVITY', 'activity', 'A#5', 'Approved activity – Planted Native Sapling', DATE_SUB(NOW(), INTERVAL 4 HOUR)),
        (?, 'RESOLVE_REPORT', 'report', 'R#3', 'Resolved report – Facilities dispatched 2 extra bins and cleaned walkway', DATE_SUB(NOW(), INTERVAL 6 HOUR))
      `, [adminUserId, adminUserId, adminUserId, adminUserId, adminUserId, adminUserId]);
      console.log('[MySQL] Seeded initial admin audit logs.');
    }

    connection.release();

    // Seed campus analytics data if needed
    await seedCampusAnalyticsData();

    console.log('[MySQL] Database schema initialized and verified successfully.');
    return true;
  } catch (err) {
    console.error('[MySQL Error] Database initialization failed:', err.message);
    throw err;
  }
}
