import { pool } from '../config/db.js';

/**
 * GET /api/admin/audit-logs
 * Real audit log history with pagination, filters by action type and search
 */
export async function getAuditLogs(req, res) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;
    const { actionType, targetType, search } = req.query;

    const conditions = [];
    const params = [];

    if (actionType && actionType !== 'All') {
      conditions.push(`l.action_type = ?`);
      params.push(actionType);
    }
    if (targetType && targetType !== 'All') {
      conditions.push(`l.target_type = ?`);
      params.push(targetType);
    }
    if (search) {
      conditions.push(`(l.description LIKE ? OR l.target_id LIKE ? OR u.full_name LIKE ?)`);
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM admin_audit_logs l LEFT JOIN users u ON l.admin_id = u.user_id ${whereClause}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const [rows] = await pool.query(`
      SELECT
        l.log_id as id,
        l.action_type as actionType,
        l.target_type as targetType,
        l.target_id as targetId,
        l.description,
        l.details,
        l.created_at as createdAt,
        u.full_name as adminName,
        u.email as adminEmail
      FROM admin_audit_logs l
      LEFT JOIN users u ON l.admin_id = u.user_id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    return res.status(200).json({
      success: true,
      logs: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    console.error('[Admin Management Error] getAuditLogs:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch audit logs.' });
  }
}

/**
 * GET /api/admin/campaigns
 * List all campaigns with participant counts for Campaign Management
 */
export async function getAdminCampaigns(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        c.*,
        COUNT(DISTINCT cp.user_id) as participantsCount,
        COUNT(DISTINCT CASE WHEN a.status = 'Approved' THEN a.activity_id END) as verifiedActivities
      FROM campaigns c
      LEFT JOIN campaign_participants cp ON c.campaign_id = cp.campaign_id AND cp.status = 'Active'
      LEFT JOIN activities a ON c.campaign_id = a.campaign_id
      GROUP BY c.campaign_id
      ORDER BY c.created_at DESC
    `);

    return res.status(200).json({
      success: true,
      campaigns: rows,
    });
  } catch (err) {
    console.error('[Admin Management Error] getAdminCampaigns:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch campaigns.' });
  }
}

/**
 * POST /api/admin/campaigns
 * Create a new campus sustainability campaign
 */
export async function createAdminCampaign(req, res) {
  const connection = await pool.getConnection();
  try {
    const adminId = req.session.user.userId;
    const {
      title,
      category,
      status = 'Upcoming',
      startDate,
      endDate,
      registrationStartDate,
      registrationEndDate,
      time,
      location,
      organizer,
      description,
      targetParticipants = 100,
      impactGoal,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Campaign title is required.' });
    }

    const campaignId = (req.body.campaignId || '').trim() || `camp-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;

    await connection.beginTransaction();

    await connection.query(`
      INSERT INTO campaigns (
        campaign_id, title, category, status, start_date, end_date,
        registration_start_date, registration_end_date,
        time, location, organizer, description, target_participants, impact_goal
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      campaignId,
      title.trim(),
      category || 'Sustainability',
      status,
      startDate || new Date().toISOString().split('T')[0],
      endDate || null,
      registrationStartDate || null,
      registrationEndDate || null,
      time || 'All Day',
      location || 'Campus Quad',
      organizer || 'Campus Sustainability Council',
      description || '',
      parseInt(targetParticipants, 10) || 100,
      impactGoal || '',
    ]);

    // Insert into audit logs
    await connection.query(`
      INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
      VALUES (?, 'CREATE_CAMPAIGN', 'campaign', ?, ?)
    `, [adminId, campaignId, `Created campaign – "${title.trim()}"`]);

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Campaign created successfully.',
      campaignId,
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin Management Error] createAdminCampaign:', err);
    return res.status(500).json({ success: false, error: 'Could not create campaign.' });
  } finally {
    connection.release();
  }
}

/**
 * PATCH /api/admin/campaigns/:id
 * Update campaign status or details
 */
