import { pool } from '../config/db.js';
import {
  STANDARD_ACTIVITY_CATEGORIES,
  getStudentActivityAndWasteDistribution,
} from '../services/environmentalImpactService.js';

const SHORT_CATEGORY_LABELS = {
  'waste-recycling': 'Waste',
  'tree-planting': 'Trees',
  'sustainable-transport': 'Transport',
  'energy-water': 'Energy & Water',
  'community-awareness': 'Community',
};

const MONTH_INDEX = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

/**
 * Safely parse activity_date strings stored in MySQL ('YYYY-MM-DD', '02 Nov 2026', etc.)
 * with fallback to created_at timestamp.
 */
function parseActivityDate(activityDateStr, fallbackTimestamp) {
  if (activityDateStr && typeof activityDateStr === 'string') {
    const trimmed = activityDateStr.trim();
    // YYYY-MM-DD
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]) - 1;
      const d = Number(isoMatch[3]);
      const parsed = new Date(Date.UTC(y, m, d));
      if (!isNaN(parsed.getTime())) return parsed;
    }
    // DD MMM YYYY (e.g. '02 Nov 2026')
    const dmyMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
    if (dmyMatch) {
      const d = Number(dmyMatch[1]);
      const mKey = dmyMatch[2].slice(0, 3).toLowerCase();
      const y = Number(dmyMatch[3]);
      if (MONTH_INDEX[mKey] !== undefined) {
        const parsed = new Date(Date.UTC(y, MONTH_INDEX[mKey], d));
        if (!isNaN(parsed.getTime())) return parsed;
      }
    }
    const nativeDate = new Date(trimmed);
    if (!isNaN(nativeDate.getTime())) return nativeDate;
  }

  if (fallbackTimestamp) {
    const fb = new Date(fallbackTimestamp);
    if (!isNaN(fb.getTime())) return fb;
  }
  return null;
}

function formatIsoDateUTC(date) {
  return date.toISOString().slice(0, 10);
}

