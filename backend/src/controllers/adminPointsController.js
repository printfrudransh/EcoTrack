import { pool } from '../config/db.js';

/**
 * GET /api/admin/points/overview
 * Return 6 KPI counts and visualization datasets for Points Overview
 */
export async function getPointsOverview(req, res) {
  try {
    // 1. KPI Statistics from ledger
    const [statsRow] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN points_delta > 0 THEN points_delta ELSE 0 END), 0) as totalPointsAwarded,
        COALESCE(SUM(CASE WHEN points_delta > 0 AND MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE()) THEN points_delta ELSE 0 END), 0) as pointsAwardedThisMonth,
        COALESCE(SUM(CASE WHEN transaction_type = 'Campaign Bonus' THEN points_delta ELSE 0 END), 0) as campaignBonusPoints,
        COALESCE(ABS(SUM(CASE WHEN points_delta < 0 THEN points_delta ELSE 0 END)), 0) as reversedPoints
      FROM points_transactions
    `);

    // 2. Count distinct students with positive points
    const [studentsWithPointsRow] = await pool.query(`
      SELECT COUNT(*) as count FROM (
        SELECT user_id, SUM(points_delta) as balance
        FROM points_transactions
        GROUP BY user_id
        HAVING balance > 0
      ) as positive_students
    `);

    // 3. Count total active students for average calculation
    const [totalActiveStudentsRow] = await pool.query(`
      SELECT COUNT(*) as count FROM users WHERE role = 'student' AND (account_status = 'Active' OR account_status IS NULL)
    `);

    const totalAwarded = Number(statsRow[0]?.totalPointsAwarded) || 0;
    const thisMonth = Number(statsRow[0]?.pointsAwardedThisMonth) || 0;
    const bonusPoints = Number(statsRow[0]?.campaignBonusPoints) || 0;
    const reversed = Number(statsRow[0]?.reversedPoints) || 0;
    const studentsWithPoints = Number(studentsWithPointsRow[0]?.count) || 0;
    const totalStudents = Number(totalActiveStudentsRow[0]?.count) || 1;
    const avgPoints = totalStudents > 0 ? Math.round(totalAwarded / totalStudents) : 0;

    // 4. Points Awarded Over Time (12 months of current year)
    const currentYear = new Date().getFullYear();
    const [monthlyRows] = await pool.query(`
      SELECT
        MONTH(created_at) as monthNum,
        SUM(CASE WHEN points_delta > 0 THEN points_delta ELSE 0 END) as earned,
        ABS(SUM(CASE WHEN points_delta < 0 THEN points_delta ELSE 0 END)) as reversed
      FROM points_transactions
      WHERE YEAR(created_at) = ?
      GROUP BY MONTH(created_at)
      ORDER BY monthNum ASC
    `, [currentYear]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySeries = months.map((m, idx) => {
      const match = monthlyRows.find(r => r.monthNum === idx + 1);
      return {
        month: m,
        earned: match ? Number(match.earned) : 0,
        reversed: match ? Number(match.reversed) : 0,
      };
    });

    // 5. Points Distribution by Category (from approved activities)
    const [categoryRows] = await pool.query(`
      SELECT
        a.category_name,
        COALESCE(SUM(pt.points_delta), 0) as points
      FROM points_transactions pt
      JOIN activities a ON pt.reference_id = CONCAT('ACT', LPAD(a.activity_id, 3, '0'))
      WHERE pt.points_delta > 0
      GROUP BY a.category_name
    `);

    const categoryMeta = {
      'Waste & Recycling': '#16A34A',
      'Tree Planting & Biodiversity': '#10B981',
      'Sustainable Transport': '#0284C7',
      'Energy & Water Conservation': '#F59E0B',
      'Community & Awareness': '#8B5CF6',
    };

    const categoryDistribution = Object.keys(categoryMeta).map(catName => {
      const match = categoryRows.find(r => r.category_name === catName);
      return {
        name: catName,
        points: match ? Number(match.points) : 0,
        color: categoryMeta[catName],
      };
    });

    // 6. Department-wise points
    const [deptRows] = await pool.query(`
      SELECT
        u.department,
        COALESCE(SUM(pt.points_delta), 0) as totalPoints
      FROM points_transactions pt
      JOIN users u ON pt.user_id = u.user_id
      WHERE u.department IS NOT NULL AND u.department != ''
      GROUP BY u.department
      ORDER BY totalPoints DESC
      LIMIT 6
    `);

    // 7. Top 5 student contributors
    const [topContributors] = await pool.query(`
      SELECT
        u.user_id,
        COALESCE(u.student_id, CONCAT('1BM23CS0', LPAD(u.user_id, 2, '0'))) as student_id,
        u.full_name,
        u.department,
        COALESCE(SUM(pt.points_delta), 0) as balance,
        COUNT(CASE WHEN pt.transaction_type = 'Activity Reward' THEN 1 END) as approvedActivities
      FROM points_transactions pt
      JOIN users u ON pt.user_id = u.user_id
      WHERE u.role = 'student'
      GROUP BY u.user_id, u.student_id, u.full_name, u.department
      ORDER BY balance DESC
      LIMIT 5
    `);

    return res.status(200).json({
      success: true,
      stats: {
        totalPointsAwarded: totalAwarded,
        pointsAwardedThisMonth: thisMonth,
        studentsWithPoints,
        averagePointsPerStudent: avgPoints,
        campaignBonusPoints: bonusPoints,
        reversedPoints: reversed,
      },
      charts: {
        monthlySeries,
        categoryDistribution,
        departmentDistribution: deptRows.map(d => ({
          department: d.department,
          points: Number(d.totalPoints) || 0,
        })),
        topContributors: topContributors.map(t => ({
          userId: t.user_id,
          studentId: t.student_id,
          name: t.full_name,
          department: t.department,
          balance: Number(t.balance) || 0,
          approvedActivities: Number(t.approvedActivities) || 0,
        })),
      },
    });
  } catch (err) {
    console.error('[Admin Points Controller Error] getPointsOverview:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch points overview.' });
  }
}

/**
 * GET /api/admin/points/rules
 * List all activity points rules configured in MySQL
 */
export async function getActivityPointRules(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        rule_id,
        category_id,
        category_name,
        activity_name,
        reward_method,
        fixed_points,
        points_per_unit,
        unit,
        maximum_points,
        minimum_quantity,
        daily_limit,
        weekly_limit,
        is_enabled,
        current_version,
        updated_at,
        updated_by
      FROM activity_point_rules
      ORDER BY category_name ASC, activity_name ASC
    `);

    return res.status(200).json({ success: true, rules: rows });
  } catch (err) {
    console.error('[Admin Points Controller Error] getActivityPointRules:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch activity point rules.' });
  }
}

