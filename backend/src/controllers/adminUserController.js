import { pool } from '../config/db.js';

/**
 * GET /api/admin/users/stats
 * Return 7 KPI counts for User Management
 */
export async function getUserStats(req, res) {
  try {
    const [counts] = await pool.query(`
      SELECT
        COUNT(CASE WHEN role = 'student' THEN 1 END) as totalStudents,
        COUNT(CASE WHEN role = 'student' AND (account_status = 'Active' OR account_status IS NULL) THEN 1 END) as activeStudents,
        COUNT(CASE WHEN role = 'student' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as newRegistrations,
        COUNT(CASE WHEN role = 'student' AND account_status = 'Suspended' THEN 1 END) as suspendedAccounts
      FROM users
    `);

    const [actUsers] = await pool.query(`
      SELECT
        COUNT(DISTINCT user_id) as studentsWithActivities,
        COUNT(DISTINCT CASE WHEN status = 'Approved' THEN user_id END) as verifiedContributors
      FROM activities
    `);

    const [campUsers] = await pool.query(`
      SELECT COUNT(DISTINCT user_id) as campaignParticipants
      FROM campaign_participants
    `);

    const row = counts[0] || {};
    const actRow = actUsers[0] || {};
    const campRow = campUsers[0] || {};

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: Number(row.totalStudents) || 0,
        activeStudents: Number(row.activeStudents) || 0,
        newRegistrations: Number(row.newRegistrations) || 0,
        suspendedAccounts: Number(row.suspendedAccounts) || 0,
        studentsWithActivities: Number(actRow.studentsWithActivities) || 0,
        verifiedContributors: Number(actRow.verifiedContributors) || 0,
        campaignParticipants: Number(campRow.campaignParticipants) || 0,
      },
    });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserStats:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch user statistics.' });
  }
}

/**
 * GET /api/admin/users
 * Filtered, sorted and paginated student directory
 */
