import { pool } from '../config/db.js';

// Valid Activity Categories
const VALID_CATEGORIES = {
  'waste-recycling': {
    title: 'Waste & Recycling',
    photoRequired: true,
    activities: {
      'Recycled plastic, paper, glass, or metal': 40,
      'Segregated wet and dry waste': 30,
      'Composted food or garden waste': 50,
      'Participated in a litter cleanup': 60,
      'Disposed of e-waste through an authorized collection point': 70,
    },
  },
  'tree-planting': {
    title: 'Tree Planting & Biodiversity',
    photoRequired: true,
    activities: {
      'Planted a sapling': 100,
      'Maintained or watered an existing sapling': 25,
      'Participated in a native-planting drive': 80,
      'Helped maintain a community garden': 45,
      'Participated in a habitat or biodiversity cleanup': 60,
    },
  },
  'sustainable-transport': {
    title: 'Sustainable Transport',
    photoRequired: false,
    activities: {
      'Cycled instead of using a motor vehicle': 50,
      'Walked instead of taking a motor vehicle': 30,
      'Used public transport': 40,
      'Carpooled with others': 35,
      'Participated in a cycle-to-campus campaign': 60,
    },
  },
  'energy-water': {
    title: 'Energy & Water Conservation',
    photoRequired: false,
    activities: {
      'Switched off unused lights or equipment': 25,
      'Reported unnecessary lighting': 20,
      'Identified and reported a water leak': 50,
      'Participated in a water-saving initiative': 40,
      'Helped monitor an approved conservation project': 65,
    },
  },
  'community-awareness': {
    title: 'Community & Awareness',
    photoRequired: false,
    activities: {
      'Joined an approved campus cleanup': 75,
      'Participated in an environmental workshop': 40,
      'Volunteered for a sustainability campaign': 60,
      'Helped organize an environmental event': 90,
      'Conducted an environmental awareness session': 80,
    },
  },
};

/**
 * POST /api/activities
 * Submit a new environmental activity
 */