/**
 * GET /api/admin/points/rules/:id
 * Get single rule with its version audit history
 */
export async function getActivityPointRuleById(req, res) {
  try {
    const ruleId = req.params.id;

    const [rules] = await pool.query(`
      SELECT * FROM activity_point_rules WHERE rule_id = ?
    `, [ruleId]);

    if (rules.length === 0) {
      return res.status(404).json({ success: false, error: 'Activity point rule not found.' });
    }

    const [history] = await pool.query(`
      SELECT
        h.history_id,
        h.rule_id,
        h.activity_name,
        h.previous_configuration,
        h.new_configuration,
        h.version,
        h.change_reason,
        h.changed_at,
        u.full_name as changed_by_name
      FROM activity_point_rule_history h
      LEFT JOIN users u ON h.changed_by = u.user_id
      WHERE h.rule_id = ?
      ORDER BY h.changed_at DESC
    `, [ruleId]);

    return res.status(200).json({
      success: true,
      rule: rules[0],
      history,
    });
  } catch (err) {
    console.error('[Admin Points Controller Error] getActivityPointRuleById:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch rule details.' });
  }
}

/**
 * GET /api/admin/points/rules/:id/history
 * Fetch version history for a specific points rule
 */
export async function getActivityPointRuleHistory(req, res) {
  try {
    const ruleId = req.params.id;
    const [history] = await pool.query(`
      SELECT
        h.history_id,
        h.rule_id,
        h.previous_configuration,
        h.new_configuration,
        h.version,
        h.changed_by,
        u.full_name as changed_by_name,
        h.change_reason,
        h.changed_at
      FROM activity_point_rule_history h
      LEFT JOIN users u ON h.changed_by = u.user_id
      WHERE h.rule_id = ?
      ORDER BY h.changed_at DESC
    `, [ruleId]);

    return res.status(200).json({
      success: true,
      history,
    });
  } catch (err) {
    console.error('[Admin Points Controller Error] getActivityPointRuleHistory:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch rule history.' });
  }
}

