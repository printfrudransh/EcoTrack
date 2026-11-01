import { pool } from '../config/db.js';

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

    // 5. Process Optional Photo Evidence
    let photoUrl = null;
    if (req.file) {
      photoUrl = `/uploads/reports/${req.file.filename}`;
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
 * GET /api/reports/admin/all
 * View all campus reports (Administrator only)
 */
export async function getAdminReports(req, res) {
  try {
    const { status } = req.query;
    let query = `
      SELECT r.*, u.full_name as student_name, u.email as student_email, u.college, u.department
      FROM reports r
      JOIN users u ON r.user_id = u.user_id
    `;
    const params = [];

    if (status && status !== 'All') {
      query += ` WHERE r.status = ?`;
      params.push(status);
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
 * PATCH /api/reports/:id/status
 * Update report status (Administrator only)
 */
export async function updateReportStatus(req, res) {
  const connection = await pool.getConnection();
  try {
    const identifier = req.params.id;
    const adminId = req.session.user.userId;
    const { status, adminNote, resolutionNote, rejectionReason } = req.body;

    const validStatuses = ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status '${status}'. Must be one of: ${validStatuses.join(', ')}.`,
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
        admin_note = ?,
        resolution_note = ?,
        rejection_reason = ?,
        reviewed_by = ?,
        resolved_at = ${isResolved ? 'CURRENT_TIMESTAMP' : 'NULL'}
       WHERE report_id = ?`,
      [
        status,
        adminNote || null,
        resolutionNote || null,
        rejectionReason || null,
        adminId,
        report.report_id,
      ]
    );

    // Record in history
    const historyNote = resolutionNote || adminNote || rejectionReason || `Status changed to ${status}.`;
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
    const actionType = status === 'Resolved' ? 'RESOLVE_REPORT' : (status === 'Rejected' ? 'REJECT_REPORT' : 'UPDATE_REPORT_STATUS');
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
