import { pool } from '../config/db.js';
import { persistUploadedFile } from '../middleware/uploadMiddleware.js';

const VALID_REPORT_CATEGORIES = [
  'Garbage dumping or overflowing bins',
  'Waste mismanagement',
  'Water pollution',
  'Open waste burning',
  'Damaged trees or green spaces',
  'Water leakage',
  'Other',
];

/**
 * POST /api/reports
 * Submit a new environmental issue report
 */
export async function submitReport(req, res) {
  const connection = await pool.getConnection();
  try {
    const userId = req.session.user.userId;
    const { title, category, description, location, dateObserved } = req.body;

    // 1. Validate Title
    if (!title || typeof title !== 'string' || title.trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a descriptive report title of at least 5 characters.',
      });
    }

    // 2. Validate Category
    if (!category || !VALID_REPORT_CATEGORIES.includes(category.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Please select a valid environmental issue category.',
      });
    }

    // 3. Validate Description
    if (!description || typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please describe the observed environmental issue.',
      });
    }

    // 4. Validate Location
    if (!location || typeof location !== 'string' || !location.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please specify the location or campus landmark.',
      });
    }

    const obsDate = (dateObserved || '').trim() || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    // 5. Process Optional Photo Evidence (Vercel Blob or local disk)
    let photoUrl = null;
    if (req.file) {
      try {
        photoUrl = await persistUploadedFile(req.file, 'reports');
      } catch (uploadErr) {
        return res.status(uploadErr.statusCode || 500).json({
          success: false,
          error: uploadErr.message || 'Failed to store uploaded report image.',
        });
      }
    }

    // Generate safe unique Reference ID
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const refId = `ECO-REP-2026-${Date.now().toString().slice(-4)}${randomSuffix}`;

    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO reports (
        reference_id, user_id, title, category, description,
        location, date_observed, photo_url, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [
        refId,
        userId,
        title.trim(),
        category.trim(),
        description.trim(),
        location.trim(),
        obsDate,
        photoUrl,
      ]
    );

    const reportId = result.insertId;

    // Record initial status history
    await connection.query(
      `INSERT INTO report_status_history (report_id, status, note, changed_by)
       VALUES (?, 'Pending', 'Report submitted by campus member. Awaiting review.', ?)`,
      [reportId, userId]
    );

    await connection.commit();

    const [rows] = await connection.query(
      `SELECT * FROM reports WHERE report_id = ?`,
      [reportId]
    );

    return res.status(201).json({
      success: true,
      message: `Report submitted successfully. Reference ID: ${refId}`,
      report: rows[0],
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Report Controller Error] submitReport:', err);
    return res.status(500).json({
      success: false,
      error: 'An internal error occurred while saving your report. Please try again.',
    });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/reports/my
 * Get authenticated student's issue reports with status history
 */
export async function getMyReports(req, res) {
  try {
    const userId = req.session.user.userId;
    const { status } = req.query;

    let query = `SELECT * FROM reports WHERE user_id = ?`;
    const params = [userId];

    if (status && status !== 'All') {
      query += ` AND status = ?`;
      params.push(status);
    }

    query += ` ORDER BY created_at DESC`;

    const [reports] = await pool.query(query, params);

    // Fetch history for these reports
    if (reports.length > 0) {
      const reportIds = reports.map((r) => r.report_id);
      const [histories] = await pool.query(
        `SELECT * FROM report_status_history WHERE report_id IN (?) ORDER BY created_at ASC`,
        [reportIds]
      );

      const historyMap = {};
      histories.forEach((h) => {
        if (!historyMap[h.report_id]) historyMap[h.report_id] = [];
        historyMap[h.report_id].push({
          status: h.status,
          note: h.note,
          timestamp: h.created_at,
        });
      });

      reports.forEach((r) => {
        r.history = historyMap[r.report_id] || [
          {
            status: r.status,
            note: 'Report submitted. Awaiting review.',
            timestamp: r.created_at,
          },
        ];
      });
    }

    return res.status(200).json({
      success: true,
      reports,
    });
  } catch (err) {
    console.error('[Report Controller Error] getMyReports:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch your environmental reports.',
    });
  }
}

/**
 * GET /api/reports/:id
 * Get single report by report_id or reference_id
 */
export async function getReportById(req, res) {
  try {
    const identifier = req.params.id;
    const userId = req.session.user.userId;
    const isAdmin = req.session.user.role === 'admin';

    const [rows] = await pool.query(
      `SELECT * FROM reports WHERE report_id = ? OR reference_id = ?`,
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Report not found.',
      });
    }

    const report = rows[0];
    if (!isAdmin && report.user_id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: You do not have permission to view this report.',
      });
    }

    const [history] = await pool.query(
      `SELECT * FROM report_status_history WHERE report_id = ? ORDER BY created_at ASC`,
      [report.report_id]
    );

    return res.status(200).json({
      success: true,
      report: {
        ...report,
        history,
      },
    });
  } catch (err) {
    console.error('[Report Controller Error] getReportById:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not retrieve report details.',
    });
  }
}

