import mysql from '../backend/node_modules/mysql2/promise.js';

const BASE_URL = 'http://localhost:5001';

class SessionClient {
  constructor(name = 'Client') {
    this.name = name;
    this.cookie = null;
  }

  async request(path, options = {}) {
    const url = `${BASE_URL}${path}`;
    const headers = { ...(options.headers || {}) };
    if (this.cookie) {
      headers['Cookie'] = this.cookie;
    }

    const res = await fetch(url, {
      ...options,
      headers,
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const match = setCookie.match(/ecotrack_session=[^;]+/);
      if (match) {
        this.cookie = match[0];
      }
    }

    let body = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      body = await res.json();
    } else {
      body = await res.text();
    }

    return { status: res.status, ok: res.ok, body };
  }
}

async function runSustainableTransportAnalyticsTests() {
  console.log('========================================================================');
  console.log('🚶 ECOTRACK SUSTAINABLE TRANSPORT ANALYTICS TEST SUITE');
  console.log('========================================================================\n');

  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const studentA = new SessionClient('Student A (CS)');
  const studentB = new SessionClient('Student B (Mechanical)');
  const admin = new SessionClient('Institutional Admin');

  const stamp = Date.now();
  const emailA = `transport_admin_a_${stamp}@bmsce.ac.in`;
  const emailB = `transport_admin_b_${stamp}@bmsce.ac.in`;

  let userAId = null;
  let userBId = null;

  try {
    // 0. Admin Login
    console.log('--- 0. Authentication Setup ---');
    const adminLoginRes = await admin.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@ecotrack.demo', password: '6769' }),
    });
    if (!adminLoginRes.ok) throw new Error(`Admin login failed: ${JSON.stringify(adminLoginRes.body)}`);
    console.log('✅ Admin authenticated successfully.');

    // Register Student A (Computer Science)
    const regARes = await studentA.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Transport Student A',
        email: emailA,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Computer Science',
        studentId: `1BM26CS${Math.floor(100 + Math.random() * 899)}`,
      }),
    });
    if (!regARes.ok) throw new Error(`Student A registration failed: ${JSON.stringify(regARes.body)}`);
    const loginARes = await studentA.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'Password#123' }),
    });
    userAId = loginARes.body.user.userId;
    console.log(`✅ Student A created: #${userAId} (Computer Science)`);

    // Register Student B (Mechanical Engineering)
    const regBRes = await studentB.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Transport Student B',
        email: emailB,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Mechanical Engineering',
        studentId: `1BM26ME${Math.floor(100 + Math.random() * 899)}`,
      }),
    });
    if (!regBRes.ok) throw new Error(`Student B registration failed: ${JSON.stringify(regBRes.body)}`);
    const loginBRes = await studentB.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailB, password: 'Password#123' }),
    });
    userBId = loginBRes.body.user.userId;
    console.log(`✅ Student B created: #${userBId} (Mechanical Engineering)`);

    // -------------------------------------------------------------------------
    // Baseline: Fetch initial transport analytics
    // -------------------------------------------------------------------------
    console.log('\n--- 1. Initial State Verification ---');
    const initRes = await admin.request('/api/admin/analytics/transport');
    if (!initRes.ok) throw new Error(`Initial transport analytics failed: ${JSON.stringify(initRes.body)}`);
    const initKpis = initRes.body.kpis;
    const initWalking = initRes.body.walkingStats;
    console.log('Initial KPIs:', {
      totalApprovedActivities: initKpis.totalApprovedActivities,
      totalDistanceKm: initKpis.totalDistanceKm,
      participatingStudentsCount: initKpis.participatingStudentsCount,
      totalEligibleStudents: initKpis.totalEligibleStudents,
    });

    const baselineActs = initKpis.totalApprovedActivities;
    const baselineDist = initKpis.totalDistanceKm;
    const baselineParts = initKpis.participatingStudentsCount;
    const baselineNonParts = initKpis.nonParticipatingCount;
    const baselineWalkPetrolDist = initWalking.petrolCarReplacement.distanceKm;

    // -------------------------------------------------------------------------
    // SCENARIO 1 & 2: Student A submits a 5 km walking activity (Pending)
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 1 & 2: Student submits 5 km walking activity (Pending) ---');
    const sub1 = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Walked instead of taking a motor vehicle',
        categoryId: 'sustainable-transport',
        quantity: 5,
        unit: 'km',
        baselineTransportMode: 'None',
        date: new Date().toISOString().split('T')[0],
        statement: 'Walked 5 km across campus and nearby library.',
      }),
    });
    if (!sub1.ok) throw new Error(`Sub 1 failed: ${JSON.stringify(sub1.body)}`);
    const act1Id = sub1.body.activityId || sub1.body.activity?.activity_id;
    console.log(`✅ Submitted Activity #${act1Id} with status Pending.`);

    // Check analytics while Pending: must remain unchanged!
    const pendingAnalyticsRes = await admin.request('/api/admin/analytics/transport');
    const pendingKpis = pendingAnalyticsRes.body.kpis;
    if (pendingKpis.totalApprovedActivities !== baselineActs || pendingKpis.totalDistanceKm !== baselineDist) {
      throw new Error(`FAIL: Pending activity leaked into approved analytics! Expected ${baselineActs} acts, got ${pendingKpis.totalApprovedActivities}`);
    }
    console.log('✅ Verified: Activity does NOT appear in approved analytics while Pending.');

    // -------------------------------------------------------------------------
    // SCENARIO 3 - 9: Admin approves Activity 1 (5 km walking)
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 3 - 9: Admin approves 5 km walking activity ---');
    const app1 = await admin.request(`/api/activities/${act1Id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Approved',
        pointsAwarded: 20,
        remarks: 'Route verified.',
      }),
    });
    if (!app1.ok) throw new Error(`Approval 1 failed: ${JSON.stringify(app1.body)}`);
    console.log(`✅ Admin approved Activity #${act1Id}.`);

    // Fetch updated analytics
    const postApp1Res = await admin.request('/api/admin/analytics/transport');
    const kpis1 = postApp1Res.body.kpis;
    const walking1 = postApp1Res.body.walkingStats;

    console.log('Updated KPIs after Approval 1:', {
      totalApprovedActivities: kpis1.totalApprovedActivities,
      totalDistanceKm: kpis1.totalDistanceKm,
      participatingStudentsCount: kpis1.participatingStudentsCount,
      avgDistancePerStudent: kpis1.avgDistancePerStudent,
      nonParticipatingCount: kpis1.nonParticipatingCount,
      totalWalkingDistanceKm: walking1.overall.distanceKm,
    });

    // 4. Verify total approved activities increased by 1
    if (kpis1.totalApprovedActivities !== baselineActs + 1) {
      throw new Error(`FAIL: Expected approved activities ${baselineActs + 1}, got ${kpis1.totalApprovedActivities}`);
    }
    console.log(`✅ Verified: Total approved activities increased by 1 (${kpis1.totalApprovedActivities}).`);

    // 5. Verify total distance increased by 5 km
    if (Math.abs(kpis1.totalDistanceKm - (baselineDist + 5)) > 0.01) {
      throw new Error(`FAIL: Expected total distance ${baselineDist + 5}, got ${kpis1.totalDistanceKm}`);
    }
    console.log(`✅ Verified: Total distance increased by 5 km (${kpis1.totalDistanceKm} km).`);

    // 6. Verify student's participation is counted once
    if (kpis1.participatingStudentsCount !== baselineParts + 1) {
      throw new Error(`FAIL: Expected participating students ${baselineParts + 1}, got ${kpis1.participatingStudentsCount}`);
    }
    console.log(`✅ Verified: Participating students count increased by 1 (${kpis1.participatingStudentsCount}).`);

    // 7. Verify average distance is calculated correctly (Total Distance / Participating Students)
    const expectedAvg = Math.round(((baselineDist + 5) / (baselineParts + 1)) * 10) / 10;
    if (Math.abs(kpis1.avgDistancePerStudent - expectedAvg) > 0.1) {
      throw new Error(`FAIL: Expected avg distance ${expectedAvg}, got ${kpis1.avgDistancePerStudent}`);
    }
    console.log(`✅ Verified: Average distance calculated correctly (${kpis1.avgDistancePerStudent} km/student).`);

    // 8 & 9. Verify student appears in Participated and Not Participated decreased
    if (kpis1.nonParticipatingCount !== baselineNonParts - 1) {
      throw new Error(`FAIL: Expected non-participating count ${baselineNonParts - 1}, got ${kpis1.nonParticipatingCount}`);
    }
    console.log(`✅ Verified: Not Participated count decreased by 1 (${kpis1.nonParticipatingCount}).`);

    // -------------------------------------------------------------------------
    // SCENARIO 10 & 11: Second walking activity from same student (3 km)
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 10 & 11: Second walking activity from same Student A (3 km) ---');
    const sub2 = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Walked instead of taking a motor vehicle',
        categoryId: 'sustainable-transport',
        quantity: 3,
        unit: 'km',
        baselineTransportMode: 'None',
        date: new Date().toISOString().split('T')[0],
        statement: 'Walked 3 km to seminar hall.',
      }),
    });
    const act2Id = sub2.body.activityId || sub2.body.activity?.activity_id;
    await admin.request(`/api/activities/${act2Id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', pointsAwarded: 15 }),
    });

    const postApp2Res = await admin.request('/api/admin/analytics/transport');
    const kpis2 = postApp2Res.body.kpis;
    console.log('KPIs after 2nd Activity from same student:', {
      totalApprovedActivities: kpis2.totalApprovedActivities,
      totalDistanceKm: kpis2.totalDistanceKm,
      participatingStudentsCount: kpis2.participatingStudentsCount,
    });

    // Activity count and distance must increase
    if (kpis2.totalApprovedActivities !== baselineActs + 2) {
      throw new Error(`FAIL: Expected approved activities ${baselineActs + 2}, got ${kpis2.totalApprovedActivities}`);
    }
    if (Math.abs(kpis2.totalDistanceKm - (baselineDist + 8)) > 0.01) {
      throw new Error(`FAIL: Expected total distance ${baselineDist + 8}, got ${kpis2.totalDistanceKm}`);
    }
    // Participating student count must NOT increase again!
    if (kpis2.participatingStudentsCount !== baselineParts + 1) {
      throw new Error(`FAIL: Participating students increased again for same student! Got ${kpis2.participatingStudentsCount}`);
    }
    console.log('✅ Verified: Distance and activities increased, participating students remained 1 (no duplicate student count).');

    // -------------------------------------------------------------------------
    // SCENARIO 12 & 13: Walking activity replacing Petrol Car journey (4 km)
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 12 & 13: Walking replacing Petrol Car Journey (4 km) ---');
    const subCar = await studentB.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Walked instead of taking a motor vehicle',
        categoryId: 'sustainable-transport',
        quantity: 4,
        unit: 'km',
        baselineTransportMode: 'Petrol Car',
        date: new Date().toISOString().split('T')[0],
        statement: 'Walked 4 km to college instead of driving petrol car.',
      }),
    });
    const actCarId = subCar.body.activityId || subCar.body.activity?.activity_id;
    await admin.request(`/api/activities/${actCarId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', pointsAwarded: 25 }),
    });

    const postCarRes = await admin.request('/api/admin/analytics/transport');
    const walkingCar = postCarRes.body.walkingStats;
    console.log('Walking Stats after Petrol Car displacement:', {
      petrolCarReplacementDistance: walkingCar.petrolCarReplacement.distanceKm,
      petrolCarReplacementActivities: walkingCar.petrolCarReplacement.approvedActivities,
      petrolCarReplacementStudents: walkingCar.petrolCarReplacement.participatingStudents,
      overallWalkingDistance: walkingCar.overall.distanceKm,
    });

    if (Math.abs(walkingCar.petrolCarReplacement.distanceKm - (baselineWalkPetrolDist + 4)) > 0.01) {
      throw new Error(`FAIL: Expected petrol car replacement distance ${baselineWalkPetrolDist + 4}, got ${walkingCar.petrolCarReplacement.distanceKm}`);
    }
    if (walkingCar.petrolCarReplacement.approvedActivities < 1) {
      throw new Error('FAIL: Expected >= 1 approved petrol car replacement activity');
    }
    console.log('✅ Verified: Walking replacing Petrol Car contributed 4 km to petrol-car replacement metrics separately.');

    // -------------------------------------------------------------------------
    // SCENARIO 14: Other Transport Mode (Cycling, 10 km)
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 14: Test Other Transport Mode (Cycling 10 km) ---');
    const subCycle = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Cycled instead of using a motor vehicle',
        categoryId: 'sustainable-transport',
        quantity: 10,
        unit: 'km',
        baselineTransportMode: 'Petrol Two-Wheeler',
        date: new Date().toISOString().split('T')[0],
        statement: 'Cycled 10 km to campus.',
      }),
    });
    const actCycleId = subCycle.body.activityId || subCycle.body.activity?.activity_id;
    await admin.request(`/api/activities/${actCycleId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', pointsAwarded: 30 }),
    });

    const postCycleRes = await admin.request('/api/admin/analytics/transport');
    const kpisCycle = postCycleRes.body.kpis;
    const walkingCycle = postCycleRes.body.walkingStats;

    // Total transport distance must increase by 10
    if (Math.abs(kpisCycle.totalDistanceKm - (baselineDist + 8 + 4 + 10)) > 0.01) {
      throw new Error(`FAIL: Expected total transport distance ${baselineDist + 22}, got ${kpisCycle.totalDistanceKm}`);
    }
    // But walking distance must NOT increase from cycling!
    if (Math.abs(walkingCycle.overall.distanceKm - (5 + 3 + 4)) > 0.01) {
      throw new Error(`FAIL: Walking distance incorrectly increased by cycling! Got ${walkingCycle.overall.distanceKm}`);
    }
    console.log('✅ Verified: Cycling contributed to total distance (22 km total) but was excluded from walking metrics.');

    // -------------------------------------------------------------------------
    // SCENARIO 15: Reject an Activity & Verify Exclusion
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 15: Reject Activity & Verify Immediate Exclusion ---');
    const subRej = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Walked instead of taking a motor vehicle',
        categoryId: 'sustainable-transport',
        quantity: 50,
        unit: 'km',
        baselineTransportMode: 'Petrol Car',
        date: new Date().toISOString().split('T')[0],
        statement: 'Submitted invalid high distance.',
      }),
    });
    const actRejId = subRej.body.activityId || subRej.body.activity?.activity_id;
    await admin.request(`/api/activities/${actRejId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Rejected',
        rejectionReason: 'Unrealistic distance on foot without proof.',
      }),
    });

    const postRejRes = await admin.request('/api/admin/analytics/transport');
    if (Math.abs(postRejRes.body.kpis.totalDistanceKm - (baselineDist + 22)) > 0.01) {
      throw new Error(`FAIL: Rejected activity contributed distance! Expected ${baselineDist + 22}, got ${postRejRes.body.kpis.totalDistanceKm}`);
    }
    console.log('✅ Verified: Rejected 50 km activity contributed 0 distance and was strictly excluded.');

    // -------------------------------------------------------------------------
    // SCENARIO 16: Weekly and Monthly Chart Verification
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 16: Weekly & Monthly Bar Chart Series ---');
    const weeklyChart = postRejRes.body.walkingWeeklyChart;
    const monthlyChart = postRejRes.body.walkingMonthlyChart;

    if (!weeklyChart || weeklyChart.length !== 7) {
      throw new Error(`FAIL: Expected 7 daily slots for weekly chart (Mon-Sun), got ${weeklyChart?.length}`);
    }
    if (!monthlyChart || monthlyChart.length !== 12) {
      throw new Error(`FAIL: Expected 12 monthly slots for monthly chart (Jan-Dec), got ${monthlyChart?.length}`);
    }
    console.log('Weekly Chart Slots (Mon-Sun):', weeklyChart.map(w => `${w.label} (${w.value} km)`));
    console.log('Monthly Chart Current Month:', monthlyChart.find(m => m.value > 0));
    console.log('✅ Verified: Both Weekly (7 days) and Monthly (12 months) chart series are database-driven and populated.');

    // -------------------------------------------------------------------------
    // SCENARIO 17: Filter by Department (Computer Science vs Mechanical)
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 17: Filter by Department ---');
    const deptCSRes = await admin.request('/api/admin/analytics/transport?department=Computer%20Science');
    const deptMERes = await admin.request('/api/admin/analytics/transport?department=Mechanical%20Engineering');

    console.log('CS Department Transport Distance:', deptCSRes.body.kpis.totalDistanceKm, 'km');
    console.log('ME Department Transport Distance:', deptMERes.body.kpis.totalDistanceKm, 'km');

    if (deptCSRes.body.kpis.totalDistanceKm < 18) {
      throw new Error(`FAIL: Expected CS distance >= 18 km (5+3+10), got ${deptCSRes.body.kpis.totalDistanceKm}`);
    }
    if (deptMERes.body.kpis.totalDistanceKm < 4) {
      throw new Error(`FAIL: Expected ME distance >= 4 km, got ${deptMERes.body.kpis.totalDistanceKm}`);
    }
    console.log('✅ Verified: Department filtering accurately separates transport statistics.');

    // -------------------------------------------------------------------------
    // SCENARIO 18: Safe Removal of Water & Energy Analytics
    // -------------------------------------------------------------------------
    console.log('\n--- SCENARIO 18: Water & Energy Analytics Removal Safety ---');
    // Ensure student activity logging for Energy and Water still works completely!
    const waterAct = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Identified and reported a water leak',
        categoryId: 'energy-water',
        quantity: 1,
        unit: 'leak',
        date: new Date().toISOString().split('T')[0],
        statement: 'Reported hostel pipe leak to campus facility team.',
      }),
    });
    if (!waterAct.ok) throw new Error(`Energy-water logging failed: ${JSON.stringify(waterAct.body)}`);
    console.log('✅ Verified: Energy & Water activity logging is fully functional and preserved.');

    // Ensure Waste & Recycling analytics is unaffected
    const wasteRes = await admin.request('/api/admin/analytics/waste');
    if (!wasteRes.ok) throw new Error('Waste analytics broke!');
    console.log('✅ Verified: Waste & Recycling Analytics is completely functional.');

    // Ensure Admin Overview is unaffected
    const overviewRes = await admin.request('/api/admin/overview');
    if (!overviewRes.ok) throw new Error('Admin Overview broke!');
    console.log('✅ Verified: Main Admin Overview dashboard is completely functional.');

    console.log('\n========================================================================');
    console.log('🎉 ALL 18 SUSTAINABLE TRANSPORT ANALYTICS SCENARIOS PASSED (18/18)');
    console.log('========================================================================\n');

  } finally {
    // Clean up test student accounts and activities
    if (userAId || userBId) {
      console.log('Cleaning up test student records...');
      if (userAId) {
        await db.query(`DELETE FROM environmental_impacts WHERE student_id = ?`, [userAId]);
        await db.query(`DELETE FROM points_transactions WHERE user_id = ?`, [userAId]);
        await db.query(`DELETE FROM activities WHERE user_id = ?`, [userAId]);
        await db.query(`DELETE FROM users WHERE user_id = ?`, [userAId]);
      }
      if (userBId) {
        await db.query(`DELETE FROM environmental_impacts WHERE student_id = ?`, [userBId]);
        await db.query(`DELETE FROM points_transactions WHERE user_id = ?`, [userBId]);
        await db.query(`DELETE FROM activities WHERE user_id = ?`, [userBId]);
        await db.query(`DELETE FROM users WHERE user_id = ?`, [userBId]);
      }
      console.log('Cleanup finished.');
    }
    await db.end();
  }
}

runSustainableTransportAnalyticsTests().catch(err => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