/**
 * PATCH /api/admin/points/rules/:id
 * Edit point rule configuration in MySQL and record version history
 */
export async function updateActivityPointRule(req, res) {
  const connection = await pool.getConnection();
  try {
    const ruleId = req.params.id;
    const adminId = req.session.user.userId;
    const body = req.body || {};
    const rewardMethod = body.rewardMethod || body.reward_method;
    const fixedPoints = body.fixedPoints !== undefined ? body.fixedPoints : body.fixed_points;
    const pointsPerUnit = body.pointsPerUnit !== undefined ? body.pointsPerUnit : body.points_per_unit;
    const unit = body.unit;
    const maximumPoints = body.maximumPoints !== undefined ? body.maximumPoints : body.maximum_points;
    const minimumQuantity = body.minimumQuantity !== undefined ? body.minimumQuantity : body.minimum_quantity;
    const dailyLimit = body.dailyLimit !== undefined ? body.dailyLimit : body.daily_limit;
    const weeklyLimit = body.weeklyLimit !== undefined ? body.weeklyLimit : body.weekly_limit;
    const isEnabled = body.isEnabled !== undefined ? body.isEnabled : body.is_enabled;
    const changeReason = body.changeReason || body.reason;

    const [rules] = await connection.query(`SELECT * FROM activity_point_rules WHERE rule_id = ?`, [ruleId]);
    if (rules.length === 0) {
      return res.status(404).json({ success: false, error: 'Rule not found.' });
    }

    const currentRule = rules[0];

    // Validate inputs
    const numFixedPoints = fixedPoints !== undefined ? Math.max(0, parseInt(fixedPoints, 10)) : currentRule.fixed_points;
    const numPointsPerUnit = pointsPerUnit !== undefined ? Math.max(0, parseFloat(pointsPerUnit)) : currentRule.points_per_unit;
    const numMaxPoints = maximumPoints !== undefined ? Math.max(1, parseInt(maximumPoints, 10)) : currentRule.maximum_points;
    const numMinQty = minimumQuantity !== undefined ? Math.max(0, parseFloat(minimumQuantity)) : currentRule.minimum_quantity;
    const method = rewardMethod || currentRule.reward_method;
    const enabled = isEnabled !== undefined ? (isEnabled ? 1 : 0) : currentRule.is_enabled;

    const prevConfig = {
      reward_method: currentRule.reward_method,
      fixed_points: currentRule.fixed_points,
      points_per_unit: currentRule.points_per_unit,
      unit: currentRule.unit,
      maximum_points: currentRule.maximum_points,
      minimum_quantity: currentRule.minimum_quantity,
      daily_limit: currentRule.daily_limit,
      weekly_limit: currentRule.weekly_limit,
      is_enabled: currentRule.is_enabled,
      version: currentRule.current_version,
    };

    const newVersion = currentRule.current_version + 1;

    const newConfig = {
      reward_method: method,
      fixed_points: numFixedPoints,
      points_per_unit: numPointsPerUnit,
      unit: unit !== undefined ? unit : currentRule.unit,
      maximum_points: numMaxPoints,
      minimum_quantity: numMinQty,
      daily_limit: dailyLimit !== undefined ? dailyLimit : currentRule.daily_limit,
      weekly_limit: weeklyLimit !== undefined ? weeklyLimit : currentRule.weekly_limit,
      is_enabled: enabled,
      version: newVersion,
    };

    await connection.beginTransaction();

    await connection.query(`
      UPDATE activity_point_rules SET
        reward_method = ?,
        fixed_points = ?,
        points_per_unit = ?,
        unit = ?,
        maximum_points = ?,
        minimum_quantity = ?,
        daily_limit = ?,
        weekly_limit = ?,
        is_enabled = ?,
        current_version = ?,
        updated_by = ?
      WHERE rule_id = ?
    `, [
      method,
      numFixedPoints,
      numPointsPerUnit,
      newConfig.unit,
      numMaxPoints,
      numMinQty,
      newConfig.daily_limit,
      newConfig.weekly_limit,
      enabled,
      newVersion,
      adminId,
      ruleId,
    ]);

    // Insert into rule history
    await connection.query(`
      INSERT INTO activity_point_rule_history
      (rule_id, activity_name, previous_configuration, new_configuration, version, changed_by, change_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      ruleId,
      currentRule.activity_name,
      JSON.stringify(prevConfig),
      JSON.stringify(newConfig),
      newVersion,
      adminId,
      changeReason || `Updated rule configuration (v${newVersion})`,
    ]);

    // Record in admin audit logs
    await connection.query(`
      INSERT INTO admin_audit_logs
      (admin_id, action_type, target_type, target_id, description)
      VALUES (?, 'UPDATE_POINT_RULE', 'point_rule', ?, ?)
    `, [
      adminId,
      `RULE#${ruleId}`,
      `Configured points for "${currentRule.activity_name}": ${method === 'fixed' ? `${numFixedPoints} pts fixed` : `${numPointsPerUnit} pts/${newConfig.unit || 'unit'} (max ${numMaxPoints})`}. Reason: ${changeReason || 'Rule adjusted'}`
    ]);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `Points rule for "${currentRule.activity_name}" updated to v${newVersion} successfully.`,
      rule: {
        ...currentRule,
        ...newConfig,
        rule_id: Number(ruleId),
      },
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin Points Controller Error] updateActivityPointRule:', err);
    return res.status(500).json({ success: false, error: 'Could not update activity point rule.' });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/admin/points/transactions
 * Filtered, searchable, paginated campus-wide point transactions ledger
 */
