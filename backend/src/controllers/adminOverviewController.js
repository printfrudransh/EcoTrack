import { pool } from '../config/db.js';

/**
 * Helper to compute date condition and parameters
 */
function getDateCondition(period, date, month, year, dateCol = 'a.created_at') {
  const currentYear = year || new Date().getFullYear();
  if (period === 'Daily') {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return {
      currentClause: `DATE(${dateCol}) = ?`,
      currentParams: [targetDate],
      prevClause: `DATE(${dateCol}) = DATE_SUB(?, INTERVAL 1 DAY)`,
      prevParams: [targetDate],
    };
  } else if (period === 'Yearly') {
    return {
      currentClause: `YEAR(${dateCol}) = ?`,
      currentParams: [currentYear],
      prevClause: `YEAR(${dateCol}) = ?`,
      prevParams: [currentYear - 1],
    };
  } else {
    // Default Monthly
    const targetMonth = month || (new Date().getMonth() + 1);
    return {
      currentClause: `YEAR(${dateCol}) = ? AND MONTH(${dateCol}) = ?`,
      currentParams: [currentYear, targetMonth],
      prevClause: `YEAR(${dateCol}) = YEAR(DATE_SUB(?, INTERVAL 1 MONTH)) AND MONTH(${dateCol}) = MONTH(DATE_SUB(?, INTERVAL 1 MONTH))`,
      prevParams: [`${currentYear}-${String(targetMonth).padStart(2, '0')}-01`, `${currentYear}-${String(targetMonth).padStart(2, '0')}-01`],
    };
  }
}

/**
 * GET /api/admin/overview
 * Real MySQL statistics for Admin Overview KPI cards
 */