export async function updateAdminCampaign(req, res) {
  const connection = await pool.getConnection();
  try {
    const campaignId = req.params.id;
    const adminId = req.session.user.userId;
    const {
      status,
      title,
      category,
      startDate,
      endDate,
      registrationStartDate,
      registrationEndDate,
      time,
      location,
      organizer,
      description,
      targetParticipants,
      impactGoal,
    } = req.body;

    const [existing] = await connection.query(`SELECT * FROM campaigns WHERE campaign_id = ?`, [campaignId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, error: 'Campaign not found.' });
    }

    const cur = existing[0];
    const newStatus = status || cur.status;
    const newTitle = title ? title.trim() : cur.title;
    const newCategory = category !== undefined ? category.trim() : cur.category;
    const newStartDate = startDate !== undefined ? startDate : cur.start_date;
    const newEndDate = endDate !== undefined ? endDate : cur.end_date;
    const newRegStartDate = registrationStartDate !== undefined ? (registrationStartDate || null) : cur.registration_start_date;
    const newRegEndDate = registrationEndDate !== undefined ? (registrationEndDate || null) : cur.registration_end_date;
    const newTime = time !== undefined ? time.trim() : cur.time;
    const newLocation = location !== undefined ? location.trim() : cur.location;
    const newOrganizer = organizer !== undefined ? organizer.trim() : cur.organizer;
    const newDesc = description !== undefined ? description : cur.description;
    const newTarget = targetParticipants !== undefined ? parseInt(targetParticipants, 10) : cur.target_participants;
    const newGoal = impactGoal !== undefined ? impactGoal : cur.impact_goal;

    await connection.beginTransaction();

    await connection.query(`
      UPDATE campaigns SET
        status = ?,
        title = ?,
        category = ?,
        start_date = ?,
        end_date = ?,
        registration_start_date = ?,
        registration_end_date = ?,
        time = ?,
        location = ?,
        organizer = ?,
        description = ?,
        target_participants = ?,
        impact_goal = ?
      WHERE campaign_id = ?
    `, [
      newStatus,
      newTitle,
      newCategory,
      newStartDate,
      newEndDate,
      newRegStartDate,
      newRegEndDate,
      newTime,
      newLocation,
      newOrganizer,
      newDesc,
      newTarget,
      newGoal,
      campaignId,
    ]);

    // Insert audit log
    await connection.query(`
      INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
      VALUES (?, 'UPDATE_CAMPAIGN', 'campaign', ?, ?)
    `, [adminId, campaignId, `Updated campaign – "${newTitle}" (status: ${newStatus})`]);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Campaign updated successfully.',
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin Management Error] updateAdminCampaign:', err);
    return res.status(500).json({ success: false, error: 'Could not update campaign.' });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/admin/campaigns/stats
 * Real-time campaign KPI counts, status distribution, and performance metrics
 */
export async function getCampaignStatsAndPerformance(req, res) {
  try {
    const { metric = 'participants', timeframe = 'monthly' } = req.query;

    const [counts] = await pool.query(`
      SELECT
        COUNT(*) as totalCampaigns,
        SUM(CASE WHEN status = 'Upcoming' THEN 1 ELSE 0 END) as upcoming,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM campaigns
    `);

    const [partRow] = await pool.query(`
      SELECT COUNT(DISTINCT user_id) as totalParticipants
      FROM campaign_participants
      WHERE status = 'Active'
    `);

    const row = counts[0] || {};
    const total = Number(row.totalCampaigns) || 0;
    const upcoming = Number(row.upcoming) || 0;
    const active = Number(row.active) || 0;
    const completed = Number(row.completed) || 0;
    const cancelled = Number(row.cancelled) || 0;
    const totalParticipants = Number(partRow[0]?.totalParticipants) || 0;

    const statusDistribution = [
      { name: 'Upcoming', count: upcoming, percentage: total > 0 ? Math.round((upcoming / total) * 100) : 0, color: '#3B82F6' },
      { name: 'Active', count: active, percentage: total > 0 ? Math.round((active / total) * 100) : 0, color: '#10B981' },
      { name: 'Completed', count: completed, percentage: total > 0 ? Math.round((completed / total) * 100) : 0, color: '#059669' },
      { name: 'Cancelled', count: cancelled, percentage: total > 0 ? Math.round((cancelled / total) * 100) : 0, color: '#EF4444' },
    ];

    // Monthly trends for performance chart (12 months: Jan – Dec)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Query actual monthly data
    const [partMonthly] = await pool.query(`
      SELECT MONTH(joined_at) as m, COUNT(*) as count
      FROM campaign_participants
      GROUP BY MONTH(joined_at)
    `);

    const [actMonthly] = await pool.query(`
      SELECT
        MONTH(created_at) as m,
        COUNT(*) as approvedActs,
        COALESCE(SUM(CASE WHEN unit = 'kg' THEN CAST(quantity AS DECIMAL(10,2)) ELSE 0 END), 0) as wasteKg,
        COALESCE(SUM(CASE WHEN unit = 'trees' THEN CAST(quantity AS DECIMAL(10,2)) ELSE 0 END), 0) as trees,
        COALESCE(SUM(CASE WHEN unit = 'kWh' THEN CAST(quantity AS DECIMAL(10,2)) * 0.82 ELSE 0 END), 0) as co2eSaved
      FROM activities
      WHERE status = 'Approved' AND (campaign_id IS NOT NULL AND campaign_id != '')
      GROUP BY MONTH(created_at)
    `);

    const partMap = {};
    partMonthly.forEach((r) => { partMap[r.m] = Number(r.count); });

    const actMap = {};
    actMonthly.forEach((r) => {
      actMap[r.m] = {
        acts: Number(r.approvedActs) || 0,
        waste: Number(r.wasteKg) || 0,
        trees: Number(r.trees) || 0,
        co2e: Math.round(Number(r.co2eSaved) || 0),
      };
    });

    const performanceSeries = months.map((mName, idx) => {
      const monthNum = idx + 1;
      const pCount = partMap[monthNum] || 0;
      const aData = actMap[monthNum] || { acts: 0, waste: 0, trees: 0, co2e: 0 };
      return {
        month: mName,
        monthNum,
        participants: pCount,
        activities: aData.acts,
        waste: aData.waste,
        trees: aData.trees,
        co2e: aData.co2e,
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalCampaigns: total,
        upcoming,
        active,
        completed,
        cancelled,
        totalParticipants,
        statusDistribution,
        performanceSeries,
      },
    });
  } catch (err) {
    console.error('[Admin Management Error] getCampaignStatsAndPerformance:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch campaign statistics.' });
  }
}