export async function getPointsTransactions(req, res) {
  try {
    const {
      search,
      transactionType,
      department,
      dateRange,
      signFilter, // 'all' | 'positive' | 'negative'
      page = 1,
      limit = 25,
    } = req.query;

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const pageLimit = Math.min(200, Math.max(1, parseInt(limit, 10)));

    let baseQuery = `
      FROM points_transactions pt
      JOIN users u ON pt.user_id = u.user_id
      LEFT JOIN users adm ON pt.created_by = adm.user_id
      WHERE 1=1
    `;
    const params = [];

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      baseQuery += ` AND (
        u.full_name LIKE ? OR
        u.email LIKE ? OR
        u.student_id LIKE ? OR
        pt.reference_id LIKE ? OR
        pt.reason LIKE ?
      )`;
      params.push(q, q, q, q, q);
    }

    if (transactionType && transactionType !== 'All' && transactionType !== 'All Types') {
      baseQuery += ` AND pt.transaction_type = ?`;
      params.push(transactionType);
    }

    if (department && department !== 'All' && department !== 'All Departments') {
      baseQuery += ` AND u.department = ?`;
      params.push(department);
    }

    if (signFilter === 'positive') {
      baseQuery += ` AND pt.points_delta > 0`;
    } else if (signFilter === 'negative') {
      baseQuery += ` AND pt.points_delta < 0`;
    }

    if (dateRange === 'Today') {
      baseQuery += ` AND DATE(pt.created_at) = CURDATE()`;
    } else if (dateRange === 'Last 7 days' || dateRange === '7days') {
      baseQuery += ` AND pt.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`;
    } else if (dateRange === 'Last 30 days' || dateRange === '30days') {
      baseQuery += ` AND pt.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`;
    }

    // Total count
    const [countRow] = await pool.query(`SELECT COUNT(*) as total ${baseQuery}`, params);
    const totalTransactions = countRow[0]?.total || 0;

    const selectQuery = `
      SELECT
        pt.transaction_id,
        pt.user_id,
        COALESCE(u.student_id, CONCAT('1BM23CS0', LPAD(u.user_id, 2, '0'))) as student_id,
        u.full_name as student_name,
        u.department,
        pt.transaction_type,
        pt.points_delta,
        pt.reference_type,
        pt.reference_id,
        pt.calculation_details,
        pt.reason,
        pt.created_at,
        COALESCE(adm.full_name, 'System') as admin_name
      ${baseQuery}
      ORDER BY pt.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(selectQuery, [...params, pageLimit, offset]);

    return res.status(200).json({
      success: true,
      transactions: rows,
      pagination: {
        total: totalTransactions,
        page: parseInt(page, 10),
        limit: pageLimit,
        pages: Math.ceil(totalTransactions / pageLimit),
      },
    });
  } catch (err) {
    console.error('[Admin Points Controller Error] getPointsTransactions:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch transaction ledger.' });
  }
}

/**
 * POST /api/admin/points/adjustments
 * Manual points adjustment (Add or Deduct) with ledger recording
 */
export async function createManualAdjustment(req, res) {
  const connection = await pool.getConnection();
  try {
    const adminId = req.session.user.userId;
    const targetUserId = req.body.userId || req.body.user_id;
    const rawPoints = req.body.pointsChange !== undefined ? req.body.pointsChange : req.body.points;
    const reason = req.body.reason;
    const rawType = String(req.body.adjustmentType || req.body.adjustment_type || 'add').toLowerCase();
    const isDeduct = rawType.includes('deduct');

    const numPoints = parseInt(rawPoints, 10);
    if (isNaN(numPoints) || numPoints <= 0) {
      return res.status(400).json({ success: false, error: 'Points amount must be a positive integer.' });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'A mandatory reason is required for manual point adjustments.' });
    }

    const [userRows] = await connection.query(`
      SELECT user_id, full_name, email, department
      FROM users
      WHERE user_id = ?
    `, [targetUserId]);

    if (userRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Student record not found.' });
    }

    const student = userRows[0];

    // Compute current student balance from ledger
    const [balanceRow] = await connection.query(`
      SELECT COALESCE(SUM(points_delta), 0) as balance
      FROM points_transactions
      WHERE user_id = ?
    `, [targetUserId]);

    const currentBalance = Number(balanceRow[0]?.balance) || 0;
    const pointsDelta = isDeduct ? -numPoints : numPoints;

    // Validate deduction does not exceed balance
    if (pointsDelta < 0 && Math.abs(pointsDelta) > currentBalance) {
      return res.status(400).json({
        success: false,
        error: `Cannot deduct ${numPoints} points. Student currently only has ${currentBalance} points available.`,
      });
    }

    await connection.beginTransaction();

    // 1. Insert into points_transactions ledger
    const [txResult] = await connection.query(`
      INSERT INTO points_transactions
      (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by)
      VALUES (?, 'Manual Adjustment', ?, 'adjustment', CONCAT('ADJ', ?), ?, ?, ?)
    `, [
      targetUserId,
      pointsDelta,
      Date.now(),
      `${pointsDelta >= 0 ? '+' : ''}${pointsDelta} points adjusted manually by admin`,
      reason.trim(),
      adminId,
    ]);

    // 2. Also record in user_points_adjustments for backwards compatibility
    await connection.query(`
      INSERT INTO user_points_adjustments
      (user_id, admin_id, points_change, reason)
      VALUES (?, ?, ?, ?)
    `, [targetUserId, adminId, pointsDelta, reason.trim()]);

    // 3. Insert into admin audit logs
    await connection.query(`
      INSERT INTO admin_audit_logs
      (admin_id, action_type, target_type, target_id, description)
      VALUES (?, 'MANUAL_POINT_ADJUSTMENT', 'points', ?, ?)
    `, [
      adminId,
      `TX#${txResult.insertId}`,
      `Manual adjustment (${pointsDelta >= 0 ? '+' : ''}${pointsDelta} pts) for ${student.full_name} (#${targetUserId}). Reason: ${reason.trim()}`
    ]);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `Successfully ${pointsDelta >= 0 ? 'awarded' : 'deducted'} ${Math.abs(pointsDelta)} points for ${student.full_name}.`,
      newBalance: currentBalance + pointsDelta,
      new_balance: currentBalance + pointsDelta,
    });
  } catch (err) {
    await connection.rollback();
    console.error('[Admin Points Controller Error] createManualAdjustment:', err);
    return res.status(500).json({ success: false, error: 'Could not record manual points adjustment.' });
  } finally {
    connection.release();
  }
}