function formatReadableDateUTC(date) {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatPctNumber(val) {
  if (val === null || val === undefined || isNaN(val)) return null;
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded.toFixed(1)}`;
}

/**
 * Compute zero-safe percentage comparison using exact formula:
 * ((other - yours) / yours) * 100
 */
export function buildMetricComparison(currentValue, selectedValue, selectedName, unitPlural = 'approved activities', unitSingular = 'approved activity') {
  const yours = Number(currentValue) || 0;
  const theirs = Number(selectedValue) || 0;
  const firstName = (selectedName || 'Selected student').trim();

  if (yours === 0 && theirs === 0) {
    return {
      currentValue: 0,
      selectedValue: 0,
      difference: 0,
      percentageDifference: 0,
      status: 'both_zero',
      winner: 'tie',
      headline: `Both you and ${firstName} have 0 ${unitPlural}.`,
      shortBadge: 'Equal (0)',
    };
  }

  if (yours === 0 && theirs > 0) {
    const noun = theirs === 1 ? unitSingular : unitPlural;
    return {
      currentValue: 0,
      selectedValue: theirs,
      difference: theirs,
      percentageDifference: null,
      status: 'baseline_zero',
      winner: 'selected',
      headline: `${firstName} has ${theirs} ${noun}. Percentage comparison is unavailable because your baseline is zero.`,
      shortBadge: 'Baseline is 0',
    };
  }

  if (yours === theirs) {
    return {
      currentValue: yours,
      selectedValue: theirs,
      difference: 0,
      percentageDifference: 0,
      status: 'equal',
      winner: 'tie',
      headline: `You and ${firstName} are tied with ${yours} ${yours === 1 ? unitSingular : unitPlural}.`,
      shortBadge: 'Equal (0%)',
    };
  }

  const rawPct = ((theirs - yours) / yours) * 100;
  const roundedSignedPct = Math.round(rawPct * 10) / 10;

  if (theirs > yours) {
    const absText = formatPctNumber(roundedSignedPct);
    return {
      currentValue: yours,
      selectedValue: theirs,
      difference: theirs - yours,
      percentageDifference: roundedSignedPct,
      status: 'higher',
      winner: 'selected',
      headline: `${firstName} has submitted ${absText}% more ${unitPlural} than you.`,
      shortBadge: `+${absText}%`,
    };
  }

  const lowerByPct = Math.round(((yours - theirs) / yours) * 1000) / 10;
  const absLowerText = formatPctNumber(lowerByPct);
  return {
    currentValue: yours,
    selectedValue: theirs,
    difference: theirs - yours,
    percentageDifference: roundedSignedPct,
    lowerByPercentage: lowerByPct,
    status: 'lower',
    winner: 'current',
    headline: `${firstName} has submitted ${absLowerText}% fewer ${unitPlural} than you.`,
    shortBadge: `-${absLowerText}%`,
  };
}

/**
 * Fetch safe verified metrics for a single student ID
 */
async function getVerifiedStudentMetrics(studentId, connection = pool) {
  const [userRows] = await connection.query(`
    SELECT
      user_id,
      full_name,
      college,
      COALESCE(NULLIF(TRIM(department), ''), college, 'Campus Member') AS department,
      role,
      created_at
    FROM users
    WHERE user_id = ? AND LOWER(COALESCE(role, 'student')) = 'student'
    LIMIT 1
  `, [studentId]);

  if (userRows.length === 0) return null;
  const student = userRows[0];

  const [pointsRows] = await connection.query(`
    SELECT CAST(COALESCE(SUM(points_delta), 0) AS SIGNED) AS total_eco_points
    FROM points_transactions
    WHERE user_id = ?
  `, [studentId]);

  const [actPointsRows] = await connection.query(`
    SELECT CAST(COALESCE(SUM(points_awarded), 0) AS SIGNED) AS approved_activity_points
    FROM activities
    WHERE user_id = ? AND status = 'Approved'
  `, [studentId]);

  const [campRows] = await connection.query(`
    SELECT COUNT(DISTINCT campaign_id) AS campaigns_participated
    FROM campaign_participants
    WHERE user_id = ? AND status != 'Cancelled'
  `, [studentId]);

  const [reportCountRows] = await connection.query(`
    SELECT COUNT(*) AS environmental_issues_reported
    FROM reports
    WHERE user_id = ?
  `, [studentId]);

  const distribution = await getStudentActivityAndWasteDistribution(studentId, connection, {
    alwaysIncludeMetal: true,
  });

  const categoryCounts = {};
  for (const c of distribution.activityDistribution) {
    categoryCounts[c.categoryId] = c.count;
  }

  return {
    userId: student.user_id,
    fullName: student.full_name,
    department: student.department,
    college: student.college,
    memberSince: student.created_at,
    approvedActivities: distribution.totalApprovedActivities,
    totalEcoPoints: Number(pointsRows[0]?.total_eco_points || 0),
    approvedActivityPoints: Number(actPointsRows[0]?.approved_activity_points || 0),
    campaignsParticipated: Number(campRows[0]?.campaigns_participated || 0),
    environmentalIssuesReported: Number(reportCountRows[0]?.environmental_issues_reported || 0),
    activityDistribution: distribution.activityDistribution,
    totalApprovedWasteKg: distribution.totalApprovedWasteKg,
    wasteSegregation: distribution.wasteSegregation,
    categoryCounts,
  };
}

/**
 * Build weekly or monthly activity trend series for two students within a clear date range
 */
async function buildActivityProgressTimeline(currentUserId, targetUserId, options = {}, connection = pool) {
  const granularity = String(options.granularity || 'monthly').toLowerCase() === 'weekly' ? 'weekly' : 'monthly';
  const rawPeriod = String(options.period || (granularity === 'weekly' ? '8weeks' : '6months')).toLowerCase();

  const [rows] = await connection.query(`
    SELECT
      user_id,
      activity_date,
      created_at,
      reviewed_at
    FROM activities
    WHERE user_id IN (?, ?)
      AND status = 'Approved'
    ORDER BY created_at ASC
  `, [currentUserId, targetUserId]);

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  let rangeStart;
  let rangeEnd = todayUTC;

  if (options.startDate && options.endDate) {
    const parsedStart = parseActivityDate(options.startDate);
    const parsedEnd = parseActivityDate(options.endDate);
    if (parsedStart && parsedEnd && parsedStart <= parsedEnd) {
      rangeStart = parsedStart;
      rangeEnd = parsedEnd;
    }
  }

  const buckets = [];

  if (granularity === 'weekly') {
    const weeksCount = rawPeriod === '12weeks' ? 12 : (rawPeriod === '4weeks' ? 4 : 8);
    if (!rangeStart) {
      // Align week end to todayUTC and go back N weeks (Monday-based or 7-day rolling windows)
      const dayOfWeek = (rangeEnd.getUTCDay() + 6) % 7; // Mon=0..Sun=6
      const currentWeekStart = new Date(Date.UTC(
        rangeEnd.getUTCFullYear(),
        rangeEnd.getUTCMonth(),
        rangeEnd.getUTCDate() - dayOfWeek
      ));
      rangeStart = new Date(Date.UTC(
        currentWeekStart.getUTCFullYear(),
        currentWeekStart.getUTCMonth(),
        currentWeekStart.getUTCDate() - (weeksCount - 1) * 7
      ));
    }

    let cursor = new Date(rangeStart.getTime());
    let safety = 0;
    while (cursor <= rangeEnd && safety < 54) {
      const wStart = new Date(cursor.getTime());
      const wEnd = new Date(Date.UTC(wStart.getUTCFullYear(), wStart.getUTCMonth(), wStart.getUTCDate() + 6));
      const clippedEnd = wEnd > rangeEnd ? rangeEnd : wEnd;
      const label = wStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
      const endLabel = clippedEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });

      buckets.push({
        key: formatIsoDateUTC(wStart),
        label,
        fullRangeLabel: `${label} – ${endLabel}`,
        startMs: wStart.getTime(),
        endMs: clippedEnd.getTime() + 86399999,
        currentCount: 0,
        selectedCount: 0,
      });

      cursor = new Date(Date.UTC(wStart.getUTCFullYear(), wStart.getUTCMonth(), wStart.getUTCDate() + 7));
      safety++;
    }
  } else {
    const monthsCount = rawPeriod === '12months' ? 12 : (rawPeriod === '3months' ? 3 : 6);
    if (!rangeStart) {
      rangeStart = new Date(Date.UTC(rangeEnd.getUTCFullYear(), rangeEnd.getUTCMonth() - (monthsCount - 1), 1));
    } else {
      rangeStart = new Date(Date.UTC(rangeStart.getUTCFullYear(), rangeStart.getUTCMonth(), 1));
    }

    let cursorYear = rangeStart.getUTCFullYear();
    let cursorMonth = rangeStart.getUTCMonth();
    const endYear = rangeEnd.getUTCFullYear();
    const endMonth = rangeEnd.getUTCMonth();
    let safety = 0;

    while ((cursorYear < endYear || (cursorYear === endYear && cursorMonth <= endMonth)) && safety < 24) {
      const mStart = new Date(Date.UTC(cursorYear, cursorMonth, 1));
      const mEnd = new Date(Date.UTC(cursorYear, cursorMonth + 1, 0));
      const key = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}`;
      const label = mStart.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
      const fullLabel = mStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

      buckets.push({
        key,
        label,
        fullRangeLabel: fullLabel,
        startMs: mStart.getTime(),
        endMs: mEnd.getTime() + 86399999,
        currentCount: 0,
        selectedCount: 0,
      });

      cursorMonth++;
      if (cursorMonth > 11) {
        cursorMonth = 0;
        cursorYear++;
      }
      safety++;
    }
  }

  for (const row of rows) {
    const actDate = parseActivityDate(row.activity_date, row.created_at);
    if (!actDate) continue;
    const ms = actDate.getTime();
    for (const b of buckets) {
      if (ms >= b.startMs && ms <= b.endMs) {
        if (Number(row.user_id) === Number(currentUserId)) {
          b.currentCount += 1;
        } else if (Number(row.user_id) === Number(targetUserId)) {
          b.selectedCount += 1;
        }
        break;
      }
    }
  }

  return {
    dateRange: {
      startDate: formatIsoDateUTC(rangeStart),
      endDate: formatIsoDateUTC(rangeEnd),
      label: `${formatReadableDateUTC(rangeStart)} – ${formatReadableDateUTC(rangeEnd)}`,
      granularity,
      period: rawPeriod,
    },
    series: buckets.map(({ key, label, fullRangeLabel, currentCount, selectedCount }) => ({
      key,
      label,
      fullRangeLabel,
      currentCount,
      selectedCount,
    })),
  };
}