/**
 * Standard 7 Environmental Report Categories
 */
export const REPORT_CATEGORIES = [
  'Garbage dumping / overflowing bins',
  'Waste mismanagement',
  'Water leakage',
  'Water pollution',
  'Open waste burning',
  'Damaged trees / green spaces',
  'Other',
];

/**
 * GET /api/reports/admin/all
 * View all campus reports with search, category, status, and date filtering
 */
export async function getAdminReports(req, res) {
  try {
    const { status, category, search, dateRange } = req.query;
    let query = `
      SELECT
        r.*,
        u.full_name as student_name,
        u.email as student_email,
        u.college,
        u.department
      FROM reports r
      JOIN users u ON r.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'All' && status !== 'All Status') {
      query += ` AND r.status = ?`;
      params.push(status);
    }

    if (category && category !== 'All' && category !== 'All Categories') {
      query += ` AND r.category = ?`;
      params.push(category);
    }

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      query += ` AND (
        r.reference_id LIKE ? OR
        r.title LIKE ? OR
        r.location LIKE ? OR
        r.description LIKE ? OR
        u.full_name LIKE ? OR
        u.email LIKE ?
      )`;
      params.push(q, q, q, q, q, q);
    }

    if (dateRange === 'Today') {
      query += ` AND DATE(r.created_at) = CURDATE()`;
    } else if (dateRange === 'Last 7 days' || dateRange === '7days') {
      query += ` AND r.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`;
    } else if (dateRange === 'Last 30 days' || dateRange === '30days') {
      query += ` AND r.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`;
    }

    query += ` ORDER BY r.created_at DESC`;

    const [reports] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      reports,
    });
  } catch (err) {
    console.error('[Report Controller Error] getAdminReports:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not retrieve campus reports.',
    });
  }
}

/**
 * GET /api/reports/admin/stats
 * Real-time statistics, category distribution, and campus location hotspots
 */
export async function getReportStats(req, res) {
  try {
    const [counts] = await pool.query(`
      SELECT
        COUNT(*) as totalReports,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as underReview,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as inProgress,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
      FROM reports
    `);

    const total = Number(counts[0]?.totalReports) || 0;

    // Category breakdown across all 7 standard categories
    const [catRows] = await pool.query(`
      SELECT category, COUNT(*) as count
      FROM reports
      GROUP BY category
    `);

    const catMap = {};
    catRows.forEach((r) => {
      catMap[r.category] = Number(r.count);
    });

    const categoryBreakdown = REPORT_CATEGORIES.map((catName) => {
      const c = catMap[catName] || 0;
      const pct = total > 0 ? Math.round((c / total) * 100) : 0;
      return {
        category: catName,
        count: c,
        percentage: pct,
      };
    });

    // Campus location hotspots
    const [locRows] = await pool.query(`
      SELECT
        location,
        COUNT(*) as count,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as inProgress,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as underReview,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
      FROM reports
      GROUP BY location
      ORDER BY count DESC
    `);

    // Resolution time calculation
    const [resTime] = await pool.query(`
      SELECT AVG(TIMESTAMPDIFF(HOUR, created_at, resolved_at)) as avgHours
      FROM reports
      WHERE resolved_at IS NOT NULL AND status = 'Resolved'
    `);

    let avgResolutionTime = '—';
    if (resTime[0]?.avgHours && resTime[0].avgHours > 0) {
      const hrs = Math.round(resTime[0].avgHours);
      if (hrs < 24) {
        avgResolutionTime = `${hrs} hrs`;
      } else {
        avgResolutionTime = `${(hrs / 24).toFixed(1)} days`;
      }
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalReports: total,
        pending: Number(counts[0]?.pending) || 0,
        underReview: Number(counts[0]?.underReview) || 0,
        inProgress: Number(counts[0]?.inProgress) || 0,
        resolved: Number(counts[0]?.resolved) || 0,
        rejected: Number(counts[0]?.rejected) || 0,
        avgResolutionTime,
        categoryBreakdown,
        locations: locRows,
      },
    });
  } catch (err) {
    console.error('[Report Controller Error] getReportStats:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not calculate report statistics.',
    });
  }
}

/**
 * PATCH /api/reports/:id/status
 * Update report status, priority, resolution note, and admin note
 */
export async function updateReportStatus(req, res) {
  const connection = await pool.getConnection();
  try {
    const identifier = req.params.id;
    const adminId = req.session.user.userId;
    const {
      status,
      adminNote,
      resolutionNote,
      rejectionReason,
      priority,
      assignedTo,
    } = req.body;

    const validStatuses = ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status '${status}'. Must be one of: ${validStatuses.join(', ')}.`,
      });
    }

    if (status === 'Resolved' && !resolutionNote?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'A resolution note is required when resolving a report.',
      });
    }

    if (status === 'Rejected' && !rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'A rejection reason is required when rejecting a report.',
      });
    }

    const [rows] = await connection.query(
      `SELECT * FROM reports WHERE report_id = ? OR reference_id = ?`,
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Report not found.',
      });
    }

    const report = rows[0];
    const isResolved = status === 'Resolved';

    await connection.beginTransaction();

    await connection.query(
      `UPDATE reports SET
        status = ?,
        priority = COALESCE(?, priority),
        assigned_to = COALESCE(?, assigned_to),
        admin_note = ?,
        resolution_note = ?,
        rejection_reason = ?,
        reviewed_by = ?,
        resolved_at = ${isResolved ? 'CURRENT_TIMESTAMP' : 'NULL'}
       WHERE report_id = ?`,
      [
        status,
        priority || null,
        assignedTo || null,
        adminNote || null,
        resolutionNote || null,
        rejectionReason || null,
        adminId,
        report.report_id,
      ]
    );

    // Record in history
    const historyNote =
      resolutionNote ||
      rejectionReason ||
      adminNote ||
      `Status changed to ${status}.`;

    await connection.query(
      `INSERT INTO report_status_history (report_id, status, note, changed_by)
       VALUES (?, ?, ?, ?)`,
      [
        report.report_id,
        status,
        historyNote,
        adminId,
      ]
    );

    // Record in admin audit logs
    const actionType =
      status === 'Resolved'
        ? 'RESOLVE_REPORT'
        : status === 'Rejected'
        ? 'REJECT_REPORT'
        : 'UPDATE_REPORT_STATUS';

    await connection.query(
      `INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
       VALUES (?, ?, 'report', ?, ?)`,
      [
        adminId,
        actionType,
        `R#${report.report_id}`,
        `${status === 'Resolved' ? 'Resolved' : 'Updated'} report – "${report.title}" (${report.reference_id})`,
      ]
    );

    await connection.commit();

    const [updatedRows] = await connection.query(
      `SELECT * FROM reports WHERE report_id = ?`,
      [report.report_id]
    );

    return res.status(200).json({
      success: true,
      message: `Report status updated to ${status}.`,
      report: updatedRows[0],
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Report Controller Error] updateReportStatus:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not update report status.',
    });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/reports/:id/history
 * Status history audit trail for a report
 */