/**
 * GET /api/admin/points/leaderboard
 * Admin leaderboard calculated directly from points ledger
 */
export async function getAdminLeaderboard(req, res) {
  try {
    const { period = 'all', department } = req.query;

    let dateCondition = '';
    if (period === 'monthly') {
      dateCondition = ' AND MONTH(pt.created_at) = MONTH(CURRENT_DATE()) AND YEAR(pt.created_at) = YEAR(CURRENT_DATE())';
    } else if (period === 'yearly') {
      dateCondition = ' AND YEAR(pt.created_at) = YEAR(CURRENT_DATE())';
    }

    let deptCondition = '';
    const params = [];
    if (department && department !== 'All' && department !== 'All Departments') {
      deptCondition = ' AND u.department = ?';
      params.push(department);
    }

    const query = `
      SELECT
        u.user_id,
        COALESCE(u.student_id, CONCAT('1BM23CS0', LPAD(u.user_id, 2, '0'))) as student_id,
        u.full_name,
        u.department,
        u.college,
        COALESCE(SUM(pt.points_delta), 0) as total_points,
        COUNT(CASE WHEN pt.transaction_type = 'Activity Reward' THEN 1 END) as approved_activities,
        COUNT(CASE WHEN pt.transaction_type = 'Campaign Bonus' THEN 1 END) as campaign_bonuses,
        MAX(pt.created_at) as last_point_date
      FROM users u
      LEFT JOIN points_transactions pt ON u.user_id = pt.user_id ${dateCondition}
      WHERE u.role = 'student' ${deptCondition}
      GROUP BY u.user_id, u.student_id, u.full_name, u.department, u.college
      ORDER BY total_points DESC, approved_activities DESC
    `;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      rankings: rows.map((r, index) => ({
        rank: index + 1,
        ...r,
        total_points: Number(r.total_points) || 0,
        approved_activities: Number(r.approved_activities) || 0,
      })),
    });
  } catch (err) {
    console.error('[Admin Points Controller Error] getAdminLeaderboard:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch points leaderboard.' });
  }
}