export async function getAdminOverview(req, res) {
  try {
    const { period = 'Monthly', date, month, year } = req.query;
    const dateCond = getDateCondition(period, date, month, year, 'a.created_at');

    // 1. Total Registered Students (overall active student count)
    const [studentRows] = await pool.query(
      `SELECT COUNT(*) as count FROM users WHERE role = 'student'`
    );
    const totalStudents = studentRows[0]?.count || 0;

    // 2. Total Activities in current period vs previous period
    const [actCur] = await pool.query(
      `SELECT COUNT(*) as count FROM activities a WHERE ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const [actPrev] = await pool.query(
      `SELECT COUNT(*) as count FROM activities a WHERE ${dateCond.prevClause}`,
      dateCond.prevParams
    );
    const totalActivities = actCur[0]?.count || 0;
    const prevActivities = actPrev[0]?.count || 0;

    // 3. Pending Activities in current period
    const [pendingCur] = await pool.query(
      `SELECT COUNT(*) as count FROM activities a WHERE a.status IN ('Pending', 'Under Review') AND ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const pendingActivities = pendingCur[0]?.count || 0;

    // 4. Approved Activities in current period vs previous period
    const [appCur] = await pool.query(
      `SELECT COUNT(*) as count FROM activities a WHERE a.status = 'Approved' AND ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const [appPrev] = await pool.query(
      `SELECT COUNT(*) as count FROM activities a WHERE a.status = 'Approved' AND ${dateCond.prevClause}`,
      dateCond.prevParams
    );
    const approvedActivities = appCur[0]?.count || 0;
    const prevApproved = appPrev[0]?.count || 0;

    // 5. Waste Recycled (kg) - approved activities with waste-recycling category
    const [wasteCur] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.category_id = 'waste-recycling' OR a.category_name = 'Waste & Recycling')
         AND ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const [wastePrev] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.category_id = 'waste-recycling' OR a.category_name = 'Waste & Recycling')
         AND ${dateCond.prevClause}`,
      dateCond.prevParams
    );
    const wasteRecycledKg = Math.round(parseFloat(wasteCur[0]?.total || 0));
    const prevWasteKg = Math.round(parseFloat(wastePrev[0]?.total || 0));

    // 6. Trees Planted - approved activities with tree-planting category
    const [treesCur] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.category_id = 'tree-planting' OR a.category_name = 'Tree Planting & Biodiversity')
         AND ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const [treesPrev] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.category_id = 'tree-planting' OR a.category_name = 'Tree Planting & Biodiversity')
         AND ${dateCond.prevClause}`,
      dateCond.prevParams
    );
    const treesPlanted = Math.round(parseFloat(treesCur[0]?.total || 0));
    const prevTrees = Math.round(parseFloat(treesPrev[0]?.total || 0));

    // 7. Water Conserved (litres)
    const [waterCur] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.unit LIKE '%litre%' OR a.unit LIKE '%L%' OR a.activity_name LIKE '%water%')
         AND ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const [waterPrev] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.unit LIKE '%litre%' OR a.unit LIKE '%L%' OR a.activity_name LIKE '%water%')
         AND ${dateCond.prevClause}`,
      dateCond.prevParams
    );
    const waterConservedL = Math.round(parseFloat(waterCur[0]?.total || 0));
    const prevWaterL = Math.round(parseFloat(waterPrev[0]?.total || 0));

    // 8. Energy Saved (kWh)
    const [energyCur] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.unit LIKE '%kWh%' OR a.activity_name LIKE '%light%' OR a.activity_name LIKE '%energy%')
         AND ${dateCond.currentClause}`,
      dateCond.currentParams
    );
    const [energyPrev] = await pool.query(
      `SELECT COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as total
       FROM activities a
       WHERE a.status = 'Approved'
         AND (a.unit LIKE '%kWh%' OR a.activity_name LIKE '%light%' OR a.activity_name LIKE '%energy%')
         AND ${dateCond.prevClause}`,
      dateCond.prevParams
    );
    const energySavedKwh = Math.round(parseFloat(energyCur[0]?.total || 0));
    const prevEnergyKwh = Math.round(parseFloat(energyPrev[0]?.total || 0));

    // Also calculate overall lifetime stats in case current period is empty or for baseline
    const [lifetimeStats] = await pool.query(`
      SELECT
        COUNT(*) as total_acts,
        SUM(CASE WHEN a.status IN ('Pending', 'Under Review') THEN 1 ELSE 0 END) as pending_acts,
        SUM(CASE WHEN a.status = 'Approved' THEN 1 ELSE 0 END) as approved_acts,
        SUM(CASE WHEN a.status = 'Approved' AND (a.category_id = 'waste-recycling' OR a.category_name = 'Waste & Recycling') THEN CAST(a.quantity AS DECIMAL(10,2)) ELSE 0 END) as lifetime_waste,
        SUM(CASE WHEN a.status = 'Approved' AND (a.category_id = 'tree-planting' OR a.category_name = 'Tree Planting & Biodiversity') THEN CAST(a.quantity AS DECIMAL(10,2)) ELSE 0 END) as lifetime_trees,
        SUM(CASE WHEN a.status = 'Approved' AND (a.unit LIKE '%litre%' OR a.unit LIKE '%L%' OR a.activity_name LIKE '%water%') THEN CAST(a.quantity AS DECIMAL(10,2)) ELSE 0 END) as lifetime_water,
        SUM(CASE WHEN a.status = 'Approved' AND (a.unit LIKE '%kWh%' OR a.activity_name LIKE '%light%' OR a.activity_name LIKE '%energy%') THEN CAST(a.quantity AS DECIMAL(10,2)) ELSE 0 END) as lifetime_energy
      FROM activities a
    `);

    // Fetch waste activities to compute overall recycling rate and material breakdown
    const [wasteRows] = await pool.query(
      `SELECT activity_name, quantity, status FROM activities WHERE (category_id = 'waste-recycling' OR category_name = 'Waste & Recycling')`
    );

    const streams = [
      { name: 'Plastic', filter: a => (a.activity_name || '').toLowerCase().includes('plastic'), color: '#10B981' },
      { name: 'Paper', filter: a => (a.activity_name || '').toLowerCase().includes('paper') || (a.activity_name || '').toLowerCase().includes('cardboard'), color: '#84CC16' },
      { name: 'Glass', filter: a => (a.activity_name || '').toLowerCase().includes('glass'), color: '#EAB308' },
      { name: 'Metal', filter: a => (a.activity_name || '').toLowerCase().includes('metal'), color: '#F97316' },
      { name: 'E-waste', filter: a => (a.activity_name || '').toLowerCase().includes('e-waste') || (a.activity_name || '').toLowerCase().includes('electronic'), color: '#8B5CF6' },
      { name: 'Organic', filter: a => (a.activity_name || '').toLowerCase().includes('organic') || (a.activity_name || '').toLowerCase().includes('compost') || (a.activity_name || '').toLowerCase().includes('food'), color: '#EC4899' },
    ];

    let totalWasteRec = 0;
    let totalWasteVer = 0;
    const recyclingBreakdown = streams.map(s => {
      const matched = wasteRows.filter(s.filter);
      const rec = matched.reduce((acc, r) => acc + (parseFloat(r.quantity) || 0), 0);
      const ver = matched.filter(r => r.status === 'Approved').reduce((acc, r) => acc + (parseFloat(r.quantity) || 0), 0);
      const rate = rec > 0 ? Math.round((ver / rec) * 100) : (ver > 0 ? 100 : 0);
      totalWasteRec += rec;
      totalWasteVer += ver;
      return {
        name: s.name,
        recorded: rec,
        verified: ver,
        rate,
        color: s.color,
      };
    });

    const overallRecyclingRate = totalWasteRec > 0
      ? Math.round((totalWasteVer / totalWasteRec) * 100)
      : (totalWasteVer > 0 ? 100 : 0);

    const calcTrend = (cur, prev) => {
      if (prev > 0) {
        const pct = ((cur - prev) / prev) * 100;
        return {
          percentage: Math.abs(parseFloat(pct.toFixed(1))),
          isPositive: pct >= 0,
          label: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`,
        };
      }
      return null;
    };

    return res.status(200).json({
      success: true,
      period,
      filters: { date, month, year },
      stats: {
        totalStudents: {
          value: totalStudents,
          trend: totalStudents > 1 ? calcTrend(totalStudents, totalStudents - 1) : null,
        },
        totalActivities: {
          value: totalActivities,
          lifetime: lifetimeStats[0]?.total_acts || 0,
          trend: calcTrend(totalActivities, prevActivities),
        },
        pendingActivities: {
          value: pendingActivities,
          lifetime: lifetimeStats[0]?.pending_acts || 0,
          trend: null, // As requested: pending does not need growth indicator
        },
        approvedActivities: {
          value: approvedActivities,
          lifetime: lifetimeStats[0]?.approved_acts || 0,
          trend: calcTrend(approvedActivities, prevApproved),
        },
        wasteRecycled: {
          value: wasteRecycledKg,
          unit: 'kg',
          lifetime: Math.round(parseFloat(lifetimeStats[0]?.lifetime_waste || 0)),
          trend: calcTrend(wasteRecycledKg, prevWasteKg),
        },
        treesPlanted: {
          value: treesPlanted,
          unit: 'trees',
          lifetime: Math.round(parseFloat(lifetimeStats[0]?.lifetime_trees || 0)),
          trend: calcTrend(treesPlanted, prevTrees),
        },
        waterConserved: {
          value: waterConservedL,
          unit: 'L',
          lifetime: Math.round(parseFloat(lifetimeStats[0]?.lifetime_water || 0)),
          trend: calcTrend(waterConservedL, prevWaterL),
        },
        energySaved: {
          value: energySavedKwh,
          unit: 'kWh',
          lifetime: Math.round(parseFloat(lifetimeStats[0]?.lifetime_energy || 0)),
          trend: calcTrend(energySavedKwh, prevEnergyKwh),
        },
      },
      recyclingOverview: {
        rate: overallRecyclingRate,
        breakdown: recyclingBreakdown,
      },
    });
  } catch (err) {
    console.error('[Admin Overview Controller Error] getAdminOverview:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not calculate admin overview statistics.',
    });
  }
}