export async function getReportHistory(req, res) {
  try {
    const identifier = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        h.*,
        u.full_name as reviewer_name,
        u.email as reviewer_email
      FROM report_status_history h
      JOIN reports r ON h.report_id = r.report_id
      LEFT JOIN users u ON h.changed_by = u.user_id
      WHERE r.report_id = ? OR r.reference_id = ?
      ORDER BY h.created_at DESC
    `, [identifier, identifier]);

    return res.status(200).json({
      success: true,
      history: rows,
    });
  } catch (err) {
    console.error('[Report Controller Error] getReportHistory:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not retrieve report status history.',
    });
  }
}

/**
 * GET /api/admin/reports/location-summary
 * Groups campus reports by actual reported location text from MySQL
 */
export async function getReportLocationSummary(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        COALESCE(NULLIF(TRIM(location), ''), 'Location Not Specified') as location,
        COUNT(*) as totalReports,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as inProgress,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as underReview,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
      FROM reports
      GROUP BY location
      ORDER BY totalReports DESC, pending DESC
    `);

    return res.status(200).json({
      success: true,
      locations: rows.map(r => ({
        location: r.location,
        totalReports: Number(r.totalReports) || 0,
        pending: Number(r.pending) || 0,
        inProgress: Number(r.inProgress) || 0,
        resolved: Number(r.resolved) || 0,
        underReview: Number(r.underReview) || 0,
        rejected: Number(r.rejected) || 0,
      })),
    });
  } catch (err) {
    console.error('[Report Controller Error] getReportLocationSummary:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch location report summary.' });
  }
}

/**
 * GET /api/admin/reports/category-summary
 * Doughnut breakdown of reports by 7 environmental issue categories
 */
export async function getReportCategorySummary(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT category, COUNT(*) as count
      FROM reports
      GROUP BY category
    `);

    const [totalRow] = await pool.query(`SELECT COUNT(*) as total FROM reports`);
    const total = Number(totalRow[0]?.total) || 0;

    const countMap = {};
    rows.forEach(r => { countMap[r.category] = Number(r.count); });

    const breakdown = REPORT_CATEGORIES.map(cat => {
      const c = countMap[cat] || 0;
      const pct = total > 0 ? Math.round((c / total) * 100) : 0;
      return {
        category: cat,
        count: c,
        percentage: pct,
      };
    });

    return res.status(200).json({
      success: true,
      total,
      breakdown,
    });
  } catch (err) {
    console.error('[Report Controller Error] getReportCategorySummary:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch category summary.' });
  }
}