/**
 * GET /api/admin/points/campaign-rewards
 * List campaign bonus rules
 */
export async function getCampaignRewardRules(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        crr.*,
        c.title as campaign_title,
        c.category as campaign_category,
        c.status as campaign_status
      FROM campaign_reward_rules crr
      JOIN campaigns c ON crr.campaign_id = c.campaign_id
      ORDER BY crr.created_at DESC
    `);

    return res.status(200).json({ success: true, rewardRules: rows });
  } catch (err) {
    console.error('[Admin Points Controller Error] getCampaignRewardRules:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch campaign reward rules.' });
  }
}

/**
 * POST /api/admin/points/campaign-rewards
 * Create or update campaign bonus rule
 */
export async function saveCampaignRewardRule(req, res) {
  try {
    const { campaignId, rewardCondition, points, maxParticipants, isEnabled = true } = req.body;

    const numPoints = parseInt(points, 10);
    if (isNaN(numPoints) || numPoints <= 0) {
      return res.status(400).json({ success: false, error: 'Bonus points must be a positive integer.' });
    }

    await pool.query(`
      INSERT INTO campaign_reward_rules
      (campaign_id, reward_condition, points, maximum_eligible_participants, is_enabled)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        reward_condition = VALUES(reward_condition),
        points = VALUES(points),
        maximum_eligible_participants = VALUES(maximum_eligible_participants),
        is_enabled = VALUES(is_enabled),
        updated_at = CURRENT_TIMESTAMP
    `, [campaignId, rewardCondition || 'verified_participation', numPoints, maxParticipants || null, isEnabled ? 1 : 0]);

    return res.status(200).json({ success: true, message: 'Campaign reward rule saved successfully.' });
  } catch (err) {
    console.error('[Admin Points Controller Error] saveCampaignRewardRule:', err);
    return res.status(500).json({ success: false, error: 'Could not save campaign reward rule.' });
  }
}

/**
 * GET /api/admin/points/preview-calculation
 * Helper endpoint to preview calculated points for an activity submission given active MySQL rules
 */
export async function previewActivityPoints(req, res) {
  try {
    const raw = { ...req.query, ...(req.body || {}) };
    const activityId = raw.activityId || raw.activity_id;
    let targetCategory = raw.categoryId || raw.category_id;
    let targetActivity = raw.activityName || raw.activity_name;
    let targetQuantity = raw.quantity;

    if (activityId) {
      const [actRows] = await pool.query(`
        SELECT category_id, activity_name, quantity
        FROM activities
        WHERE activity_id = ?
      `, [activityId]);

      if (actRows.length > 0) {
        targetCategory = actRows[0].category_id;
        targetActivity = actRows[0].activity_name;
        targetQuantity = actRows[0].quantity;
      }
    }

    if (!targetCategory || !targetActivity) {
      return res.status(400).json({ success: false, error: 'Category and activity name are required.' });
    }

    // Retrieve active rule from MySQL
    const [ruleRows] = await pool.query(`
      SELECT *
      FROM activity_point_rules
      WHERE (category_id = ? OR category_name = ?) AND activity_name = ?
      LIMIT 1
    `, [targetCategory, targetCategory, targetActivity]);

    if (ruleRows.length === 0) {
      return res.status(200).json({
        success: true,
        hasRule: false,
        points: 20,
        explanation: 'No custom rule configured in MySQL. Default standard reward of 20 points applies.',
      });
    }

    const rule = ruleRows[0];
    if (!rule.is_enabled) {
      return res.status(200).json({
        success: true,
        hasRule: true,
        isEnabled: false,
        points: 0,
        explanation: `Rule for "${rule.activity_name}" is currently disabled by administrator.`,
        rule,
      });
    }

    let calculatedPoints = 0;
    let explanation = '';
    let rawPoints = 0;

    if (rule.reward_method === 'quantity_based') {
      const qtyNum = parseFloat(targetQuantity || 0);
      if (rule.minimum_quantity && qtyNum < parseFloat(rule.minimum_quantity)) {
        calculatedPoints = 0;
        explanation = `Submitted quantity (${qtyNum} ${rule.unit || ''}) is below minimum eligible quantity (${rule.minimum_quantity} ${rule.unit || ''}).`;
      } else {
        rawPoints = Math.round(qtyNum * parseFloat(rule.points_per_unit || 0));
        calculatedPoints = Math.min(rule.maximum_points, rawPoints);
        explanation = `${qtyNum} ${rule.unit || 'unit'} × ${rule.points_per_unit} pts/${rule.unit || 'unit'} = ${rawPoints} pts${rawPoints > rule.maximum_points ? ` (capped at max ${rule.maximum_points} pts)` : ''}`;
      }
    } else {
      // Fixed reward
      calculatedPoints = rule.fixed_points;
      explanation = `Fixed reward: ${rule.fixed_points} points per approved activity.`;
    }

    const isCapped = rule.reward_method === 'quantity_based' && rule.maximum_points && (rawPoints > rule.maximum_points);
    const resultPayload = {
      hasRule: true,
      isEnabled: true,
      points: calculatedPoints,
      calculated_points: calculatedPoints,
      explanation,
      calculation_details: explanation,
      rule,
      rule_version: rule.current_version,
      activity_name: rule.activity_name,
      reward_method: rule.reward_method,
      fixed_points: rule.fixed_points,
      points_per_unit: rule.points_per_unit,
      unit: rule.unit,
      maximum_points: rule.maximum_points,
      minimum_quantity: rule.minimum_quantity,
      is_capped: isCapped,
    };

    return res.status(200).json({
      success: true,
      ...resultPayload,
      data: resultPayload,
    });
  } catch (err) {
    console.error('[Admin Points Controller Error] previewActivityPoints:', err);
    return res.status(500).json({ success: false, error: 'Could not preview points calculation.' });
  }
}
