import { pool } from '../config/db.js';
import { persistUploadedFile } from '../middleware/uploadMiddleware.js';
import { calculateActivityReward } from '../utils/pointsFormulaEvaluator.js';
import {
  recordActivityEnvironmentalImpacts,
  removeActivityEnvironmentalImpacts,
  getStudentImpactSummary,
  getStudentImpactHistory,
} from '../services/environmentalImpactService.js';

// Valid Activity Categories
const VALID_CATEGORIES = {
  'waste-recycling': {
    title: 'Waste & Recycling',
    photoRequired: false,
    activities: {
      'Recycled plastic, paper, glass, or metal': 40,
      'Segregated wet and dry waste': 30,
      'Composted food or garden waste': 50,
      'Participated in a litter cleanup': 60,
      'Disposed of e-waste through an authorized collection point': 70,
      'Plastic': 40,
      'Glass': 40,
      'Paper': 30,
      'Metal': 45,
      'E-waste': 60,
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
      baselineTransportMode,
    } = req.body;

    const baselineMode = (baselineTransportMode || req.body.baseline_transport_mode || '').trim() || null;
    const rawWasteCategory = (req.body.wasteCategory || req.body.waste_category || '').trim();
    const rawWasteActivityType = (req.body.wasteActivityType || req.body.waste_activity_type || req.body.activityType || '').trim();

    let wasteCategory = null;
    let wasteActivityType = null;

    if (categoryId === 'waste-recycling') {
      const validWasteCats = ['Plastic', 'Glass', 'Paper', 'Metal', 'E-waste'];
      const matchedCat = validWasteCats.find(c => c.toLowerCase() === rawWasteCategory.toLowerCase()) ||
                         validWasteCats.find(c => (activityName || '').toLowerCase().includes(c.toLowerCase()));
      wasteCategory = matchedCat || (rawWasteCategory || 'Plastic');

      const validTypes = ['Waste collected', 'Waste segregated', 'Waste sent for recycling'];
      const matchedType = validTypes.find(t => t.toLowerCase() === rawWasteActivityType.toLowerCase()) ||
                          (rawWasteActivityType.toLowerCase().includes('recycl') ? 'Waste sent for recycling' :
                           rawWasteActivityType.toLowerCase().includes('segregat') ? 'Waste segregated' :
                           rawWasteActivityType.toLowerCase().includes('collect') ? 'Waste collected' :
                           ((activityName || '').toLowerCase().includes('recycl') ? 'Waste sent for recycling' :
                            ((activityName || '').toLowerCase().includes('segregat') ? 'Waste segregated' :
                             ((activityName || '').toLowerCase().includes('collect') ? 'Waste collected' : 'Waste sent for recycling'))));
      wasteActivityType = matchedType;
    }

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

    // 6. Photo Evidence Validation & Persistent Upload
    if (categoryConfig.photoRequired && !req.file) {
      return res.status(400).json({
        success: false,
        error: `Photo evidence is required for submissions in "${categoryConfig.title}".`,
      });
    }

    let photoUrl = null;
    if (req.file) {
      try {
        photoUrl = await persistUploadedFile(req.file, 'activities');
      } catch (uploadErr) {
        return res.status(uploadErr.statusCode || 500).json({
          success: false,
          error: uploadErr.message || 'Failed to store uploaded evidence image.',
        });
      }
    }

    // Rapid duplicate submission protection (double-clicks / repeat network requests within 15s)
    const [recentDup] = await pool.query(`
      SELECT activity_id, status FROM activities
      WHERE user_id = ?
        AND category_id = ?
        AND (activity_name = ? OR (waste_category = ? AND waste_activity_type = ?))
        AND COALESCE(quantity, '') = COALESCE(?, '')
        AND activity_date = ?
        AND created_at >= DATE_SUB(NOW(), INTERVAL 15 SECOND)
      ORDER BY created_at DESC
      LIMIT 1
    `, [userId, categoryId, activityName.trim(), wasteCategory, wasteActivityType, quantity ? String(quantity).trim() : null, activityDate]);

    if (recentDup.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Duplicate submission detected. An identical activity was just submitted. Please wait a moment.',
        activityId: recentDup[0].activity_id,
      });
    }

    // Begin Database Transaction
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO activities (
        user_id, category_id, category_name, activity_name, statement,
        quantity, unit, activity_date, location, campaign_id,
        photo_url, status, points_awarded, baseline_transport_mode,
        waste_category, waste_activity_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 0, ?, ?, ?)`,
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
        baselineMode,
        wasteCategory,
        wasteActivityType,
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
      activityId: rows[0]?.activity_id,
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
 * GET /api/activities/summary or GET /api/dashboard/summary
 * Direct MySQL aggregation for Student Dashboard summary cards
 */
export async function getStudentDashboardSummary(req, res) {
  try {
    const userId = req.session.user.userId;

    // 1. Activities Breakdown
    const [actCounts] = await pool.query(`
      SELECT
        COUNT(*) as totalActivities,
        COALESCE(SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END), 0) as approvedActivities,
        COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) as pendingActivities,
        COALESCE(SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END), 0) as rejectedActivities
      FROM activities
      WHERE user_id = ?
    `, [userId]);

    // 2. Total Eco Points from immutable ledger
    const [pointsRow] = await pool.query(`
      SELECT COALESCE(SUM(points_delta), 0) as totalEcoPoints
      FROM points_transactions
      WHERE user_id = ?
    `, [userId]);

    // 3. Campaigns Joined count
    const [campaignsRow] = await pool.query(`
      SELECT COUNT(*) as campaignsJoined
      FROM campaign_participants
      WHERE user_id = ? AND status = 'Active'
    `, [userId]);

    // 4. Reports count
    const [reportsRow] = await pool.query(`
      SELECT
        COUNT(*) as issuesReported,
        COALESCE(SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END), 0) as resolvedReports
      FROM reports
      WHERE user_id = ?
    `, [userId]);

    // 5. Campus Rank from leaderboard
    const [rankRows] = await pool.query(`
      SELECT rank_num FROM (
        SELECT
          u.user_id,
          DENSE_RANK() OVER (ORDER BY COALESCE(SUM(pt.points_delta), 0) DESC, u.user_id ASC) as rank_num
        FROM users u
        LEFT JOIN points_transactions pt ON u.user_id = pt.user_id
        WHERE u.role = 'student'
        GROUP BY u.user_id
      ) ranked
      WHERE user_id = ?
    `, [userId]);

    // 6. Verified Environmental Impacts from environmental_impacts
    const [impactRows] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN impact_type = 'waste_recycled' THEN impact_quantity ELSE 0 END), 0) AS verifiedWasteRecycledKg,
        COALESCE(SUM(CASE WHEN impact_type = 'trees_planted' THEN impact_quantity ELSE 0 END), 0) AS verifiedTreesPlanted,
        COALESCE(SUM(CASE WHEN impact_type = 'water_conserved' THEN impact_quantity ELSE 0 END), 0) AS verifiedWaterConservedL,
        COALESCE(SUM(CASE WHEN impact_type = 'electricity_saved' THEN impact_quantity ELSE 0 END), 0) AS verifiedEnergySavedKWh,
        COALESCE(SUM(CASE WHEN impact_type = 'co2_avoided' THEN impact_quantity ELSE 0 END), 0) AS estimatedCO2AvoidedKg,
        COALESCE(SUM(CASE WHEN impact_type = 'distance_travelled' THEN impact_quantity ELSE 0 END), 0) AS totalDistanceTravelledKm
      FROM environmental_impacts
      WHERE student_id = ?
    `, [userId]);

    const act = actCounts[0] || {};
    const rep = reportsRow[0] || {};
    const imp = impactRows[0] || {};

    return res.status(200).json({
      success: true,
      summary: {
        totalActivities: Number(act.totalActivities) || 0,
        approvedActivities: Number(act.approvedActivities) || 0,
        pendingActivities: Number(act.pendingActivities) || 0,
        rejectedActivities: Number(act.rejectedActivities) || 0,
        totalEcoPoints: Number(pointsRow[0]?.totalEcoPoints) || 0,
        campaignsJoined: Number(campaignsRow[0]?.campaignsJoined) || 0,
        issuesReported: Number(rep.issuesReported) || 0,
        resolvedReports: Number(rep.resolvedReports) || 0,
        campusRank: rankRows.length > 0 ? `#${rankRows[0].rank_num}` : 'Not ranked',
        co2ImpactRecorded: Math.round(Number(imp.estimatedCO2AvoidedKg) * 100) / 100,
        verifiedWasteRecycledKg: Math.round(Number(imp.verifiedWasteRecycledKg) * 100) / 100,
        verifiedTreesPlanted: Math.round(Number(imp.verifiedTreesPlanted)),
        verifiedWaterConservedL: Math.round(Number(imp.verifiedWaterConservedL) * 10) / 10,
        verifiedEnergySavedKWh: Math.round(Number(imp.verifiedEnergySavedKWh) * 100) / 100,
        totalDistanceTravelledKm: Math.round(Number(imp.totalDistanceTravelledKm || 0) * 10) / 10,
      },
    });
  } catch (err) {
    console.error('[Activity Controller Error] getStudentDashboardSummary:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not calculate student dashboard summary statistics.',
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
 * View all activities across campus with filtering and student history summary
 */
export async function getAdminActivities(req, res) {
  try {
    const { status, category, department, search, dateRange, wasteCategory, activityType } = req.query;
    let query = `
      SELECT
        a.*,
        u.full_name as student_name,
        u.email as student_email,
        u.college,
        u.department,
        COALESCE(sub.total_subs, 0) as student_total_submissions,
        COALESCE(sub.approved_subs, 0) as student_approved_submissions,
        COALESCE(sub.pending_subs, 0) as student_pending_submissions,
        COALESCE(sub.rejected_subs, 0) as student_rejected_submissions
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      LEFT JOIN (
        SELECT
          user_id,
          COUNT(*) as total_subs,
          SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved_subs,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_subs,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected_subs
        FROM activities
        GROUP BY user_id
      ) sub ON a.user_id = sub.user_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'All' && status !== 'All Status') {
      query += ` AND a.status = ?`;
      params.push(status);
    }

    if (category && category !== 'All' && category !== 'All Categories') {
      query += ` AND (a.category_id = ? OR a.category_name = ?)`;
      params.push(category, category);
    }

    if (wasteCategory && wasteCategory !== 'All' && wasteCategory !== 'All Categories') {
      query += ` AND a.waste_category = ?`;
      params.push(wasteCategory);
    }

    if (activityType && activityType !== 'All' && activityType !== 'All Types') {
      query += ` AND (a.waste_activity_type = ? OR a.activity_name LIKE ?)`;
      params.push(activityType, `%${activityType}%`);
    }

    if (department && department !== 'All' && department !== 'All Departments') {
      query += ` AND u.department = ?`;
      params.push(department);
    }

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      query += ` AND (
        a.activity_id LIKE ? OR
        a.activity_name LIKE ? OR
        a.statement LIKE ? OR
        u.full_name LIKE ? OR
        u.email LIKE ? OR
        u.department LIKE ?
      )`;
      params.push(q, q, q, q, q, q);
    }

    if (dateRange === 'Today') {
      query += ` AND DATE(a.created_at) = CURDATE()`;
    } else if (dateRange === 'Last 7 days' || dateRange === '7days') {
      query += ` AND a.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`;
    } else if (dateRange === 'Last 30 days' || dateRange === '30days') {
      query += ` AND a.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`;
    }

    query += ` ORDER BY a.created_at DESC`;

    const [rows] = await pool.query(query, params);

    // Dynamic heuristic for fraud/duplicate detection
    const enrichedRows = rows.map((act) => {
      let riskLevel = act.risk_level || 'Low Risk';
      let riskFlags = [];

      // Check unusually high quantity
      const qtyNum = parseFloat(act.quantity);
      if (!isNaN(qtyNum)) {
        if (act.unit === 'trees' && qtyNum > 50) {
          riskFlags.push('High tree quantity submission');
          riskLevel = 'High Risk';
        } else if (act.unit === 'kg' && qtyNum > 100) {
          riskFlags.push('High recycling weight reported');
          riskLevel = 'Medium Risk';
        } else if (act.unit === 'kWh' && qtyNum > 500) {
          riskFlags.push('Unusually high energy conservation claim');
          riskLevel = 'Medium Risk';
        }
      }

      // Check if statement is very short or repetitive
      if (act.statement && act.statement.trim().length < 10) {
        riskFlags.push('Minimal activity description');
        if (riskLevel === 'Low Risk') riskLevel = 'Medium Risk';
      }

      return {
        ...act,
        risk_level: riskLevel,
        risk_flags: riskFlags,
      };
    });

    return res.status(200).json({
      success: true,
      activities: enrichedRows,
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
 * GET /api/activities/admin/stats
 * Statistics for Activity Verification top 7 cards
 */
export async function getActivityStats(req, res) {
  try {
    const [counts] = await pool.query(`
      SELECT
        COUNT(*) as totalSubmissions,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as underReview,
        SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected,
        SUM(CASE WHEN status = 'Flagged' THEN 1 ELSE 0 END) as flagged,
        SUM(CASE WHEN status = 'Correction Requested' THEN 1 ELSE 0 END) as correctionRequested
      FROM activities
    `);

    // Calculate average verification time in hours/minutes for reviewed activities
    const [timeRows] = await pool.query(`
      SELECT AVG(TIMESTAMPDIFF(MINUTE, created_at, reviewed_at)) as avgMinutes
      FROM activities
      WHERE reviewed_at IS NOT NULL AND status IN ('Approved', 'Rejected', 'Flagged')
    `);

    let avgVerificationTime = '—';
    if (timeRows[0]?.avgMinutes && timeRows[0].avgMinutes > 0) {
      const mins = Math.round(timeRows[0].avgMinutes);
      if (mins < 60) {
        avgVerificationTime = `${mins}m`;
      } else {
        avgVerificationTime = `${(mins / 60).toFixed(1)} hrs`;
      }
    }

    const row = counts[0] || {};
    return res.status(200).json({
      success: true,
      stats: {
        totalSubmissions: Number(row.totalSubmissions) || 0,
        pending: Number(row.pending) || 0,
        underReview: Number(row.underReview) || 0,
        approved: Number(row.approved) || 0,
        rejected: Number(row.rejected) || 0,
        flagged: Number(row.flagged) || 0,
        correctionRequested: Number(row.correctionRequested) || 0,
        avgVerificationTime,
      },
    });
  } catch (err) {
    console.error('[Activity Controller Error] getActivityStats:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not calculate activity verification statistics.',
    });
  }
}

/**
 * PATCH /api/activities/:id/status
 * Update activity status (Approve / Reject / Under Review / Flagged / Correction Requested)
 */
export async function updateActivityStatus(req, res) {
  const connection = await pool.getConnection();
  try {
    const activityId = req.params.id;
    const adminId = req.session.user.userId;
    const {
      status,
      adminNote,
      rejectionReason,
      correctionInstructions,
      riskLevel,
    } = req.body;

    const validStatuses = ['Pending', 'Under Review', 'Approved', 'Rejected', 'Flagged', 'Correction Requested'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status '${status}'. Must be one of: ${validStatuses.join(', ')}.`,
      });
    }

    if (status === 'Rejected' && !rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'A rejection reason is required when rejecting a submission.',
      });
    }

    if (status === 'Correction Requested' && !correctionInstructions?.trim() && !adminNote?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Correction instructions are required when requesting student edits.',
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

    // Determine points to award dynamically from MySQL activity_point_rules
    let pointsToAward = 0;
    let ruleVersion = 1;
    let calculationDetails = '';

    if (status === 'Approved') {
      if (currentActivity.status === 'Approved' && currentActivity.points_awarded > 0) {
        // Prevent duplicate awarding
        pointsToAward = currentActivity.points_awarded;
        calculationDetails = 'Previously approved activity reward retained.';
      } else {
        // Fetch active point rule from MySQL
        const [ruleRows] = await connection.query(`
          SELECT * FROM activity_point_rules
          WHERE (category_id = ? OR category_name = ?) AND activity_name = ?
          LIMIT 1
        `, [currentActivity.category_id, currentActivity.category_name, currentActivity.activity_name]);

        if (ruleRows.length > 0 && ruleRows[0].is_enabled) {
          const rule = ruleRows[0];
          ruleVersion = rule.current_version;
          const rewardCalc = calculateActivityReward(rule, currentActivity.quantity);
          pointsToAward = rewardCalc.points;
          calculationDetails = rewardCalc.calculation_details;
        } else {
          // Fallback if rule disabled or not configured
          pointsToAward = 20;
          calculationDetails = 'Default standard reward: 20 points awarded.';
        }
      }
    } else {
      pointsToAward = 0;
    }

    await connection.beginTransaction();

    // If activity was previously approved and is now being rejected or changed, insert a reversal in points_transactions
    if (currentActivity.status === 'Approved' && currentActivity.points_awarded > 0 && status !== 'Approved') {
      await connection.query(`
        INSERT INTO points_transactions
        (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by)
        VALUES (?, 'Reversal', ?, 'activity', ?, 'Points reversed due to activity status change', ?, ?)
      `, [
        currentActivity.user_id,
        -currentActivity.points_awarded,
        `ACT${String(activityId).padStart(3, '0')}`,
        `Reversal of points for activity #${activityId} (${currentActivity.activity_name}) changed to ${status}`,
        adminId,
      ]);
    }

    // If newly approved, insert into points_transactions ledger
    if (status === 'Approved' && currentActivity.status !== 'Approved' && pointsToAward > 0) {
      await connection.query(`
        INSERT INTO points_transactions
        (user_id, transaction_type, points_delta, reference_type, reference_id, rule_version, calculation_details, reason, created_by)
        VALUES (?, 'Activity Reward', ?, 'activity', ?, ?, ?, ?, ?)
      `, [
        currentActivity.user_id,
        pointsToAward,
        `ACT${String(activityId).padStart(3, '0')}`,
        ruleVersion,
        calculationDetails,
        `Verified activity approval: ${currentActivity.activity_name}`,
        adminId,
      ]);
    }

    await connection.query(
      `UPDATE activities SET
        status = ?,
        points_awarded = ?,
        admin_note = ?,
        rejection_reason = ?,
        correction_instructions = ?,
        risk_level = COALESCE(?, risk_level),
        reviewed_by = ?,
        reviewed_at = CURRENT_TIMESTAMP
       WHERE activity_id = ?`,
      [
        status,
        pointsToAward,
        adminNote || null,
        rejectionReason || null,
        correctionInstructions || null,
        riskLevel || null,
        adminId,
        activityId,
      ]
    );

    // Calculate and record Government of India verified environmental impacts
    if (status === 'Approved') {
      await recordActivityEnvironmentalImpacts({
        ...currentActivity,
        status: 'Approved',
        points_awarded: pointsToAward,
      }, connection);
    } else if (currentActivity.status === 'Approved' && status !== 'Approved') {
      // Reversal: remove verified environmental impacts
      await removeActivityEnvironmentalImpacts(activityId, connection);
    }

    // Record in history
    const historyNote =
      adminNote ||
      rejectionReason ||
      correctionInstructions ||
      `Status changed to ${status} by administrator.`;

    await connection.query(
      `INSERT INTO activity_status_history (activity_id, status, note, changed_by)
       VALUES (?, ?, ?, ?)`,
      [
        activityId,
        status,
        historyNote,
        adminId,
      ]
    );

    // Record in admin audit logs
    let actionType = 'UPDATE_ACTIVITY_STATUS';
    if (status === 'Approved') actionType = 'APPROVE_ACTIVITY';
    else if (status === 'Rejected') actionType = 'REJECT_ACTIVITY';
    else if (status === 'Flagged') actionType = 'FLAG_ACTIVITY';
    else if (status === 'Correction Requested') actionType = 'REQUEST_ACTIVITY_CORRECTION';

    await connection.query(
      `INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
       VALUES (?, ?, 'activity', ?, ?)`,
      [
        adminId,
        actionType,
        `A#${activityId}`,
        `${actionType.replace(/_/g, ' ')} – ${currentActivity.activity_name} (A#${activityId})`,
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
      pointsAwarded: pointsToAward,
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

/**
 * POST /api/activities/admin/bulk
 * Perform bulk status updates on multiple selected activities
 */
export async function bulkActivityAction(req, res) {
  const connection = await pool.getConnection();
  try {
    const adminId = req.session.user.userId;
    const { action, activityIds, note } = req.body;

    if (!Array.isArray(activityIds) || activityIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No activities selected for bulk action.',
      });
    }

    let targetStatus = 'Under Review';
    if (action === 'approve') targetStatus = 'Approved';
    else if (action === 'flag') targetStatus = 'Flagged';
    else if (action === 'review') targetStatus = 'Under Review';
    else if (action === 'reject') {
      if (!note?.trim()) {
        return res.status(400).json({
          success: false,
          error: 'A shared rejection reason is required for bulk rejection.',
        });
      }
      targetStatus = 'Rejected';
    }

    await connection.beginTransaction();

    for (const id of activityIds) {
      const [rows] = await connection.query(`SELECT * FROM activities WHERE activity_id = ?`, [id]);
      if (rows.length === 0) continue;
      const act = rows[0];

      let pts = 0;
      let ruleVersion = 1;
      let calcDetails = '';

      if (targetStatus === 'Approved') {
        if (act.status === 'Approved' && act.points_awarded > 0) {
          pts = act.points_awarded;
          calcDetails = 'Previously approved activity reward retained.';
        } else {
          const [ruleRows] = await connection.query(`
            SELECT * FROM activity_point_rules
            WHERE (category_id = ? OR category_name = ?) AND activity_name = ?
            LIMIT 1
          `, [act.category_id, act.category_name, act.activity_name]);

          if (ruleRows.length > 0 && ruleRows[0].is_enabled) {
            const rule = ruleRows[0];
            ruleVersion = rule.current_version;
            const rewardCalc = calculateActivityReward(rule, act.quantity);
            pts = rewardCalc.points;
            calcDetails = rewardCalc.calculation_details;
          } else {
            const catConfig = VALID_CATEGORIES[act.category_id];
            pts = catConfig?.activities?.[act.activity_name] || 20;
            calcDetails = `Standard reward: ${pts} points awarded.`;
          }
        }
      } else {
        pts = 0;
      }

      // If previously approved and now changed to non-approved, record reversal
      if (act.status === 'Approved' && act.points_awarded > 0 && targetStatus !== 'Approved') {
        await connection.query(`
          INSERT INTO points_transactions
          (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by)
          VALUES (?, 'Reversal', ?, 'activity', ?, 'Points reversed due to bulk activity status change', ?, ?)
        `, [
          act.user_id,
          -act.points_awarded,
          `ACT${String(id).padStart(3, '0')}`,
          `Reversal of points for activity #${id} (${act.activity_name}) bulk changed to ${targetStatus}`,
          adminId,
        ]);
      }

      // If newly approved, record ledger transaction
      if (targetStatus === 'Approved' && act.status !== 'Approved' && pts > 0) {
        await connection.query(`
          INSERT INTO points_transactions
          (user_id, transaction_type, points_delta, reference_type, reference_id, rule_version, calculation_details, reason, created_by)
          VALUES (?, 'Activity Reward', ?, 'activity', ?, ?, ?, ?, ?)
        `, [
          act.user_id,
          pts,
          `ACT${String(id).padStart(3, '0')}`,
          ruleVersion,
          calcDetails,
          `Verified activity approval: ${act.activity_name}`,
          adminId,
        ]);
      }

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
          targetStatus,
          pts,
          note || `Bulk action: ${targetStatus}`,
          targetStatus === 'Rejected' ? note : null,
          adminId,
          id,
        ]
      );

      // Record or reverse environmental impacts in bulk
      if (targetStatus === 'Approved') {
        await recordActivityEnvironmentalImpacts({
          ...act,
          status: 'Approved',
          points_awarded: pts,
        }, connection);
      } else if (act.status === 'Approved' && targetStatus !== 'Approved') {
        await removeActivityEnvironmentalImpacts(id, connection);
      }

      await connection.query(
        `INSERT INTO activity_status_history (activity_id, status, note, changed_by)
         VALUES (?, ?, ?, ?)`,
        [id, targetStatus, `Bulk ${targetStatus}: ${note || 'Updated by administrator'}`, adminId]
      );
    }

    // Insert admin audit log for the bulk operation
    await connection.query(
      `INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
       VALUES (?, 'BULK_ACTIVITY_UPDATE', 'activity_batch', ?, ?)`,
      [
        adminId,
        `BATCH-${Date.now()}`,
        `Bulk updated ${activityIds.length} activities to ${targetStatus}`,
      ]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `Successfully updated ${activityIds.length} submissions to ${targetStatus}.`,
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Activity Controller Error] bulkActivityAction:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not perform bulk activity action.',
    });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/activities/:id/history
 * Status history audit trail for an activity
 */
