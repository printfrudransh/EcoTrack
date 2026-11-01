import { pool } from '../config/db.js';

/**
 * Helper to build common SQL filter WHERE clauses
 */
function buildCommonFilters(query) {
  const { startDate, endDate, department, campaignId } = query;
  const conditions = [];
  const params = [];

  if (startDate) {
    conditions.push(`DATE(a.created_at) >= ?`);
    params.push(startDate);
  }
  if (endDate) {
    conditions.push(`DATE(a.created_at) <= ?`);
    params.push(endDate);
  }
  if (department && department !== 'All') {
    conditions.push(`u.department = ?`);
    params.push(department);
  }
  if (campaignId && campaignId !== 'All') {
    conditions.push(`a.campaign_id = ?`);
    params.push(campaignId);
  }

  const whereClause = conditions.length > 0 ? ` AND ${conditions.join(' AND ')}` : '';
  return { whereClause, params };
}

// =========================================================================
// 1. WASTE & RECYCLING ANALYTICS
// =========================================================================
export async function getWasteAnalytics(req, res) {
  try {
    const { whereClause, params } = buildCommonFilters(req.query);

    // Summary KPIs:
    // Total waste recorded across all waste-recycling activities (pending + approved)
    const [recordedRows] = await pool.query(`
      SELECT
        COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as totalRecorded,
        COUNT(*) as totalActivities
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.category_id = 'waste-recycling' ${whereClause}
    `, params);

    // Total waste verified recycled (approved only)
    const [recycledRows] = await pool.query(`
      SELECT
        COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as totalRecycled,
        COUNT(*) as approvedActivities
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.category_id = 'waste-recycling' AND a.status = 'Approved' ${whereClause}
    `, params);

    // Pending waste activities
    const [pendingRows] = await pool.query(`
      SELECT COUNT(*) as pendingActivities
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.category_id = 'waste-recycling' AND a.status IN ('Pending', 'Under Review') ${whereClause}
    `, params);

    const totalRecordedKg = parseFloat(recordedRows[0]?.totalRecorded || 0);
    const totalRecycledKg = parseFloat(recycledRows[0]?.totalRecycled || 0);
    const pendingActivities = pendingRows[0]?.pendingActivities || 0;
    const approvedActivities = recycledRows[0]?.approvedActivities || 0;

    const overallRecyclingRate = totalRecordedKg > 0
      ? Math.min(100, Math.round((totalRecycledKg / totalRecordedKg) * 100))
      : null;

    // Waste Categories: Plastic, Paper, Glass, Metal, E-waste, Organic Waste
    const wasteCategories = [
      { key: 'plastic', label: 'Plastic', keywords: ['plastic', 'pet', 'poly'] },
      { key: 'paper', label: 'Paper', keywords: ['paper', 'cardboard', 'carton', 'book'] },
      { key: 'glass', label: 'Glass', keywords: ['glass', 'bottle'] },
      { key: 'metal', label: 'Metal', keywords: ['metal', 'aluminium', 'can', 'tin'] },
      { key: 'e-waste', label: 'E-waste', keywords: ['e-waste', 'electronic', 'peripheral', 'cable'] },
      { key: 'organic', label: 'Organic Waste', keywords: ['organic', 'compost', 'food', 'garden', 'leaf'] },
    ];

    // Fetch all waste activities for breakdown
    const [allWasteActivities] = await pool.query(`
      SELECT a.activity_name, a.statement, a.quantity, a.status, a.created_at, u.department
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.category_id = 'waste-recycling' ${whereClause}
    `, params);

    const categoryBreakdown = wasteCategories.map(cat => {
      const matchActs = allWasteActivities.filter(a => {
        const text = `${a.activity_name} ${a.statement}`.toLowerCase();
        return cat.keywords.some(kw => text.includes(kw));
      });

      const recorded = matchActs.reduce((sum, a) => sum + (parseFloat(a.quantity) || 0), 0);
      const recycled = matchActs.filter(a => a.status === 'Approved').reduce((sum, a) => sum + (parseFloat(a.quantity) || 0), 0);
      const remaining = Math.max(0, recorded - recycled);
      const rate = recorded > 0 ? Math.min(100, Math.round((recycled / recorded) * 100)) : null;
      const appCount = matchActs.filter(a => a.status === 'Approved').length;

      return {
        key: cat.key,
        category: cat.label,
        recorded: Math.round(recorded * 10) / 10,
        recycled: Math.round(recycled * 10) / 10,
        remaining: Math.round(remaining * 10) / 10,
        rate,
        approvedActivities: appCount,
        unit: 'kg',
      };
    });

    // Waste recycled over time (Monthly)
    const [timeRows] = await pool.query(`
      SELECT
        DATE_FORMAT(a.created_at, '%b %Y') as monthLabel,
        COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as recycledKg
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.category_id = 'waste-recycling' AND a.status = 'Approved' ${whereClause}
      GROUP BY DATE_FORMAT(a.created_at, '%Y-%m'), DATE_FORMAT(a.created_at, '%b %Y')
      ORDER BY DATE_FORMAT(a.created_at, '%Y-%m') ASC
      LIMIT 12
    `, params);

    // Department-wise recycling
    const [deptRows] = await pool.query(`
      SELECT
        COALESCE(u.department, 'General Campus') as department,
        COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as recycledKg
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.category_id = 'waste-recycling' AND a.status = 'Approved' ${whereClause}
      GROUP BY u.department
      ORDER BY recycledKg DESC
    `, params);

    // Campaign-wise recycling
    const [campRows] = await pool.query(`
      SELECT
        COALESCE(c.title, 'Independent Campus Recycling') as campaignName,
        COALESCE(SUM(CAST(a.quantity AS DECIMAL(10,2))), 0) as recycledKg
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      LEFT JOIN campaigns c ON a.campaign_id = c.campaign_id
      WHERE a.category_id = 'waste-recycling' AND a.status = 'Approved' ${whereClause}
      GROUP BY c.title
      ORDER BY recycledKg DESC
    `, params);

    return res.status(200).json({
      success: true,
      kpis: {
        totalRecordedKg: Math.round(totalRecordedKg * 10) / 10,
        totalRecycledKg: Math.round(totalRecycledKg * 10) / 10,
        pendingActivities,
        approvedActivities,
        overallRecyclingRate,
      },
      categoryBreakdown,
      recycledOverTime: timeRows.map(r => ({ label: r.monthLabel, value: Math.round(parseFloat(r.recycledKg) * 10) / 10 })),
      categoryDistribution: categoryBreakdown.map(c => ({ label: c.category, value: c.recycled, unit: 'kg' })),
      departmentComparison: deptRows.map(r => ({ label: r.department, value: Math.round(parseFloat(r.recycledKg) * 10) / 10 })),
      campaignComparison: campRows.map(r => ({ label: r.campaignName, value: Math.round(parseFloat(r.recycledKg) * 10) / 10 })),
    });
  } catch (err) {
    console.error('[Analytics Error] getWasteAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load waste & recycling analytics.' });
  }
}