/**
 * GET /api/community/students
 * Authenticated endpoint listing other students' public verified sustainability summaries.
 * Strictly excludes administrators, private user details (email, password, USN, reports text), and self.
 */
export async function listCommunityStudents(req, res) {
  try {
    const currentUserId = req.session.user.userId;
    const search = (req.query.search || '').trim();
    const department = (req.query.department || '').trim();
    const sort = String(req.query.sort || 'most_points').toLowerCase();

    const whereClauses = [
      "LOWER(COALESCE(u.role, 'student')) = 'student'",
      'u.user_id != ?',
    ];
    const params = [currentUserId];

    if (search) {
      whereClauses.push('u.full_name LIKE ?');
      params.push(`%${search}%`);
    }

    if (department && department !== 'All' && department !== 'All Departments') {
      whereClauses.push("(u.department = ? OR u.college = ?)");
      params.push(department, department);
    }

    let orderBy = 'total_eco_points DESC, approved_activities DESC, u.full_name ASC';
    if (sort === 'most_activities') {
      orderBy = 'approved_activities DESC, total_eco_points DESC, u.full_name ASC';
    } else if (sort === 'name_asc') {
      orderBy = 'u.full_name ASC, total_eco_points DESC';
    } else if (sort === 'campaigns') {
      orderBy = 'campaigns_participated DESC, approved_activities DESC, total_eco_points DESC';
    }

    const query = `
      SELECT
        u.user_id,
        u.full_name,
        u.college,
        COALESCE(NULLIF(TRIM(u.department), ''), u.college, 'Campus Member') AS department,
        CAST(COALESCE(act.approved_count, 0) AS SIGNED) AS approved_activities,
        CAST(COALESCE(pt.total_points, 0) AS SIGNED) AS total_eco_points,
        CAST(COALESCE(cp.campaigns_count, 0) AS SIGNED) AS campaigns_participated
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) AS approved_count
        FROM activities
        WHERE status = 'Approved'
        GROUP BY user_id
      ) act ON u.user_id = act.user_id
      LEFT JOIN (
        SELECT user_id, SUM(points_delta) AS total_points
        FROM points_transactions
        GROUP BY user_id
      ) pt ON u.user_id = pt.user_id
      LEFT JOIN (
        SELECT user_id, COUNT(DISTINCT campaign_id) AS campaigns_count
        FROM campaign_participants
        WHERE status != 'Cancelled'
        GROUP BY user_id
      ) cp ON u.user_id = cp.user_id
      WHERE ${whereClauses.join(' AND ')}
      ORDER BY ${orderBy}
    `;

    const [rows] = await pool.query(query, params);

    const [deptRows] = await pool.query(`
      SELECT DISTINCT COALESCE(NULLIF(TRIM(department), ''), college) AS dept_name
      FROM users
      WHERE LOWER(COALESCE(role, 'student')) = 'student'
        AND ((department IS NOT NULL AND TRIM(department) != '') OR (college IS NOT NULL AND TRIM(college) != ''))
      ORDER BY dept_name ASC
    `);

    const currentUserSummary = await getVerifiedStudentMetrics(currentUserId, pool);

    return res.status(200).json({
      success: true,
      students: rows.map((r) => ({
        userId: r.user_id,
        fullName: r.full_name,
        department: r.department,
        college: r.college,
        approvedActivities: Number(r.approved_activities) || 0,
        totalEcoPoints: Number(r.total_eco_points) || 0,
        campaignsParticipated: Number(r.campaigns_participated) || 0,
      })),
      departments: deptRows.map((d) => d.dept_name).filter(Boolean),
      currentUserSummary: currentUserSummary ? {
        userId: currentUserSummary.userId,
        fullName: currentUserSummary.fullName,
        department: currentUserSummary.department,
        approvedActivities: currentUserSummary.approvedActivities,
        totalEcoPoints: currentUserSummary.totalEcoPoints,
        campaignsParticipated: currentUserSummary.campaignsParticipated,
        environmentalIssuesReported: currentUserSummary.environmentalIssuesReported,
      } : null,
    });
  } catch (err) {
    console.error('[Community Impact Error] listCommunityStudents:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not load community student contributions.',
    });
  }
}