export async function getActivityHistory(req, res) {
  try {
    const activityId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        h.*,
        u.full_name as reviewer_name,
        u.email as reviewer_email
      FROM activity_status_history h
      LEFT JOIN users u ON h.changed_by = u.user_id
      WHERE h.activity_id = ?
      ORDER BY h.created_at DESC
    `, [activityId]);

    return res.status(200).json({
      success: true,
      history: rows,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getActivityHistory:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not retrieve activity status history.',
    });
  }
}

/**
 * GET /api/activities/admin/departments
 * Distinct departments from registered students
 */
export async function getDepartmentsList(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT department
      FROM users
      WHERE department IS NOT NULL AND TRIM(department) != ''
      ORDER BY department ASC
    `);

    const departments = rows.map((r) => r.department);
    return res.status(200).json({
      success: true,
      departments,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getDepartmentsList:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not retrieve departments list.',
    });
  }
}

/**
 * GET /api/activities/impact/summary
 * Unified student environmental impact summary
 */
export async function getStudentImpactSummaryHandler(req, res) {
  try {
    const userId = req.session.user.userId;
    const summary = await getStudentImpactSummary(userId);
    return res.status(200).json({
      success: true,
      impact: summary,
      summary,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getStudentImpactSummaryHandler:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch student environmental impact summary.',
    });
  }
}