/**
 * GET /api/admin/campaigns/:id/participants
 * List registered students for a campaign with verified points
 */
export async function getCampaignParticipants(req, res) {
  try {
    const campaignId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        cp.participant_id,
        cp.campaign_id,
        cp.user_id,
        cp.status as participation_status,
        cp.role,
        cp.joined_at,
        u.full_name as student_name,
        u.email as student_email,
        u.college,
        u.department,
        COALESCE(act.campaign_acts, 0) as approved_campaign_activities,
        COALESCE(act.campaign_pts, 0) as verified_eco_points
      FROM campaign_participants cp
      JOIN users u ON cp.user_id = u.user_id
      LEFT JOIN (
        SELECT
          user_id,
          campaign_id,
          COUNT(*) as campaign_acts,
          SUM(points_awarded) as campaign_pts
        FROM activities
        WHERE status = 'Approved'
        GROUP BY user_id, campaign_id
      ) act ON cp.user_id = act.user_id AND cp.campaign_id = act.campaign_id
      WHERE cp.campaign_id = ?
      ORDER BY cp.joined_at DESC
    `, [campaignId]);

    return res.status(200).json({
      success: true,
      participants: rows,
    });
  } catch (err) {
    console.error('[Admin Management Error] getCampaignParticipants:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch campaign participants.' });
  }
}

/**
 * GET /api/admin/campaigns/:id/activities
 * List student activities associated with this campaign
 */
export async function getCampaignActivities(req, res) {
  try {
    const campaignId = req.params.id;
    const [rows] = await pool.query(`
      SELECT
        a.*,
        u.full_name as student_name,
        u.email as student_email,
        u.department
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.campaign_id = ?
      ORDER BY a.created_at DESC
    `, [campaignId]);

    return res.status(200).json({
      success: true,
      activities: rows,
    });
  } catch (err) {
    console.error('[Admin Management Error] getCampaignActivities:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch campaign activities.' });
  }
}


/**
 * GET /api/admin/points/users
 * List users with verified points and point adjustments
 */
export async function getPointsRoster(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        u.user_id,
        u.full_name,
        u.email,
        u.department,
        u.college,
        COALESCE(SUM(CASE WHEN a.status = 'Approved' THEN a.points_awarded ELSE 0 END), 0) as activityPoints,
        COALESCE(adj.totalAdj, 0) as manualAdjustments,
        (COALESCE(SUM(CASE WHEN a.status = 'Approved' THEN a.points_awarded ELSE 0 END), 0) + COALESCE(adj.totalAdj, 0)) as totalPoints
      FROM users u
      LEFT JOIN activities a ON u.user_id = a.user_id
      LEFT JOIN (
        SELECT user_id, SUM(points_change) as totalAdj
        FROM user_points_adjustments
        GROUP BY user_id
      ) adj ON u.user_id = adj.user_id
      WHERE u.role = 'student'
      GROUP BY u.user_id, u.full_name, u.email, u.department, u.college, adj.totalAdj
      ORDER BY totalPoints DESC
    `);

    return res.status(200).json({
      success: true,
      users: rows,
    });
  } catch (err) {
    console.error('[Admin Management Error] getPointsRoster:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch points roster.' });
  }
}

/**
 * POST /api/admin/points/adjust
 * Manually award or adjust points for a student
 */
export async function adjustUserPoints(req, res) {
  const connection = await pool.getConnection();
  try {
    const adminId = req.session.user.userId;
    const { userId, pointsChange, reason } = req.body;

    const numChange = parseInt(pointsChange, 10);
    if (isNaN(numChange) || numChange === 0) {
      return res.status(400).json({ success: false, error: 'Points change must be a non-zero integer.' });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Please provide a valid reason for the point adjustment.' });
    }

    const [targetUser] = await connection.query(`SELECT user_id, full_name, email FROM users WHERE user_id = ?`, [userId]);
    if (targetUser.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    await connection.beginTransaction();

    await connection.query(`
      INSERT INTO user_points_adjustments (user_id, admin_id, points_change, reason)
      VALUES (?, ?, ?, ?)
    `, [userId, adminId, numChange, reason.trim()]);

    const studentDesc = `Added points (${numChange >= 0 ? '+' : ''}${numChange}) to Student ID #${userId} (${targetUser[0].full_name})`;
    await connection.query(`
      INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, description)
      VALUES (?, 'ADJUST_POINTS', 'points', ?, ?)
    `, [adminId, `S#${userId}`, studentDesc]);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `Adjusted points for ${targetUser[0].full_name} by ${numChange >= 0 ? '+' : ''}${numChange}.`,
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin Management Error] adjustUserPoints:', err);
    return res.status(500).json({ success: false, error: 'Could not adjust user points.' });
  } finally {
    connection.release();
  }
}