/**
 * GET /api/community/students/:studentId
 * Returns safe, approved-only contribution profile & charts for another student.
 */
export async function getStudentContributionProfile(req, res) {
  try {
    const currentUserId = req.session.user.userId;
    const targetId = Number(req.params.studentId);

    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid student identifier.',
      });
    }

    if (targetId === Number(currentUserId)) {
      return res.status(400).json({
        success: false,
        error: 'Please select another student to explore their community contribution profile.',
      });
    }

    const metrics = await getVerifiedStudentMetrics(targetId, pool);
    if (!metrics) {
      return res.status(404).json({
        success: false,
        error: 'Student contribution profile not found.',
      });
    }

    // Approved activities history ONLY — never Pending, Rejected, Flagged, or private notes
    const [historyRows] = await pool.query(`
      SELECT
        activity_id,
        activity_name,
        category_id,
        category_name,
        activity_date,
        quantity,
        unit,
        waste_category,
        waste_activity_type,
        status,
        points_awarded,
        reviewed_at,
        created_at
      FROM activities
      WHERE user_id = ? AND status = 'Approved'
      ORDER BY COALESCE(reviewed_at, created_at) DESC, activity_id DESC
    `, [targetId]);

    return res.status(200).json({
      success: true,
      profile: {
        userId: metrics.userId,
        fullName: metrics.fullName,
        department: metrics.department,
        college: metrics.college,
        memberSince: metrics.memberSince,
        stats: {
          totalApprovedActivities: metrics.approvedActivities,
          totalEcoPoints: metrics.totalEcoPoints,
          approvedActivityPoints: metrics.approvedActivityPoints,
          campaignsParticipated: metrics.campaignsParticipated,
          environmentalIssuesReported: metrics.environmentalIssuesReported,
          wasteAndRecyclingCount: metrics.categoryCounts['waste-recycling'] || 0,
          treePlantingCount: metrics.categoryCounts['tree-planting'] || 0,
          sustainableTransportCount: metrics.categoryCounts['sustainable-transport'] || 0,
          energyAndWaterCount: metrics.categoryCounts['energy-water'] || 0,
          communityAndAwarenessCount: metrics.categoryCounts['community-awareness'] || 0,
        },
        activityDistribution: metrics.activityDistribution,
        totalApprovedWasteKg: metrics.totalApprovedWasteKg,
        wasteSegregation: metrics.wasteSegregation,
        approvedHistory: historyRows.map((a) => ({
          activityId: a.activity_id,
          activityName: a.activity_name,
          categoryId: a.category_id,
          categoryName: a.category_name,
          submissionDate: a.activity_date || (a.created_at ? formatIsoDateUTC(new Date(a.created_at)) : ''),
          status: a.status,
          quantity: a.quantity,
          unit: a.unit,
          wasteCategory: a.waste_category,
          wasteActivityType: a.waste_activity_type,
          pointsAwarded: Number(a.points_awarded) || 0,
          approvedAt: a.reviewed_at || a.created_at,
        })),
      },
    });
  } catch (err) {
    console.error('[Community Impact Error] getStudentContributionProfile:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not load student contribution profile.',
    });
  }
}