/**
 * GET /api/activities/impact/history
 * Verified student environmental impact audit log
 */
export async function getStudentImpactHistoryHandler(req, res) {
  try {
    const userId = req.session.user.userId;
    const history = await getStudentImpactHistory(userId);
    return res.status(200).json({
      success: true,
      history,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getStudentImpactHistoryHandler:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch student environmental impact history.',
    });
  }
}

/**
 * GET /api/activities/impact/factors
 * Official Government of India calculation and emission factor registry
 */
export async function getOfficialFactorsHandler(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT * FROM environmental_factors WHERE is_active = 1 ORDER BY factor_id ASC
    `);
    return res.status(200).json({
      success: true,
      factors: rows,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getOfficialFactorsHandler:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not load official environmental factors.',
    });
  }
}

/**
 * GET /api/activities/impact/distribution
 * Student activity distribution and waste segregation stats for charts
 */
export async function getStudentImpactDistributionHandler(req, res) {
  try {
    const userId = req.session.user.userId;
    const summary = await getStudentImpactSummary(userId);
    return res.status(200).json({
      success: true,
      activityDistribution: summary.activityDistribution,
      totalApprovedActivities: summary.totalApprovedActivities,
      wasteSegregation: summary.wasteSegregation,
      totalApprovedWasteKg: summary.totalApprovedWasteKg,
    });
  } catch (err) {
    console.error('[Activity Controller Error] getStudentImpactDistributionHandler:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch student impact distribution.',
    });
  }
}
