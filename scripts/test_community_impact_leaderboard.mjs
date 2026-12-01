import { pool } from '../backend/src/config/db.js';

const BASE_URL = 'http://localhost:5001';

async function requestWithCookie(path, { method = 'GET', body = null, cookie = '', isFormData = false } = {}) {
  const headers = {};
  if (cookie) headers['Cookie'] = cookie;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const setCookieHeader = res.headers.get('set-cookie');
  let nextCookie = cookie;
  if (setCookieHeader) {
    const match = setCookieHeader.match(/ecotrack_session=[^;]+/);
    if (match) nextCookie = match[0];
  }

  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data, cookie: nextCookie };
}

async function runTests() {
  console.log('🧪 Starting EcoTrack Community Impact & Leaderboard E2E Verification Suite...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, label, detail = '') {
    if (condition) {
      console.log(`✅ [PASS] ${label}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${label}${detail ? ` -> ${detail}` : ''}`);
      failed++;
    }
  }

  const ts = Date.now();
  const s1Email = `comm_s1_${ts}@ecotrack.test`;
  const s2Email = `comm_s2_${ts}@ecotrack.test`;
  const sZeroEmail = `comm_sz_${ts}@ecotrack.test`;
  const pass = 'EcoTestPass123!';

  const createdUserIds = [];
  const createdActivityIds = [];
  const createdReportIds = [];

  try {
    // --- 1. Unauthenticated Security Check ---
    console.log('--- 1. Unauthenticated Access Protection ---');
    const unauthStudents = await requestWithCookie('/api/community/students');
    assert(unauthStudents.status === 401, 'GET /api/community/students rejects unauthenticated requests (401)');
    const unauthProfile = await requestWithCookie('/api/community/students/21');
    assert(unauthProfile.status === 401, 'GET /api/community/students/:id rejects unauthenticated requests (401)');
    const unauthCompare = await requestWithCookie('/api/community/compare/21');
    assert(unauthCompare.status === 401, 'GET /api/community/compare/:id rejects unauthenticated requests (401)');

    // --- 2. Register 3 Isolated Test Students & Login Admin ---
    console.log('\n--- 2. Setup Isolated Test Students & Sessions ---');
    await requestWithCookie('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: `Community Alpha ${ts}`,
        email: s1Email,
        password: pass,
        confirmPassword: pass,
        college: 'BMS College',
        department: `Dept-Alpha-${ts}`,
      },
    });
    await requestWithCookie('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: `Community Beta ${ts}`,
        email: s2Email,
        password: pass,
        confirmPassword: pass,
        college: 'BMS College',
        department: `Dept-Beta-${ts}`,
      },
    });
    await requestWithCookie('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: `Community Zero ${ts}`,
        email: sZeroEmail,
        password: pass,
        confirmPassword: pass,
        college: 'BMS College',
        department: `Dept-Alpha-${ts}`,
      },
    });

    const loginS1 = await requestWithCookie('/api/auth/login', { method: 'POST', body: { email: s1Email, password: pass } });
    const loginS2 = await requestWithCookie('/api/auth/login', { method: 'POST', body: { email: s2Email, password: pass } });
    const loginSZ = await requestWithCookie('/api/auth/login', { method: 'POST', body: { email: sZeroEmail, password: pass } });
    const loginAdmin = await requestWithCookie('/api/auth/login', { method: 'POST', body: { email: 'admin@ecotrack.demo', password: '6769' } });

    const s1Id = loginS1.data?.user?.userId;
    const s2Id = loginS2.data?.user?.userId;
    const szId = loginSZ.data?.user?.userId;
    if (s1Id) createdUserIds.push(s1Id);
    if (s2Id) createdUserIds.push(s2Id);
    if (szId) createdUserIds.push(szId);

    assert(s1Id && s2Id && szId && loginAdmin.ok, 'Test students and admin logged in via real session auth');

    // --- 3. Student Submits Activity -> Pending Excluded from Community Impact ---
    console.log('\n--- 3. Pending & Rejected Exclusion + Real-Time Approval Sync ---');
    const pendingActRes = await requestWithCookie('/api/activities', {
      method: 'POST',
      cookie: loginS1.cookie,
      body: {
        categoryId: 'waste-recycling',
        activityName: 'Plastic - Waste sent for recycling',
        statement: 'Recycled clean PET bottles',
        quantity: '4',
        unit: 'kg',
        date: '2026-11-15',
        wasteCategory: 'Plastic',
        wasteActivityType: 'Waste sent for recycling',
      },
    });
    const act1Id = pendingActRes.data?.activityId;
    if (act1Id) createdActivityIds.push(act1Id);
    assert(pendingActRes.status === 201 && pendingActRes.data?.activity?.status === 'Pending', 'Activity submitted and persisted in MySQL with Pending status');

    // Verify S1 still shows 0 approved activities when viewed by S2
    const profileBeforeApprove = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS2.cookie });
    assert(
      profileBeforeApprove.ok && profileBeforeApprove.data.profile.stats.totalApprovedActivities === 0,
      'Pending activity is excluded from verified Community Impact statistics'
    );

    // Admin approves act1 twice (testing duplicate approval idempotency)
    const approve1 = await requestWithCookie(`/api/activities/${act1Id}/status`, {
      method: 'PATCH',
      cookie: loginAdmin.cookie,
      body: { status: 'Approved', adminNote: 'Verified batch' },
    });
    const approve1Dup = await requestWithCookie(`/api/activities/${act1Id}/status`, {
      method: 'PATCH',
      cookie: loginAdmin.cookie,
      body: { status: 'Approved', adminNote: 'Duplicate click check' },
    });
    assert(approve1.ok && approve1Dup.ok, 'Admin approved activity cleanly (with duplicate approval protection)');

    const profileAfterApprove = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS2.cookie });
    assert(
      profileAfterApprove.data.profile.stats.totalApprovedActivities === 1 &&
      profileAfterApprove.data.profile.stats.totalEcoPoints > 0 &&
      profileAfterApprove.data.profile.approvedHistory.length === 1,
      `Approved activity immediately reflected in Community Impact (${profileAfterApprove.data.profile.stats.totalApprovedActivities} activity, ${profileAfterApprove.data.profile.stats.totalEcoPoints} pts)`
    );

    // Verify stage deduplication: same Plastic batch on 2026-11-15 with 4 kg but 'Waste collected' should NOT double-count 4 kg in waste segregation
    const dupStageRes = await requestWithCookie('/api/activities', {
      method: 'POST',
      cookie: loginS1.cookie,
      body: {
        categoryId: 'waste-recycling',
        activityName: 'Plastic - Waste collected',
        statement: 'Collected same PET batch before recycling',
        quantity: '4',
        unit: 'kg',
        date: '2026-11-15',
        wasteCategory: 'Plastic',
        wasteActivityType: 'Waste collected',
      },
    });
    const actDupStageId = dupStageRes.data?.activityId;
    if (actDupStageId) createdActivityIds.push(actDupStageId);
    await requestWithCookie(`/api/activities/${actDupStageId}/status`, {
      method: 'PATCH',
      cookie: loginAdmin.cookie,
      body: { status: 'Approved', adminNote: 'Verified stage' },
    });

    const profileAfterDupStage = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS2.cookie });
    const plasticSlice = profileAfterDupStage.data.profile.wasteSegregation.find((w) => w.wasteType === 'Plastic');
    assert(
      plasticSlice && plasticSlice.quantity === 4 && profileAfterDupStage.data.profile.totalApprovedWasteKg === 4,
      `Waste segregation deduplicates across collection/recycling stages (Plastic=${plasticSlice?.quantity}kg, Total=${profileAfterDupStage.data.profile.totalApprovedWasteKg}kg)`
    );

    // Submit and Reject an activity on S1 -> must be excluded
    const rejRes = await requestWithCookie('/api/activities', {
      method: 'POST',
      cookie: loginS1.cookie,
      body: {
        categoryId: 'sustainable-transport',
        activityName: 'Cycled instead of using a motor vehicle',
        statement: 'Invalid distance claim',
        quantity: '10',
        unit: 'km',
        date: '2026-11-16',
      },
    });
    const rejId = rejRes.data?.activityId;
    if (rejId) createdActivityIds.push(rejId);
    await requestWithCookie(`/api/activities/${rejId}/status`, {
      method: 'PATCH',
      cookie: loginAdmin.cookie,
      body: { status: 'Rejected', rejectionReason: 'Missing evidence' },
    });

    const profileAfterReject = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS2.cookie });
    assert(
      profileAfterReject.data.profile.stats.totalApprovedActivities === 2 &&
      profileAfterReject.data.profile.approvedHistory.every((h) => h.status === 'Approved' && h.activityId !== rejId),
      'Rejected activity excluded from verified activity count and history'
    );

    // --- 4. Reports Integration & Privacy Isolation ---
    console.log('\n--- 4. Environmental Issue Reports Integration & Privacy ---');
    const repRes = await requestWithCookie('/api/reports', {
      method: 'POST',
      cookie: loginS1.cookie,
      body: {
        title: `Overflowing bin near Block C ${ts}`,
        category: 'Garbage dumping or overflowing bins',
        description: 'Needs immediate clearing before evening',
        location: 'Block C Courtyard',
        dateObserved: '2026-11-17',
      },
    });
    const repId = repRes.data?.report?.report_id;
    if (repId) createdReportIds.push(repId);
    assert(repRes.status === 201 && repId, 'Environmental issue report stored in MySQL against student session');

    // Update report status as Admin
    const repUpdate = await requestWithCookie(`/api/reports/${repId}/status`, {
      method: 'PATCH',
      cookie: loginAdmin.cookie,
      body: { status: 'In Progress', adminNote: 'Assigned grounds crew' },
    });
    assert(repUpdate.ok && repUpdate.data?.report?.status === 'In Progress', 'Admin updated report status cleanly');

    // Verify S1 sees updated report in /api/reports/my
    const s1MyReports = await requestWithCookie('/api/reports/my', { cookie: loginS1.cookie });
    const foundMyRep = (s1MyReports.data?.reports || []).find((r) => r.report_id === repId);
    assert(foundMyRep && foundMyRep.status === 'In Progress', 'Updated report appears in student report history');

    // Verify S2 CANNOT access S1's private report via /api/reports/:id
    const s2ReadPrivateRep = await requestWithCookie(`/api/reports/${repId}`, { cookie: loginS2.cookie });
    assert(s2ReadPrivateRep.status === 403, 'Different student blocked from viewing private report details (403)');

    // Verify report did NOT inflate S1's approved activities or Eco Points, while separate metric shows 1
    const s1AfterReport = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS2.cookie });
    assert(
      s1AfterReport.data.profile.stats.totalApprovedActivities === 2 &&
      s1AfterReport.data.profile.stats.environmentalIssuesReported === 1 &&
      !JSON.stringify(s1AfterReport.data).includes(s1Email) &&
      !JSON.stringify(s1AfterReport.data).includes(`Overflowing bin near Block C ${ts}`),
      'Report does NOT inflate approved activities/points, private email & report text never exposed'
    );

    // --- 5. Seed Exact Counts for Comparison Formula Verification (10 vs 15, 0 vs 0, 0 vs 10) ---
    console.log('\n--- 5. Percentage Comparison, Zero Cases & Charts ---');
    // S1 currently has 2 approved activities; add 8 more across remaining categories -> total 10
    const extraS1Specs = [
      ['waste-recycling', 'Waste & Recycling', 'Glass - Waste sent for recycling', '2', 'kg', '2026-11-18', 'Glass', 20],
      ['waste-recycling', 'Waste & Recycling', 'Paper - Waste sent for recycling', '3', 'kg', '2026-11-18', 'Paper', 20],
      ['waste-recycling', 'Waste & Recycling', 'Metal - Waste sent for recycling', '1.5', 'kg', '2026-11-19', 'Metal', 20],
      ['waste-recycling', 'Waste & Recycling', 'E-waste - Waste sent for recycling', '0.5', 'kg', '2026-11-19', 'E-waste', 30],
      ['tree-planting', 'Tree Planting & Biodiversity', 'Planted a sapling', '2', 'saplings', '2026-11-20', null, 20],
      ['sustainable-transport', 'Sustainable Transport', 'Cycled instead of using a motor vehicle', '5', 'km', '2026-11-21', null, 20],
      ['energy-water', 'Energy & Water Conservation', 'Switched off unused lights or equipment', '2', 'kWh', '2026-11-22', null, 15],
      ['community-awareness', 'Community & Awareness', 'Volunteered for a sustainability campaign', '2', 'hours', '2026-11-23', null, 40],
    ];
    for (const spec of extraS1Specs) {
      const [r] = await pool.query(
        `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, waste_category, status, points_awarded, reviewed_at)
         VALUES (?, ?, ?, ?, 'Verified test action', ?, ?, ?, ?, 'Approved', ?, NOW())`,
        [s1Id, spec[0], spec[1], spec[2], spec[3], spec[4], spec[5], spec[6], spec[7]]
      );
      createdActivityIds.push(r.insertId);
      await pool.query(
        `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, reason, created_by)
         VALUES (?, 'Activity Reward', ?, 'activity', ?, 'Test approval', 2)`,
        [s1Id, spec[7], `ACT${String(r.insertId).padStart(3, '0')}`]
      );
    }

    // S2 gets 15 approved activities
    for (let i = 0; i < 15; i++) {
      const cat = i < 5 ? ['waste-recycling', 'Waste & Recycling'] : (i < 10 ? ['tree-planting', 'Tree Planting & Biodiversity'] : ['sustainable-transport', 'Sustainable Transport']);
      const [r] = await pool.query(
        `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, points_awarded, reviewed_at)
         VALUES (?, ?, ?, 'Verified sustainability task', 'Verified test statement', '1', 'unit', '2026-11-24', 'Approved', 20, NOW())`,
        [s2Id, cat[0], cat[1]]
      );
      createdActivityIds.push(r.insertId);
      await pool.query(
        `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, reason, created_by)
         VALUES (?, 'Activity Reward', 20, 'activity', ?, 'Test approval', 2)`,
        [s2Id, `ACT${String(r.insertId).padStart(3, '0')}`]
      );
    }

    // 5a. Compare S1 (10) vs S2 (15) -> +50%
    const cmp10vs15 = await requestWithCookie(`/api/community/compare/${s2Id}?granularity=monthly&period=6months`, { cookie: loginS1.cookie });
    assert(
      cmp10vs15.ok &&
      cmp10vs15.data.comparison.activities.currentValue === 10 &&
      cmp10vs15.data.comparison.activities.selectedValue === 15 &&
      cmp10vs15.data.comparison.activities.percentageDifference === 50 &&
      cmp10vs15.data.comparison.activities.headline.includes('50% more approved activities than you'),
      `10 vs 15 comparison computes exact 50% more (${cmp10vs15.data?.comparison?.activities?.headline})`
    );

    // 5b. Compare S2 (15) vs S1 (10) -> 33.3% fewer
    const cmp15vs10 = await requestWithCookie(`/api/community/compare/${s1Id}?granularity=weekly&period=8weeks`, { cookie: loginS2.cookie });
    assert(
      cmp15vs10.ok &&
      cmp15vs10.data.comparison.activities.status === 'lower' &&
      cmp15vs10.data.comparison.activities.lowerByPercentage === 33.3 &&
      cmp15vs10.data.comparison.activities.headline.includes('33.3% fewer approved activities than you'),
      `15 vs 10 reverse comparison correctly reports fewer (${cmp15vs10.data?.comparison?.activities?.headline})`
    );

    // 5c. Compare Zero Student (0) vs S1 (10) -> baseline_zero, and Zero vs Zero -> both_zero
    const cmp0vs10 = await requestWithCookie(`/api/community/compare/${s1Id}`, { cookie: loginSZ.cookie });
    assert(
      cmp0vs10.ok &&
      cmp0vs10.data.comparison.activities.status === 'baseline_zero' &&
      cmp0vs10.data.comparison.activities.percentageDifference === null &&
      cmp0vs10.data.comparison.activities.headline.includes('baseline is zero'),
      `Zero-baseline handled properly without division by zero (${cmp0vs10.data?.comparison?.activities?.headline})`
    );

    const [sz2Res] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, college, department)
       VALUES (?, ?, 'hash', 'student', 'BMS College', 'Dept-Zero')`,
      [`Community Zero Two ${ts}`, `comm_sz2_${ts}@ecotrack.test`]
    );
    const sz2Id = sz2Res.insertId;
    createdUserIds.push(sz2Id);
    const cmp0vs0 = await requestWithCookie(`/api/community/compare/${sz2Id}`, { cookie: loginSZ.cookie });
    assert(
      cmp0vs0.ok &&
      cmp0vs0.data.comparison.activities.status === 'both_zero' &&
      cmp0vs0.data.comparison.activities.percentageDifference === 0 &&
      cmp0vs0.data.comparison.activities.winner === 'tie',
      `Both-zero comparison handled cleanly (${cmp0vs0.data?.comparison?.activities?.headline})`
    );

    // 5d. Compare S1 vs S2 -> Check overall contribution & weekly/monthly progress charts
    assert(
      cmp10vs15.data.comparison.overallContribution.totalCombined === 25 &&
      cmp10vs15.data.comparison.overallContribution.currentSharePct === 40 &&
      cmp10vs15.data.comparison.overallContribution.selectedSharePct === 60,
      'Overall contribution doughnut percentages calculated accurately (40% / 60%)'
    );
    assert(
      cmp10vs15.data.comparison.categoryComparison.length === 5 &&
      cmp10vs15.data.comparison.progressTimeline.dateRange.label.length > 0 &&
      cmp10vs15.data.comparison.progressTimeline.series.some((b) => b.currentCount > 0 && b.selectedCount > 0),
      `Monthly & Weekly progress timelines populated with clear date range (${cmp10vs15.data.comparison.progressTimeline.dateRange.label})`
    );

    // 5e. Check Waste Segregation Distribution for S1 covers Plastic, Glass, Paper, Metal, E-waste
    const s1FinalProfile = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS2.cookie });
    const wasteTypes = (s1FinalProfile.data.profile.wasteSegregation || []).map((w) => w.wasteType);
    assert(
      ['Plastic', 'Glass', 'Paper', 'Metal', 'E-waste'].every((wt) => wasteTypes.includes(wt)),
      `Waste segregation covers all 5 streams: ${wasteTypes.join(', ')}`
    );

    // --- 6. Search, Department Filters, Self-exclusion, Admin-exclusion ---
    console.log('\n--- 6. Search, Department Filtering & Access Restrictions ---');
    const searchRes = await requestWithCookie(`/api/community/students?search=${encodeURIComponent(`Community Beta ${ts}`)}&department=${encodeURIComponent(`Dept-Beta-${ts}`)}`, {
      cookie: loginS1.cookie,
    });
    assert(
      searchRes.ok &&
      searchRes.data.students.length === 1 &&
      searchRes.data.students[0].userId === s2Id &&
      !searchRes.data.students.some((s) => s.userId === s1Id || s.userId === 2) &&
      searchRes.data.students[0].email === undefined,
      'Search & department filter work; self and admin excluded; email omitted'
    );

    const selfProfileRes = await requestWithCookie(`/api/community/students/${s1Id}`, { cookie: loginS1.cookie });
    const selfCompareRes = await requestWithCookie(`/api/community/compare/${s1Id}`, { cookie: loginS1.cookie });
    const adminProfileRes = await requestWithCookie(`/api/community/students/2`, { cookie: loginS1.cookie });
    assert(
      selfProfileRes.status === 400 && selfCompareRes.status === 400 && adminProfileRes.status === 404,
      'Self profile/compare blocked (400) and admin profile unavailable to students (404)'
    );

    // --- 7. Verify Existing Leaderboard Unbroken ---
    const lbRes = await requestWithCookie('/api/leaderboard', { cookie: loginS1.cookie });
    assert(
      lbRes.ok && Array.isArray(lbRes.data.rankings) && lbRes.data.rankings.some((r) => r.user_id === s2Id && r.points === 300),
      'Existing /api/leaderboard rankings remain completely functional and consistent'
    );
  } finally {
    // Cleanup all isolated test records
    if (createdReportIds.length > 0) {
      await pool.query(`DELETE FROM reports WHERE report_id IN (?)`, [createdReportIds]);
    }
    if (createdActivityIds.length > 0) {
      await pool.query(`DELETE FROM environmental_impacts WHERE activity_id IN (?)`, [createdActivityIds]);
      await pool.query(`DELETE FROM activities WHERE activity_id IN (?)`, [createdActivityIds]);
    }
    if (createdUserIds.length > 0) {
      await pool.query(`DELETE FROM points_transactions WHERE user_id IN (?)`, [createdUserIds]);
      await pool.query(`DELETE FROM users WHERE user_id IN (?)`, [createdUserIds]);
    }
    console.log('\n🧹 Cleaned up all isolated test users, activities, reports, and ledger transactions.');
    await pool.end();
  }

  console.log(`\n=================================================`);
  console.log(`Test Summary: ${passed} Passed, ${failed} Failed`);
  console.log(`=================================================`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