export async function getAdminUsers(req, res) {
  try {
    const {
      search,
      department,
      status, // 'Active' | 'Suspended' | 'All'
      activityFilter, // 'all' | 'with_activities' | 'without_activities' | 'verified'
      sort, // 'newest' | 'oldest' | 'highest_points' | 'lowest_points' | 'most_approved' | 'recent_activity'
      page = 1,
      limit = 20,
    } = req.query;

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10)));

    let baseQuery = `
      FROM users u
      LEFT JOIN (
        SELECT
          user_id,
          COUNT(*) as total_submissions,
          SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved_activities,
          MAX(created_at) as last_activity_date
        FROM activities
        GROUP BY user_id
      ) act ON u.user_id = act.user_id
      LEFT JOIN (
        SELECT
          user_id,
          COALESCE(SUM(points_delta), 0) as current_points
        FROM points_transactions
        GROUP BY user_id
      ) pt ON u.user_id = pt.user_id
      LEFT JOIN (
        SELECT user_id, COUNT(*) as campaign_count
        FROM campaign_participants
        GROUP BY user_id
      ) cp ON u.user_id = cp.user_id
      WHERE u.role = 'student'
    `;

    const params = [];

    // Search filter
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      baseQuery += ` AND (
        u.full_name LIKE ? OR
        u.email LIKE ? OR
        u.student_id LIKE ? OR
        u.department LIKE ?
      )`;
      params.push(q, q, q, q);
    }

    // Department filter
    if (department && department !== 'All' && department !== 'All Departments') {
      baseQuery += ` AND u.department = ?`;
      params.push(department);
    }

    // Status filter
    if (status && status !== 'All' && status !== 'All Status') {
      baseQuery += ` AND (u.account_status = ? OR (u.account_status IS NULL AND ? = 'Active'))`;
      params.push(status, status);
    }

    // Activity filter
    if (activityFilter === 'with_activities') {
      baseQuery += ` AND COALESCE(act.total_submissions, 0) > 0`;
    } else if (activityFilter === 'without_activities') {
      baseQuery += ` AND COALESCE(act.total_submissions, 0) = 0`;
    } else if (activityFilter === 'verified') {
      baseQuery += ` AND COALESCE(act.approved_activities, 0) > 0`;
    }

    // Count total matching
    const [countRows] = await pool.query(`SELECT COUNT(*) as total ${baseQuery}`, params);
    const totalUsers = countRows[0]?.total || 0;

    // Sorting
    let orderByClause = ' ORDER BY u.created_at DESC';
    if (sort === 'oldest') {
      orderByClause = ' ORDER BY u.created_at ASC';
    } else if (sort === 'highest_points') {
      orderByClause = ' ORDER BY current_points DESC, u.created_at DESC';
    } else if (sort === 'lowest_points') {
      orderByClause = ' ORDER BY current_points ASC, u.created_at DESC';
    } else if (sort === 'most_approved') {
      orderByClause = ' ORDER BY approved_activities DESC, u.created_at DESC';
    } else if (sort === 'recent_activity') {
      orderByClause = ' ORDER BY act.last_activity_date DESC, u.created_at DESC';
    }

    const selectQuery = `
      SELECT
        u.user_id,
        COALESCE(u.student_id, CONCAT('1BM23CS0', LPAD(u.user_id, 2, '0'))) as student_id,
        u.full_name,
        u.email,
        u.college,
        u.department,
        COALESCE(u.account_status, 'Active') as account_status,
        u.suspension_reason,
        u.admin_notes,
        u.created_at,
        COALESCE(act.total_submissions, 0) as total_submissions,
        COALESCE(act.approved_activities, 0) as approved_activities,
        act.last_activity_date,
        COALESCE(pt.current_points, 0) as eco_points,
        COALESCE(cp.campaign_count, 0) as campaign_count
      ${baseQuery}
      ${orderByClause}
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(selectQuery, [...params, pageLimit, offset]);

    return res.status(200).json({
      success: true,
      users: rows,
      pagination: {
        total: totalUsers,
        page: parseInt(page, 10),
        limit: pageLimit,
        pages: Math.ceil(totalUsers / pageLimit),
      },
    });
  } catch (err) {
    console.error('[Admin User Controller Error] getAdminUsers:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch student directory.' });
  }
}

/**
 * GET /api/admin/users/:id
 * Full detailed student profile
 */
export async function getUserProfile(req, res) {
  try {
    const userId = req.params.id;

    const [users] = await pool.query(`
      SELECT
        u.user_id,
        COALESCE(u.student_id, CONCAT('1BM23CS0', LPAD(u.user_id, 2, '0'))) as student_id,
        u.full_name,
        u.email,
        u.college,
        u.department,
        COALESCE(u.account_status, 'Active') as account_status,
        u.suspension_reason,
        u.suspended_at,
        u.admin_notes,
        u.created_at,
        u.updated_at
      FROM users u
      WHERE u.user_id = ?
    `, [userId]);

    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'Student record not found.' });
    }

    const user = users[0];

    // Activity counts
    const [actStats] = await pool.query(`
      SELECT
        COUNT(*) as total_activities,
        SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved_activities,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_activities,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected_activities,
        SUM(CASE WHEN status = 'Flagged' THEN 1 ELSE 0 END) as flagged_activities
      FROM activities
      WHERE user_id = ?
    `, [userId]);

    // Current Points from ledger
    const [pointsRow] = await pool.query(`
      SELECT COALESCE(SUM(points_delta), 0) as total_points
      FROM points_transactions
      WHERE user_id = ?
    `, [userId]);

    // Campaign participation count
    const [campStats] = await pool.query(`
      SELECT COUNT(*) as campaigns_count
      FROM campaign_participants
      WHERE user_id = ?
    `, [userId]);

    // Reports count
    const [reportStats] = await pool.query(`
      SELECT COUNT(*) as reports_count
      FROM reports
      WHERE user_id = ?
    `, [userId]);

    return res.status(200).json({
      success: true,
      profile: {
        ...user,
        stats: {
          total_points: Number(pointsRow[0]?.total_points) || 0,
          total_activities: Number(actStats[0]?.total_activities) || 0,
          approved_activities: Number(actStats[0]?.approved_activities) || 0,
          pending_activities: Number(actStats[0]?.pending_activities) || 0,
          rejected_activities: Number(actStats[0]?.rejected_activities) || 0,
          flagged_activities: Number(actStats[0]?.flagged_activities) || 0,
          campaigns_count: Number(campStats[0]?.campaigns_count) || 0,
          reports_count: Number(reportStats[0]?.reports_count) || 0,
        },
      },
    });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserProfile:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch student profile.' });
  }
}

/**
 * GET /api/admin/users/:id/activities
 * Activities submitted by student
 */
export async function getUserActivities(req, res) {
  try {
    const userId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        activity_id,
        category_id,
        category_name,
        activity_name,
        statement,
        quantity,
        unit,
        activity_date,
        location,
        status,
        points_awarded,
        admin_note,
        rejection_reason,
        photo_url,
        created_at
      FROM activities
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [userId]);

    return res.status(200).json({ success: true, activities: rows });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserActivities:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch student activities.' });
  }
}

/**
 * GET /api/admin/users/:id/campaigns
 * Campaigns registered by student
 */
export async function getUserCampaigns(req, res) {
  try {
    const userId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        cp.participant_id,
        cp.campaign_id,
        cp.status as participation_status,
        cp.joined_at as registered_at,
        c.title,
        c.category,
        c.status as campaign_status,
        c.start_date,
        c.end_date,
        c.location,
        COALESCE(act.approved_campaign_activities, 0) as approved_campaign_activities
      FROM campaign_participants cp
      JOIN campaigns c ON cp.campaign_id = c.campaign_id
      LEFT JOIN (
        SELECT campaign_id, user_id, COUNT(*) as approved_campaign_activities
        FROM activities
        WHERE status = 'Approved'
        GROUP BY campaign_id, user_id
      ) act ON cp.campaign_id = act.campaign_id AND cp.user_id = act.user_id
      WHERE cp.user_id = ?
      ORDER BY cp.joined_at DESC
    `, [userId]);

    return res.status(200).json({ success: true, campaigns: rows });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserCampaigns:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch student campaigns.' });
  }
}