/**
 * GET /api/community/compare/:studentId
 * Compares authenticated student (from session) with selected student across approved activities,
 * Eco Points, categories, campaigns, and weekly/monthly trends.
 */
export async function compareStudentContributions(req, res) {
  try {
    const currentUserId = req.session.user.userId;
    const targetId = Number(req.params.studentId);

    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid student identifier.',
      });
    }

    if (targetId === Number(currentUserId)) {
      return res.status(400).json({
        success: false,
        error: 'Cannot compare your contributions with yourself. Please select another student.',
      });
    }

    const [currentMetrics, selectedMetrics] = await Promise.all([
      getVerifiedStudentMetrics(currentUserId, pool),
      getVerifiedStudentMetrics(targetId, pool),
    ]);

    if (!selectedMetrics) {
      return res.status(404).json({
        success: false,
        error: 'Selected student profile not found.',
      });
    }

    if (!currentMetrics) {
      return res.status(403).json({
        success: false,
        error: 'Student comparison is available for authenticated student accounts.',
      });
    }

    const activitiesComparison = buildMetricComparison(
      currentMetrics.approvedActivities,
      selectedMetrics.approvedActivities,
      selectedMetrics.fullName,
      'approved activities',
      'approved activity'
    );

    const pointsComparison = buildMetricComparison(
      currentMetrics.totalEcoPoints,
      selectedMetrics.totalEcoPoints,
      selectedMetrics.fullName,
      'Eco Points',
      'Eco Point'
    );

    const campaignsComparison = buildMetricComparison(
      currentMetrics.campaignsParticipated,
      selectedMetrics.campaignsParticipated,
      selectedMetrics.fullName,
      'campaigns participated in',
      'campaign'
    );

    const categoryComparison = STANDARD_ACTIVITY_CATEGORIES.map((cat) => {
      const yours = currentMetrics.categoryCounts[cat.id] || 0;
      const theirs = selectedMetrics.categoryCounts[cat.id] || 0;
      let winner = 'tie';
      if (yours > theirs) winner = 'current';
      else if (theirs > yours) winner = 'selected';

      return {
        categoryId: cat.id,
        category: cat.name,
        shortLabel: SHORT_CATEGORY_LABELS[cat.id] || cat.name,
        color: cat.color,
        currentCount: yours,
        selectedCount: theirs,
        difference: theirs - yours,
        winner,
      };
    });

    const totalCombined = currentMetrics.approvedActivities + selectedMetrics.approvedActivities;
    const currentSharePct = totalCombined > 0
      ? Math.round((currentMetrics.approvedActivities / totalCombined) * 1000) / 10
      : 0;
    const selectedSharePct = totalCombined > 0
      ? Math.round((selectedMetrics.approvedActivities / totalCombined) * 1000) / 10
      : 0;

    const timeline = await buildActivityProgressTimeline(currentUserId, targetId, {
      granularity: req.query.granularity || req.query.range || 'monthly',
      period: req.query.period,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    }, pool);

    return res.status(200).json({
      success: true,
      currentStudent: {
        userId: currentMetrics.userId,
        fullName: currentMetrics.fullName,
        department: currentMetrics.department,
        approvedActivities: currentMetrics.approvedActivities,
        totalEcoPoints: currentMetrics.totalEcoPoints,
        campaignsParticipated: currentMetrics.campaignsParticipated,
        environmentalIssuesReported: currentMetrics.environmentalIssuesReported,
        categoryCounts: currentMetrics.categoryCounts,
      },
      selectedStudent: {
        userId: selectedMetrics.userId,
        fullName: selectedMetrics.fullName,
        department: selectedMetrics.department,
        approvedActivities: selectedMetrics.approvedActivities,
        totalEcoPoints: selectedMetrics.totalEcoPoints,
        campaignsParticipated: selectedMetrics.campaignsParticipated,
        environmentalIssuesReported: selectedMetrics.environmentalIssuesReported,
        categoryCounts: selectedMetrics.categoryCounts,
      },
      comparison: {
        activities: activitiesComparison,
        points: pointsComparison,
        campaigns: campaignsComparison,
        categoryComparison,
        overallContribution: {
          totalCombined,
          currentCount: currentMetrics.approvedActivities,
          selectedCount: selectedMetrics.approvedActivities,
          currentSharePct,
          selectedSharePct,
        },
        progressTimeline: timeline,
      },
    });
  } catch (err) {
    console.error('[Community Impact Error] compareStudentContributions:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not compare student contributions.',
    });
  }
}