// =========================================================================
// 2. CARBON IMPACT ANALYTICS
// =========================================================================
export async function getCarbonAnalytics(req, res) {
  try {
    const { whereClause, params } = buildCommonFilters(req.query);

    // Fetch approved activities with carbon factor inputs
    const [rows] = await pool.query(`
      SELECT
        a.activity_id,
        a.category_id,
        a.category_name,
        a.activity_name,
        a.quantity,
        a.unit,
        a.created_at,
        u.department,
        c.title as campaignName
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      LEFT JOIN campaigns c ON a.campaign_id = c.campaign_id
      WHERE a.status = 'Approved' ${whereClause}
    `, params);

    // Documented emission calculation function
    function calcCarbonCo2e(act) {
      const q = parseFloat(act.quantity) || 0;
      if (q <= 0) return 0;

      if (act.category_id === 'tree-planting') {
        return q * 21.77; // 21.77 kg CO2e / tree / yr
      }
      if (act.category_id === 'waste-recycling') {
        const text = `${act.activity_name} ${act.unit}`.toLowerCase();
        if (text.includes('metal') || text.includes('aluminium')) return q * 9.13;
        if (text.includes('plastic')) return q * 1.53;
        if (text.includes('paper')) return q * 1.37;
        if (text.includes('glass')) return q * 0.31;
        if (text.includes('organic') || text.includes('compost')) return q * 0.52;
        return q * 1.85; // general recycling
      }
      if (act.category_id === 'sustainable-transport') {
        return q * 0.171; // 0.171 kg CO2e / km vs passenger vehicle
      }
      if (act.unit?.includes('kWh') || act.activity_name?.toLowerCase().includes('light')) {
        return q * 0.82; // 0.82 kg CO2e / kWh
      }
      if (act.unit?.includes('litre') || act.activity_name?.toLowerCase().includes('water')) {
        return q * 0.000376; // 0.000376 kg CO2e / L
      }
      return 0;
    }

    let totalCo2e = 0;
    let monthlyCo2e = 0;
    let yearlyCo2e = 0;
    let contributingCount = 0;

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // Category aggregations
    const catMap = new Map();
    const timeMap = new Map();
    const campMap = new Map();

    for (const act of rows) {
      const co2e = calcCarbonCo2e(act);
      if (co2e > 0) {
        totalCo2e += co2e;
        contributingCount++;

        const d = new Date(act.created_at);
        if (d.getFullYear() === currentYear) {
          yearlyCo2e += co2e;
          if (d.getMonth() + 1 === currentMonth) {
            monthlyCo2e += co2e;
          }
        }

        // Category breakdown
        const cat = act.category_name || 'Other';
        catMap.set(cat, (catMap.get(cat) || 0) + co2e);

        // Time series (month)
        const moKey = `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
        timeMap.set(moKey, (timeMap.get(moKey) || 0) + co2e);

        // Campaign comparison
        const camp = act.campaignName || 'General Campus Initiatives';
        campMap.set(camp, (campMap.get(camp) || 0) + co2e);
      }
    }

    // Documented emission factors methodology metadata
    const methodology = [
      {
        activityType: 'Tree Planting & Urban Forestry',
        factorValue: '21.77',
        unit: 'kg CO₂e / tree / year',
        source: 'US Forest Service Urban Forest Carbon Model & IPCC AFOLU Guidelines',
        assumptions: 'Average annual carbon sequestration rate for healthy native saplings across a 10-year growth horizon.',
        method: 'Multiply verified native tree count by annual sequestration constant.',
        lastUpdated: '2026-01-15'
      },
      {
        activityType: 'Recycling – Mixed Waste',
        factorValue: '1.85',
        unit: 'kg CO₂e / kg recycled',
        source: 'US EPA Waste Reduction Model (WARM) v15',
        assumptions: 'Avoids landfill methane generation and displaces primary manufacturing energy.',
        method: 'Multiply verified waste quantity (kg) by WARM displacement factor.',
        lastUpdated: '2026-01-15'
      },
      {
        activityType: 'Recycling – Metal & Aluminium',
        factorValue: '9.13',
        unit: 'kg CO₂e / kg recycled',
        source: 'International Aluminium Institute (IAI) & DEFRA 2023',
        assumptions: 'Secondary remelting requires ~95% less electrical energy than virgin bauxite smelting.',
        method: 'Weight of recycled aluminium (kg) multiplied by metallurgical delta.',
        lastUpdated: '2026-01-15'
      },
      {
        activityType: 'Recycling – Rigid & Film Plastics',
        factorValue: '1.53',
        unit: 'kg CO₂e / kg recycled',
        source: 'Association of Plastic Recyclers & DEFRA 2023',
        assumptions: 'Displaces virgin petroleum-derived polymer synthesis with closed-loop reprocessing.',
        method: 'Net mechanical recycling credit minus extrusion energy.',
        lastUpdated: '2026-01-15'
      },
      {
        activityType: 'Sustainable Transport (Cycling / Walking)',
        factorValue: '0.171',
        unit: 'kg CO₂e / km avoided',
        source: 'UK DEFRA GHG Conversion Factors – Average Passenger Car',
        assumptions: 'Direct displacement of single-occupancy petrol/diesel car commuter trip.',
        method: 'Verified GPS / log distance (km) multiplied by tailpipe emission coefficient.',
        lastUpdated: '2026-01-15'
      },
      {
        activityType: 'Energy Conservation (Grid Electricity)',
        factorValue: '0.82',
        unit: 'kg CO₂e / kWh saved',
        source: 'Central Electricity Authority (CEA) CO₂ Baseline Database Version 19',
        assumptions: 'Displaces regional grid thermal power generation mix at campus distribution level.',
        method: 'Verified kilowatt-hours (kWh) conserved multiplied by CEA combined margin.',
        lastUpdated: '2026-01-15'
      },
      {
        activityType: 'Water Conservation',
        factorValue: '0.000376',
        unit: 'kg CO₂e / litre conserved',
        source: 'Water UK & UK Environment Agency Municipal Pumping Benchmark',
        assumptions: 'Accounts for municipal water intake, filtration, pressurization, and wastewater treatment.',
        method: 'Verified litres conserved multiplied by volumetric municipal pumping intensity.',
        lastUpdated: '2026-01-15'
      }
    ];

    return res.status(200).json({
      success: true,
      kpis: {
        totalCo2eAvoidedKg: Math.round(totalCo2e * 10) / 10,
        monthlyCo2eAvoidedKg: Math.round(monthlyCo2e * 10) / 10,
        yearlyCo2eAvoidedKg: Math.round(yearlyCo2e * 10) / 10,
        contributingActivities: contributingCount,
      },
      co2eOverTime: Array.from(timeMap.entries()).map(([label, value]) => ({ label, value: Math.round(value * 10) / 10 })),
      categoryWiseCo2e: Array.from(catMap.entries()).map(([label, value]) => ({ label, value: Math.round(value * 10) / 10 })),
      campaignWiseCo2e: Array.from(campMap.entries()).map(([label, value]) => ({ label, value: Math.round(value * 10) / 10 })),
      methodology,
    });
  } catch (err) {
    console.error('[Analytics Error] getCarbonAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load carbon impact analytics.' });
  }
}

// =========================================================================
// 3. WATER & ENERGY ANALYTICS
// =========================================================================
export async function getWaterEnergyAnalytics(req, res) {
  try {
    const { whereClause, params } = buildCommonFilters(req.query);
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // WATER: Approved activities with water measurements
    const [waterRows] = await pool.query(`
      SELECT
        a.activity_id,
        CAST(a.quantity AS DECIMAL(10,2)) as quantity,
        a.created_at,
        u.department,
        c.title as campaignName
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      LEFT JOIN campaigns c ON a.campaign_id = c.campaign_id
      WHERE a.status = 'Approved'
        AND (a.unit LIKE '%litre%' OR a.unit LIKE '%L%' OR a.activity_name LIKE '%water%')
        ${whereClause}
    `, params);

    let totalWater = 0;
    let monthlyWater = 0;
    let yearlyWater = 0;
    const waterTimeMap = new Map();
    const waterDeptMap = new Map();
    const waterCampMap = new Map();

    for (const r of waterRows) {
      const q = parseFloat(r.quantity) || 0;
      totalWater += q;
      const d = new Date(r.created_at);
      if (d.getFullYear() === currentYear) {
        yearlyWater += q;
        if (d.getMonth() + 1 === currentMonth) monthlyWater += q;
      }
      const mo = `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
      waterTimeMap.set(mo, (waterTimeMap.get(mo) || 0) + q);
      const dept = r.department || 'General Campus';
      waterDeptMap.set(dept, (waterDeptMap.get(dept) || 0) + q);
      const camp = r.campaignName || 'Independent Conservation';
      waterCampMap.set(camp, (waterCampMap.get(camp) || 0) + q);
    }

    // ENERGY: Approved activities with energy measurements
    const [energyRows] = await pool.query(`
      SELECT
        a.activity_id,
        CAST(a.quantity AS DECIMAL(10,2)) as quantity,
        a.created_at,
        u.department,
        c.title as campaignName
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      LEFT JOIN campaigns c ON a.campaign_id = c.campaign_id
      WHERE a.status = 'Approved'
        AND (a.unit LIKE '%kWh%' OR a.activity_name LIKE '%light%' OR a.activity_name LIKE '%energy%')
        ${whereClause}
    `, params);

    let totalEnergy = 0;
    let monthlyEnergy = 0;
    let yearlyEnergy = 0;
    const energyTimeMap = new Map();
    const energyDeptMap = new Map();
    const energyCampMap = new Map();

    for (const r of energyRows) {
      const q = parseFloat(r.quantity) || 0;
      totalEnergy += q;
      const d = new Date(r.created_at);
      if (d.getFullYear() === currentYear) {
        yearlyEnergy += q;
        if (d.getMonth() + 1 === currentMonth) monthlyEnergy += q;
      }
      const mo = `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
      energyTimeMap.set(mo, (energyTimeMap.get(mo) || 0) + q);
      const dept = r.department || 'General Campus';
      energyDeptMap.set(dept, (energyDeptMap.get(dept) || 0) + q);
      const camp = r.campaignName || 'Independent Conservation';
      energyCampMap.set(camp, (energyCampMap.get(camp) || 0) + q);
    }

    return res.status(200).json({
      success: true,
      water: {
        unit: 'litres',
        kpis: {
          totalConserved: Math.round(totalWater),
          monthlyConserved: Math.round(monthlyWater),
          yearlyConserved: Math.round(yearlyWater),
          approvedActivities: waterRows.length,
        },
        overTime: Array.from(waterTimeMap.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
        byDepartment: Array.from(waterDeptMap.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
        byCampaign: Array.from(waterCampMap.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
      },
      energy: {
        unit: 'kWh',
        kpis: {
          totalSaved: Math.round(totalEnergy),
          monthlySaved: Math.round(monthlyEnergy),
          yearlySaved: Math.round(yearlyEnergy),
          approvedActivities: energyRows.length,
        },
        overTime: Array.from(energyTimeMap.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
        byDepartment: Array.from(energyDeptMap.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
        byCampaign: Array.from(energyCampMap.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
      },
    });
  } catch (err) {
    console.error('[Analytics Error] getWaterEnergyAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load water & energy analytics.' });
  }
}

// =========================================================================
// 4. CATEGORY-WISE IMPACT ANALYTICS
// =========================================================================
export async function getCategoryAnalytics(req, res) {
  try {
    const { whereClause, params } = buildCommonFilters(req.query);

    const categories = [
      { id: 'waste-recycling', name: 'Waste & Recycling', defaultUnit: 'kg' },
      { id: 'tree-planting', name: 'Tree Planting & Biodiversity', defaultUnit: 'trees' },
      { id: 'sustainable-transport', name: 'Sustainable Transport', defaultUnit: 'km' },
      { id: 'energy-water', name: 'Energy & Water Conservation', defaultUnit: 'litres & kWh' },
      { id: 'community-awareness', name: 'Community & Awareness', defaultUnit: 'volunteer hours' },
    ];

    const [rows] = await pool.query(`
      SELECT
        a.category_id,
        a.status,
        a.quantity,
        a.unit,
        a.user_id,
        DATE_FORMAT(a.created_at, '%b %Y') as monthYear
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE 1=1 ${whereClause}
    `, params);

    let totalSubmissions = rows.length;
    let totalApproved = 0;
    let totalPending = 0;
    let totalRejected = 0;

    const breakdown = categories.map(cat => {
      const match = rows.filter(r => r.category_id === cat.id);
      const app = match.filter(r => r.status === 'Approved');
      const pen = match.filter(r => r.status === 'Pending' || r.status === 'Under Review');
      const rej = match.filter(r => r.status === 'Rejected');

      totalApproved += app.length;
      totalPending += pen.length;
      totalRejected += rej.length;

      const studentSet = new Set(match.map(r => r.user_id));
      const verifiedQty = app.reduce((sum, r) => sum + (parseFloat(r.quantity) || 0), 0);

      return {
        id: cat.id,
        name: cat.name,
        total: match.length,
        approved: app.length,
        pending: pen.length,
        rejected: rej.length,
        participatingStudents: studentSet.size,
        verifiedQuantity: Math.round(verifiedQty * 10) / 10,
        unit: cat.defaultUnit,
      };
    });

    // Determine most active category
    const mostActive = [...breakdown].sort((a, b) => b.total - a.total)[0]?.name || 'Waste & Recycling';

    // Chart: Activity Count by Category
    const categoryCounts = breakdown.map(b => ({ label: b.name, value: b.total }));

    // Chart: Approval Distribution Stacked Bar
    const approvalDistribution = breakdown.map(b => ({
      category: b.name,
      approved: b.approved,
      pending: b.pending,
      rejected: b.rejected,
    }));

    return res.status(200).json({
      success: true,
      kpis: {
        totalActivities: totalSubmissions,
        approvedActivities: totalApproved,
        pendingActivities: totalPending,
        rejectedActivities: totalRejected,
        mostActiveCategory: mostActive,
      },
      categoryCounts,
      approvalDistribution,
      breakdown,
    });
  } catch (err) {
    console.error('[Analytics Error] getCategoryAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load category-wise analytics.' });
  }
}

// =========================================================================
// 5. CAMPUS PARTICIPATION ANALYTICS
// =========================================================================
export async function getParticipationAnalytics(req, res) {
  try {
    const { department } = req.query;
    let userFilter = `WHERE u.role = 'student'`;
    const userParams = [];

    if (department && department !== 'All') {
      userFilter += ` AND u.department = ?`;
      userParams.push(department);
    }

    // 1. Total Registered Students
    const [students] = await pool.query(
      `SELECT user_id, full_name, email, department, college, created_at FROM users u ${userFilter}`,
      userParams
    );
    const totalStudents = students.length;

    // 2. Students who submitted activities
    const [subRows] = await pool.query(`
      SELECT DISTINCT a.user_id
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      ${userFilter}
    `, userParams);
    const submittedCount = subRows.length;

    // 3. Students with approved activities
    const [appRows] = await pool.query(`
      SELECT DISTINCT a.user_id
      FROM activities a
      JOIN users u ON a.user_id = u.user_id
      WHERE a.status = 'Approved' ${userFilter ? userFilter.replace('WHERE', 'AND') : ''}
    `, userParams);
    const approvedStudentsCount = appRows.length;

    // 4. Students participating in campaigns
    const [campRows] = await pool.query(`
      SELECT DISTINCT cp.user_id
      FROM campaign_participants cp
      JOIN users u ON cp.user_id = u.user_id
      WHERE cp.status = 'Active' ${userFilter ? userFilter.replace('WHERE', 'AND') : ''}
    `, userParams);
    const campaignStudentsCount = campRows.length;

    // Participation Rate = (Students With At Least One Approved Activity / Total Active Students) * 100
    const participationRate = totalStudents > 0
      ? Math.round((approvedStudentsCount / totalStudents) * 100)
      : 0;

    // Department-wise breakdown
    const [deptRows] = await pool.query(`
      SELECT
        COALESCE(u.department, 'Undeclared') as department,
        COUNT(DISTINCT u.user_id) as totalStudents,
        COUNT(DISTINCT a.user_id) as activeStudents,
        COUNT(DISTINCT CASE WHEN a.status = 'Approved' THEN a.user_id END) as approvedStudents,
        SUM(CASE WHEN a.status = 'Approved' THEN 1 ELSE 0 END) as approvedActivities
      FROM users u
      LEFT JOIN activities a ON u.user_id = a.user_id
      WHERE u.role = 'student'
      GROUP BY u.department
      ORDER BY totalStudents DESC
    `);

    const departmentBreakdown = deptRows.map(r => {
      const reg = parseInt(r.totalStudents, 10) || 0;
      const app = parseInt(r.approvedStudents, 10) || 0;
      const rate = reg > 0 ? Math.round((app / reg) * 100) : 0;
      return {
        department: r.department,
        totalStudents: reg,
        submittedStudents: parseInt(r.activeStudents, 10) || 0,
        approvedStudents: app,
        participationRate: rate,
        approvedActivities: parseInt(r.approvedActivities, 10) || 0,
      };
    });

    // Most active students table
    const [topStudents] = await pool.query(`
      SELECT
        u.user_id,
        u.full_name,
        COALESCE(u.department, 'General Campus') as department,
        COUNT(DISTINCT CASE WHEN a.status = 'Approved' THEN a.activity_id END) as approvedActivities,
        COALESCE(SUM(CASE WHEN a.status = 'Approved' THEN a.points_awarded ELSE 0 END), 0) as verifiedPoints,
        COUNT(DISTINCT cp.campaign_id) as campaignParticipation
      FROM users u
      LEFT JOIN activities a ON u.user_id = a.user_id
      LEFT JOIN campaign_participants cp ON u.user_id = cp.user_id AND cp.status = 'Active'
      WHERE u.role = 'student'
      GROUP BY u.user_id, u.full_name, u.department
      ORDER BY verifiedPoints DESC, approvedActivities DESC
      LIMIT 10
    `);

    return res.status(200).json({
      success: true,
      kpis: {
        totalStudents,
        submittedStudents: submittedCount,
        approvedStudents: approvedStudentsCount,
        campaignStudents: campaignStudentsCount,
        participationRate,
      },
      departmentComparison: departmentBreakdown.map(d => ({ label: d.department, value: d.approvedStudents })),
      departmentActivities: departmentBreakdown.map(d => ({ label: d.department, value: d.approvedActivities })),
      departmentBreakdown,
      topStudents,
    });
  } catch (err) {
    console.error('[Analytics Error] getParticipationAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load campus participation analytics.' });
  }
}

// =========================================================================
// 6. CAMPAIGN PERFORMANCE ANALYTICS
// =========================================================================
export async function getCampaignAnalytics(req, res) {
  try {
    const [campRows] = await pool.query(`
      SELECT
        c.*,
        COUNT(DISTINCT cp.user_id) as registeredParticipants,
        COUNT(DISTINCT CASE WHEN a.status = 'Approved' THEN a.user_id END) as verifiedParticipants,
        COUNT(DISTINCT CASE WHEN a.status = 'Approved' THEN a.activity_id END) as approvedActivities,
        COALESCE(SUM(CASE WHEN a.status = 'Approved' THEN CAST(a.quantity AS DECIMAL(10,2)) ELSE 0 END), 0) as totalImpactQuantity
      FROM campaigns c
      LEFT JOIN campaign_participants cp ON c.campaign_id = cp.campaign_id AND cp.status = 'Active'
      LEFT JOIN activities a ON c.campaign_id = a.campaign_id
      GROUP BY c.campaign_id
      ORDER BY c.created_at DESC
    `);

    let totalCampaigns = campRows.length;
    let upcoming = 0;
    let active = 0;
    let completed = 0;
    let cancelled = 0;
    let totalParticipants = 0;

    for (const c of campRows) {
      if (c.status === 'Upcoming') upcoming++;
      else if (c.status === 'Active') active++;
      else if (c.status === 'Completed') completed++;
      else if (c.status === 'Cancelled') cancelled++;
      totalParticipants += parseInt(c.registeredParticipants, 10) || 0;
    }

    // Status distribution
    const statusDistribution = [
      { label: 'Active', value: active, color: '#16A34A' },
      { label: 'Upcoming', value: upcoming, color: '#0284C7' },
      { label: 'Completed', value: completed, color: '#F59E0B' },
      { label: 'Cancelled', value: cancelled, color: '#DC2626' },
    ];

    // Detailed campaign inspector list
    const campaignsList = campRows.map(c => {
      const reg = parseInt(c.registeredParticipants, 10) || 0;
      const target = c.target_participants || 100;
      const progress = target > 0 ? Math.min(100, Math.round((reg / target) * 100)) : 0;

      return {
        id: c.campaign_id,
        title: c.title,
        category: c.category,
        status: c.status,
        startDate: c.start_date,
        endDate: c.end_date,
        time: c.time,
        location: c.location,
        organizer: c.organizer,
        description: c.description,
        targetParticipants: target,
        impactGoal: c.impact_goal,
        registeredParticipants: reg,
        verifiedParticipants: parseInt(c.verifiedParticipants, 10) || 0,
        approvedActivities: parseInt(c.approvedActivities, 10) || 0,
        verifiedImpactQuantity: Math.round(parseFloat(c.totalImpactQuantity) * 10) / 10,
        progressPercentage: progress,
      };
    });

    return res.status(200).json({
      success: true,
      kpis: {
        totalCampaigns,
        upcoming,
        active,
        completed,
        cancelled,
        totalRegisteredParticipants: totalParticipants,
      },
      statusDistribution,
      campaignParticipation: campaignsList.map(c => ({ label: c.title, value: c.registeredParticipants })),
      campaigns: campaignsList,
    });
  } catch (err) {
    console.error('[Analytics Error] getCampaignAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load campaign performance analytics.' });
  }
}

// =========================================================================
// 7. ENVIRONMENTAL REPORTS ANALYTICS
// =========================================================================
export async function getReportAnalytics(req, res) {
  try {
    const { status, category, startDate, endDate, location } = req.query;
    const conditions = [];
    const params = [];

    if (status && status !== 'All') {
      conditions.push(`r.status = ?`);
      params.push(status);
    }
    if (category && category !== 'All') {
      conditions.push(`r.category = ?`);
      params.push(category);
    }
    if (startDate) {
      conditions.push(`DATE(r.created_at) >= ?`);
      params.push(startDate);
    }
    if (endDate) {
      conditions.push(`DATE(r.created_at) <= ?`);
      params.push(endDate);
    }
    if (location && location !== 'All') {
      conditions.push(`r.location LIKE ?`);
      params.push(`%${location}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [reports] = await pool.query(`
      SELECT
        r.*,
        u.full_name as studentName,
        u.email as studentEmail,
        u.department
      FROM reports r
      JOIN users u ON r.user_id = u.user_id
      ${whereClause}
      ORDER BY r.created_at DESC
    `, params);

    let pending = 0;
    let underReview = 0;
    let inProgress = 0;
    let resolved = 0;
    let rejected = 0;
    let totalResolutionHours = 0;
    let resolvedCount = 0;

    const catMap = new Map();
    const timeMap = new Map();
    const locMap = new Map();

    const formattedReports = reports.map(r => {
      if (r.status === 'Pending') pending++;
      else if (r.status === 'Under Review') underReview++;
      else if (r.status === 'In Progress') inProgress++;
      else if (r.status === 'Resolved') resolved++;
      else if (r.status === 'Rejected') rejected++;

      // Resolution time
      let resolutionTime = 'Pending Action';
      if (r.status === 'Resolved' && r.resolved_at && r.created_at) {
        const diffMs = Math.max(0, new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime());
        const diffHours = Math.round(diffMs / 3600000);
        totalResolutionHours += diffHours;
        resolvedCount++;
        resolutionTime = diffHours < 24 ? `${diffHours} hrs` : `${Math.round(diffHours / 24)} days`;
      }

      // Categories
      catMap.set(r.category, (catMap.get(r.category) || 0) + 1);

      // Monthly submissions
      const d = new Date(r.created_at);
      const mo = `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
      timeMap.set(mo, (timeMap.get(mo) || 0) + 1);

      // Locations
      const locKey = r.location || 'Campus Quad';
      locMap.set(locKey, (locMap.get(locKey) || 0) + 1);

      return {
        id: r.report_id,
        referenceId: r.reference_id,
        title: r.title,
        category: r.category,
        location: r.location,
        status: r.status,
        dateObserved: r.date_observed,
        createdAt: r.created_at,
        resolvedAt: r.resolved_at,
        resolutionTime,
        studentName: r.studentName,
        adminNote: r.admin_note,
        resolutionNote: r.resolution_note,
      };
    });

    const avgResolutionHours = resolvedCount > 0 ? Math.round(totalResolutionHours / resolvedCount) : null;
    const avgResolutionLabel = avgResolutionHours !== null
      ? (avgResolutionHours < 24 ? `${avgResolutionHours} hrs` : `${(avgResolutionHours / 24).toFixed(1)} days`)
      : 'N/A';

    return res.status(200).json({
      success: true,
      kpis: {
        totalReports: reports.length,
        pending,
        underReview,
        inProgress,
        resolved,
        rejected,
        averageResolutionTime: avgResolutionLabel,
      },
      statusDistribution: [
        { label: 'Resolved', value: resolved, color: '#16A34A' },
        { label: 'In Progress', value: inProgress, color: '#0284C7' },
        { label: 'Under Review', value: underReview, color: '#F59E0B' },
        { label: 'Pending', value: pending, color: '#EA580C' },
        { label: 'Rejected', value: rejected, color: '#DC2626' },
      ],
      reportsByCategory: Array.from(catMap.entries()).map(([label, value]) => ({ label, value })),
      monthlySubmissions: Array.from(timeMap.entries()).map(([label, value]) => ({ label, value })),
      locationBreakdown: Array.from(locMap.entries()).map(([label, value]) => ({ label, value })),
      reports: formattedReports,
    });
  } catch (err) {
    console.error('[Analytics Error] getReportAnalytics:', err);
    return res.status(500).json({ success: false, error: 'Could not load environmental reports analytics.' });
  }
}