/**
 * GET /api/admin/users/:id/points
 * Student's complete ledger transactions
 */
export async function getUserPointsLedger(req, res) {
  try {
    const userId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        transaction_id,
        transaction_type,
        points_delta,
        reference_type,
        reference_id,
        calculation_details,
        reason,
        created_at
      FROM points_transactions
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [userId]);

    const [totalRow] = await pool.query(`
      SELECT COALESCE(SUM(points_delta), 0) as current_balance
      FROM points_transactions
      WHERE user_id = ?
    `, [userId]);

    return res.status(200).json({
      success: true,
      currentBalance: Number(totalRow[0]?.current_balance) || 0,
      current_balance: Number(totalRow[0]?.current_balance) || 0,
      transactions: rows,
    });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserPointsLedger:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch student points transactions.' });
  }
}

/**
 * GET /api/admin/users/:id/reports
 * Student's environmental reports
 */
export async function getUserReports(req, res) {
  try {
    const userId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        report_id,
        title,
        category,
        description,
        location,
        status,
        created_at
      FROM reports
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [userId]);

    return res.status(200).json({ success: true, reports: rows });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserReports:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch student reports.' });
  }
}

/**
 * GET /api/admin/users/:id/history
 * Account history and administrative events
 */
export async function getUserAccountHistory(req, res) {
  try {
    const userId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        h.history_id,
        h.action_type,
        h.previous_value,
        h.new_value,
        h.note,
        h.created_at,
        u.full_name as admin_name
      FROM user_account_history h
      LEFT JOIN users u ON h.performed_by = u.user_id
      WHERE h.user_id = ?
      ORDER BY h.created_at DESC
    `, [userId]);

    return res.status(200).json({ success: true, history: rows });
  } catch (err) {
    console.error('[Admin User Controller Error] getUserAccountHistory:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch account history.' });
  }
}

/**
 * PATCH /api/admin/users/:id/status
 * Suspend or reactivate student account
 */
export async function updateUserStatus(req, res) {
  const connection = await pool.getConnection();
  try {
    const userId = req.params.id;
    const adminId = req.session.user.userId;
    const { status, reason } = req.body;

    const validStatuses = ['Active', 'Suspended', 'Deactivated'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}.`,
      });
    }

    if (status === 'Suspended' && (!reason || !reason.trim())) {
      return res.status(400).json({
        success: false,
        error: 'A mandatory reason is required to suspend a student account.',
      });
    }

    const [userRows] = await connection.query(`SELECT user_id, full_name, account_status FROM users WHERE user_id = ?`, [userId]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Student not found.' });
    }

    const currentStatus = userRows[0].account_status || 'Active';

    await connection.beginTransaction();

    if (status === 'Suspended') {
      await connection.query(`
        UPDATE users SET
          account_status = 'Suspended',
          suspension_reason = ?,
          suspended_at = CURRENT_TIMESTAMP,
          suspended_by = ?
        WHERE user_id = ?
      `, [reason.trim(), adminId, userId]);
    } else {
      await connection.query(`
        UPDATE users SET
          account_status = ?,
          suspension_reason = NULL,
          suspended_at = NULL,
          suspended_by = NULL
        WHERE user_id = ?
      `, [status, userId]);
    }

    // Record in user_account_history
    await connection.query(`
      INSERT INTO user_account_history
      (user_id, action_type, previous_value, new_value, note, performed_by)
      VALUES (?, 'STATUS_CHANGE', ?, ?, ?, ?)
    `, [userId, currentStatus, status, reason || `Status updated to ${status}`, adminId]);

    // Record in admin_audit_logs
    await connection.query(`
      INSERT INTO admin_audit_logs
      (admin_id, action_type, target_type, target_id, description)
      VALUES (?, 'USER_STATUS_CHANGE', 'user', ?, ?)
    `, [adminId, `U#${userId}`, `${status === 'Suspended' ? 'Suspended' : 'Reactivated'} student ${userRows[0].full_name} (#${userId}). Reason: ${reason || 'N/A'}`]);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `Student account successfully ${status === 'Suspended' ? 'suspended' : 'reactivated'}.`,
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin User Controller Error] updateUserStatus:', err);
    return res.status(500).json({ success: false, error: 'Could not update student account status.' });
  } finally {
    connection.release();
  }
}