/**
 * GET /api/admin/overview/environmental-impact
 * Aggregated time-series data for the main overview bar chart
 */
export async function getEnvironmentalImpact(req, res) {
  try {
    const {
      metric = 'Waste Recycled',
      period = 'Monthly',
      year = new Date().getFullYear(),
      month = new Date().getMonth() + 1,
    } = req.query;

    const targetYear = parseInt(year, 10) || new Date().getFullYear();
    const targetMonth = parseInt(month, 10) || (new Date().getMonth() + 1);

    // Define unit and SQL expression based on metric
    let unit = 'kg';
    let valExpr = `COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0)`;
    let whereClause = `a.status = 'Approved'`;

    if (metric === 'Waste Recycled') {
      unit = 'kg';
      whereClause += ` AND (a.category_id = 'waste-recycling' OR a.category_name = 'Waste & Recycling')`;
    } else if (metric === 'Trees Planted') {
      unit = 'trees';
      whereClause += ` AND (a.category_id = 'tree-planting' OR a.category_name = 'Tree Planting & Biodiversity')`;
    } else if (metric === 'Water Conserved') {
      unit = 'L';
      whereClause += ` AND (a.unit LIKE '%litre%' OR a.unit LIKE '%L%' OR a.activity_name LIKE '%water%')`;
    } else if (metric === 'Energy Saved') {
      unit = 'kWh';
      whereClause += ` AND (a.unit LIKE '%kWh%' OR a.activity_name LIKE '%light%' OR a.activity_name LIKE '%energy%')`;
    } else if (metric === 'Approved Activities') {
      unit = 'activities';
      valExpr = `COUNT(*)`;
    } else if (metric === 'Estimated CO₂e Avoided') {
      unit = 'kg CO₂e';
      // Documented calculation expression based on category
      valExpr = `COALESCE(SUM(
        CASE
          WHEN (a.category_id = 'waste-recycling' OR a.category_name = 'Waste & Recycling') THEN CAST(a.quantity AS DECIMAL(10,2)) * 1.85
          WHEN (a.category_id = 'tree-planting' OR a.category_name = 'Tree Planting & Biodiversity') THEN CAST(a.quantity AS DECIMAL(10,2)) * 21.77
          WHEN (a.category_id = 'sustainable-transport' OR a.category_name = 'Sustainable Transport') THEN CAST(a.quantity AS DECIMAL(10,2)) * 0.171
          WHEN a.unit LIKE '%kWh%' OR a.activity_name LIKE '%light%' OR a.activity_name LIKE '%energy%' THEN CAST(a.quantity AS DECIMAL(10,2)) * 0.82
          WHEN a.unit LIKE '%litre%' OR a.unit LIKE '%L%' OR a.activity_name LIKE '%water%' THEN CAST(a.quantity AS DECIMAL(10,2)) * 0.000376
          ELSE 0
        END
      ), 0)`;
    }

    let points = [];

    if (period === 'Daily') {
      // Show days in selected month (1 to 28-31)
      const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
      const [rows] = await pool.query(
        `SELECT DAY(a.created_at) as day_num, ${valExpr} as val
         FROM activities a
         WHERE ${whereClause} AND YEAR(a.created_at) = ? AND MONTH(a.created_at) = ?
         GROUP BY DAY(a.created_at)
         ORDER BY day_num ASC`,
        [targetYear, targetMonth]
      );

      const map = new Map(rows.map(r => [r.day_num, parseFloat(r.val) || 0]));
      for (let d = 1; d <= daysInMonth; d++) {
        const val = map.get(d) || 0;
        points.push({
          label: `${d}`,
          date: `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
          value: Math.round(val * 10) / 10,
        });
      }
    } else if (period === 'Yearly') {
      // Show past 5 years
      const startYear = targetYear - 4;
      const [rows] = await pool.query(
        `SELECT YEAR(a.created_at) as yr, ${valExpr} as val
         FROM activities a
         WHERE ${whereClause} AND YEAR(a.created_at) BETWEEN ? AND ?
         GROUP BY YEAR(a.created_at)
         ORDER BY yr ASC`,
        [startYear, targetYear]
      );

      const map = new Map(rows.map(r => [r.yr, parseFloat(r.val) || 0]));
      for (let y = startYear; y <= targetYear; y++) {
        const val = map.get(y) || 0;
        points.push({
          label: `${y}`,
          date: `${y}`,
          value: Math.round(val * 10) / 10,
        });
      }
    } else {
      // Default: Monthly view across the 12 months of targetYear (Jan - Dec)
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const [rows] = await pool.query(
        `SELECT MONTH(a.created_at) as mo, ${valExpr} as val
         FROM activities a
         WHERE ${whereClause} AND YEAR(a.created_at) = ?
         GROUP BY MONTH(a.created_at)
         ORDER BY mo ASC`,
        [targetYear]
      );

      const map = new Map(rows.map(r => [r.mo, parseFloat(r.val) || 0]));
      for (let m = 1; m <= 12; m++) {
        const val = map.get(m) || 0;
        points.push({
          label: monthNames[m - 1],
          date: `${monthNames[m - 1]} ${targetYear}`,
          value: Math.round(val * 10) / 10,
        });
      }
    }

    // Calculate maximum value for chart scaling
    const maxVal = Math.max(...points.map(p => p.value), 10);

    return res.status(200).json({
      success: true,
      metric,
      unit,
      period,
      year: targetYear,
      month: targetMonth,
      maxValue: maxVal,
      data: points,
    });
  } catch (err) {
    console.error('[Admin Overview Controller Error] getEnvironmentalImpact:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not load environmental impact time-series.',
    });
  }
}

/**
 * GET /api/admin/overview/recent-actions
 * Returns the latest actions from the audit log
 */
export async function getRecentAdminActions(req, res) {
  try {
    const limit = parseInt(req.query.limit, 10) || 5;

    const [rows] = await pool.query(`
      SELECT
        l.log_id as id,
        l.action_type as actionType,
        l.target_type as targetType,
        l.target_id as targetId,
        l.description,
        l.created_at as createdAt,
        u.full_name as adminName,
        u.email as adminEmail
      FROM admin_audit_logs l
      LEFT JOIN users u ON l.admin_id = u.user_id
      ORDER BY l.created_at DESC
      LIMIT ?
    `, [limit]);

    // Format relative times
    const now = Date.now();
    const actions = rows.map(r => {
      const created = new Date(r.createdAt).getTime();
      const diffMs = Math.max(0, now - created);
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      let relativeTime = 'Just now';
      if (diffDays > 0) relativeTime = `${diffDays}d ago`;
      else if (diffHours > 0) relativeTime = `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
      else if (diffMins > 0) relativeTime = `${diffMins} min ago`;

      return {
        ...r,
        relativeTime,
      };
    });

    return res.status(200).json({
      success: true,
      actions,
    });
  } catch (err) {
    console.error('[Admin Overview Controller Error] getRecentAdminActions:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch recent admin actions.',
    });
  }
}

/**
 * GET /api/admin/overview/campaign-summary
 * 4 summary cards for Campaign Performance on the Overview page
 */
export async function getCampaignSummary(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) as totalCampaigns,
        SUM(CASE WHEN status = 'Upcoming' THEN 1 ELSE 0 END) as upcoming,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM campaigns
    `);

    const summary = rows[0] || {
      totalCampaigns: 0,
      upcoming: 0,
      active: 0,
      completed: 0,
      cancelled: 0,
    };

    return res.status(200).json({
      success: true,
      summary: {
        totalCampaigns: summary.totalCampaigns || 0,
        upcoming: summary.upcoming || 0,
        active: summary.active || 0,
        completed: summary.completed || 0,
      },
    });
  } catch (err) {
    console.error('[Admin Overview Controller Error] getCampaignSummary:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not load campaign overview summary.',
    });
  }
}