export async function submitActivity(req, res) {
  const connection = await pool.getConnection();
  try {
    const userId = req.session.user.userId;
    const {
      categoryId,
      activityName,
      statement,
      quantity,
      unit,
      date,
      location,
      campaignId,
    } = req.body;

    // 1. Validate Category
    const categoryConfig = VALID_CATEGORIES[categoryId];
    if (!categoryConfig) {
      return res.status(400).json({
        success: false,
        error: `Invalid activity category '${categoryId}'. Must be one of the five approved categories.`,
      });
    }

    // 2. Validate Activity Name
    if (!activityName || typeof activityName !== 'string' || !activityName.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Activity name or type is required.',
      });
    }

    // 3. Validate Statement / Description
    if (!statement || typeof statement !== 'string' || !statement.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a brief statement or description of your activity.',
      });
    }

    // 4. Validate Quantity where provided
    if (quantity !== undefined && quantity !== null && quantity !== '') {
      const numQty = parseFloat(quantity);
      if (isNaN(numQty) || numQty <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid positive quantity.',
        });
      }
    }

    // 5. Validate Date
    const activityDate = (date || '').trim() || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    // 6. Photo Evidence Validation
    // Sustainable Transport and Energy & Water do NOT require photo upload!
    let photoUrl = null;
    if (req.file) {
      photoUrl = `/uploads/activities/${req.file.filename}`;
    }

    if (categoryConfig.photoRequired && !photoUrl) {
      return res.status(400).json({
        success: false,
        error: `Photo evidence is required for submissions in "${categoryConfig.title}".`,
      });
    }

    // Begin Database Transaction
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO activities (
        user_id, category_id, category_name, activity_name, statement,
        quantity, unit, activity_date, location, campaign_id,
        photo_url, status, points_awarded
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 0)`,
      [
        userId,
        categoryId,
        categoryConfig.title,
        activityName.trim(),
        statement.trim(),
        quantity ? String(quantity).trim() : null,
        unit ? String(unit).trim() : null,
        activityDate,
        location ? location.trim() : 'College Campus',
        campaignId || null,
        photoUrl,
      ]
    );

    const activityId = result.insertId;

    // Record initial status history
    await connection.query(
      `INSERT INTO activity_status_history (activity_id, status, note, changed_by)
       VALUES (?, 'Pending', 'Activity submitted by student. Awaiting institutional review.', ?)`,
      [activityId, userId]
    );

    await connection.commit();

    const [rows] = await connection.query(
      `SELECT * FROM activities WHERE activity_id = ?`,
      [activityId]
    );

    return res.status(201).json({
      success: true,
      message: 'Activity recorded successfully and queued for review.',
      activity: rows[0],
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Activity Controller Error] submitActivity:', err);
    return res.status(500).json({
      success: false,
      error: 'An internal server error occurred while saving the activity. Please try again.',
    });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/activities/my
 * Get the authenticated student's activities
 */
export async function getMyActivities(req, res) {
  try {
    const userId = req.session.user.userId;
    const { status, sort } = req.query;

    let query = `SELECT * FROM activities WHERE user_id = ?`;
    const params = [userId];

    if (status && status !== 'All') {
      query += ` AND status = ?`;
      params.push(status);
    }

    if (sort === 'oldest') {
      query += ` ORDER BY created_at ASC`;
    } else {
      query += ` ORDER BY created_at DESC`;
    }

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      activities: rows,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getMyActivities:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch your activity history.',
    });
  }
}

/**
 * GET /api/activities/:id
 * Get single activity by ID (authorized student or admin)
 */
export async function getActivityById(req, res) {
  try {
    const activityId = req.params.id;
    const userId = req.session.user.userId;
    const isAdmin = req.session.user.role === 'admin';

    const [rows] = await pool.query(
      `SELECT * FROM activities WHERE activity_id = ?`,
      [activityId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Activity not found.',
      });
    }

    const activity = rows[0];
    if (!isAdmin && activity.user_id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: You do not have permission to view this activity.',
      });
    }

    // Fetch history
    const [history] = await pool.query(
      `SELECT * FROM activity_status_history WHERE activity_id = ? ORDER BY created_at ASC`,
      [activityId]
    );

    return res.status(200).json({
      success: true,
      activity: {
        ...activity,
        history,
      },
    });
  } catch (err) {
    console.error('[Activity Controller Error] getActivityById:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch activity details.',
    });
  }
}

/**
 * GET /api/activities/admin/all
 * View all activities across campus (Institutional Admin only)
 */
export async function getAdminActivities(req, res) {
  try {
    const { status } = req.query;
    let query = `
      SELECT a.*, u.full_name as student_name, u.email as student_email, u.college, u.department
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
    `;
    const params = [];

    if (status && status !== 'All') {
      query += ` WHERE a.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY a.created_at DESC`;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      activities: rows,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getAdminActivities:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not retrieve campus activities.',
    });
  }
}

/**
 * PATCH /api/activities/:id/status
 * Update activity status (Approve / Reject / Under Review)
 */
export async function updateActivityStatus(req, res) {
  const connection = await pool.getConnection();
  try {
    const activityId = req.params.id;
    const adminId = req.session.user.userId;
    const { status, adminNote, rejectionReason } = req.body;

    const validStatuses = ['Pending', 'Under Review', 'Approved', 'Rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status '${status}'. Must be one of: ${validStatuses.join(', ')}.`,
      });
    }

    const [rows] = await connection.query(
      `SELECT * FROM activities WHERE activity_id = ?`,
      [activityId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Activity record not found.',
      });
    }

    const currentActivity = rows[0];

    // Determine points to award if Approved
    let pointsToAward = 0;
    if (status === 'Approved') {
      const catConfig = VALID_CATEGORIES[currentActivity.category_id];
      const basePoints = catConfig?.activities?.[currentActivity.activity_name] || 40;
      pointsToAward = basePoints;
    }

    await connection.beginTransaction();

    await connection.query(
      `UPDATE activities SET
        status = ?,
        points_awarded = ?,
        admin_note = ?,
        rejection_reason = ?,
        reviewed_by = ?,
        reviewed_at = CURRENT_TIMESTAMP
       WHERE activity_id = ?`,
      [
        status,
        pointsToAward,
        adminNote || null,
        rejectionReason || null,
        adminId,
        activityId,
      ]
    );

    // Record in history
    await connection.query(
      `INSERT INTO activity_status_history (activity_id, status, note, changed_by)
       VALUES (?, ?, ?, ?)`,
      [
        activityId,
        status,
        adminNote || rejectionReason || `Status updated to ${status} by administrator.`,
        adminId,
      ]
    );

    // Record in admin audit logs
    const actionType = status === 'Approved' ? 'APPROVE_ACTIVITY' : (status === 'Rejected' ? 'REJECT_ACTIVITY' : 'UPDATE_ACTIVITY_STATUS');
    await connection.query(
      `INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
       VALUES (?, ?, 'activity', ?, ?)`,
      [
        adminId,
        actionType,
        `A#${activityId}`,
        `${status === 'Approved' ? 'Approved' : (status === 'Rejected' ? 'Rejected' : 'Reviewed')} activity – ${currentActivity.activity_name} (A#${activityId})`,
      ]
    );

    await connection.commit();

    const [updatedRows] = await connection.query(
      `SELECT * FROM activities WHERE activity_id = ?`,
      [activityId]
    );

    return res.status(200).json({
      success: true,
      message: `Activity status updated to ${status}.`,
      activity: updatedRows[0],
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Activity Controller Error] updateActivityStatus:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not update activity status.',
    });
  } finally {
    connection.release();
  }
}