/**
 * PATCH /api/admin/users/:id
 * Update department or administrative notes
 */
export async function updateUserDetails(req, res) {
  const connection = await pool.getConnection();
  try {
    const userId = req.params.id;
    const adminId = req.session.user.userId;
    const { department, adminNotes } = req.body;

    const [userRows] = await connection.query(`SELECT user_id, full_name, department, admin_notes FROM users WHERE user_id = ?`, [userId]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Student not found.' });
    }

    const prevDept = userRows[0].department;

    await connection.beginTransaction();

    await connection.query(`
      UPDATE users SET
        department = COALESCE(?, department),
        admin_notes = COALESCE(?, admin_notes)
      WHERE user_id = ?
    `, [department || null, adminNotes !== undefined ? adminNotes : null, userId]);

    if (department && department !== prevDept) {
      await connection.query(`
        INSERT INTO user_account_history
        (user_id, action_type, previous_value, new_value, note, performed_by)
        VALUES (?, 'DEPARTMENT_CHANGE', ?, ?, 'Department updated by administrator', ?)
      `, [userId, prevDept, department, adminId]);
    }

    if (adminNotes !== undefined) {
      await connection.query(`
        INSERT INTO user_account_history
        (user_id, action_type, previous_value, new_value, note, performed_by)
        VALUES (?, 'NOTE_ADDED', 'Note updated', 'Note updated', ?, ?)
      `, [userId, adminNotes, adminId]);
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Student record updated successfully.',
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin User Controller Error] updateUserDetails:', err);
    return res.status(500).json({ success: false, error: 'Could not update student record.' });
  } finally {
    connection.release();
  }
}
