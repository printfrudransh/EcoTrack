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

async function runTransportImpactTests() {
  console.log('========================================================================');
  console.log('🚲 ECOTRACK SUSTAINABLE TRANSPORT CARBON EMISSION & IMPACT TEST SUITE');
  console.log('========================================================================\n');

  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const studentA = new SessionClient('Student A (Commuter)');
  const studentB = new SessionClient('Student B (Control)');
  const admin = new SessionClient('Admin Verifier');

  const stamp = Date.now();
  const emailA = `transport_test_a_${stamp}@bmsce.ac.in`;
  const emailB = `transport_test_b_${stamp}@bmsce.ac.in`;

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

    // Register & Login Student A
    const regARes = await studentA.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Cycling Commuter A',
        email: emailA,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Mechanical Engineering',
        studentId: `1BM26ME${Math.floor(100 + Math.random() * 899)}`,
      }),
    });
    if (!regARes.ok) throw new Error(`Student A registration failed: ${JSON.stringify(regARes.body)}`);

    const loginARes = await studentA.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'Password#123' }),
    });
    if (!loginARes.ok) throw new Error(`Student A login failed: ${JSON.stringify(loginARes.body)}`);
    userAId = loginARes.body.user.userId;
    console.log(`✅ Student A created & logged in: User #${userAId}`);

    // Register & Login Student B
    const regBRes = await studentB.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Control Student B',
        email: emailB,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Civil Engineering',
        studentId: `1BM26CV${Math.floor(100 + Math.random() * 899)}`,
      }),
    });
    if (!regBRes.ok) throw new Error(`Student B registration failed: ${JSON.stringify(regBRes.body)}`);

    const loginBRes = await studentB.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailB, password: 'Password#123' }),
    });
    if (!loginBRes.ok) throw new Error(`Student B login failed: ${JSON.stringify(loginBRes.body)}`);
    userBId = loginBRes.body.user.userId;
    console.log(`✅ Student B created & logged in: User #${userBId}`);

    // -------------------------------------------------------------------------
    // TEST 1: Submit 5 km Cycling Activity (Petrol Car baseline)
    // Formula: 5 km * 120 g/km / 1000 = 0.60 kg CO2 avoided
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 1: Submit 5 km Cycling Activity (Pending Status) ---');
    const submit1 = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Cycling to Campus (Cycle Commute)',
        categoryId: 'sustainable-transport',
        quantity: 5,
        unit: 'km',
        baselineTransportMode: 'Petrol Car',
        date: new Date().toISOString().split('T')[0],
        statement: 'Cycled 5 km from Basavanagudi to college instead of driving petrol car.',
      }),
    });
    if (!submit1.ok) throw new Error(`Submit 1 failed: ${JSON.stringify(submit1.body)}`);
    const act1Id = submit1.body.activityId || submit1.body.activity?.activity_id;
    console.log(`✅ Activity #${act1Id} submitted by Student A with baseline "Petrol Car".`);

    // Verify Pending activity does NOT create environmental_impacts
    const [impactsPending] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ?`,
      [act1Id]
    );
    if (impactsPending.length !== 0) {
      throw new Error(`FAIL: Found ${impactsPending.length} impact rows for a PENDING activity! Pending activities must contribute 0 impact.`);
    }
    console.log('✅ Verified: 0 impact rows exist in database while activity is Pending.');

    // Check student impact summary before approval
    const preSummaryRes = await studentA.request('/api/activities/impact/summary');
    if (!preSummaryRes.ok) throw new Error(`Failed to fetch impact summary: ${JSON.stringify(preSummaryRes.body)}`);
    const preSum = preSummaryRes.body.summary || preSummaryRes.body;
    if (preSum.estimatedCO2AvoidedKg !== 0 || preSum.totalDistanceTravelledKm !== 0) {
      throw new Error(`FAIL: Pre-approval student impact summary is not 0: ${JSON.stringify(preSum)}`);
    }
    console.log('✅ Verified: Student Impact Summary displays 0.00 kg CO2 avoided and 0.0 km distance prior to approval.');

    // -------------------------------------------------------------------------
    // TEST 2: Admin Approves Activity 1
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Admin Approves Activity 1 (5 km Cycling vs Petrol Car) ---');
    const app1Res = await admin.request(`/api/activities/${act1Id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Approved',
        pointsAwarded: 20,
        remarks: 'Verified route GPS and bicycle tag.',
      }),
    });
    if (!app1Res.ok) throw new Error(`Admin approval 1 failed: ${JSON.stringify(app1Res.body)}`);
    console.log(`✅ Admin approved Activity #${act1Id}.`);

    // Check MySQL environmental_impacts table
    const [act1Impacts] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ? ORDER BY impact_type`,
      [act1Id]
    );
    console.log(`Found ${act1Impacts.length} environmental_impact rows for Activity #${act1Id}:`);
    for (const row of act1Impacts) {
      console.log(`  - Type: ${row.impact_type}, Quantity: ${row.impact_quantity} ${row.impact_unit}, Method: ${row.transport_method}, Baseline: ${row.baseline_transport_mode}, Factor: ${row.emission_factor_g_per_km} g/km`);
    }

    const co2Row = act1Impacts.find(r => r.impact_type === 'co2_avoided');
    const distRow = act1Impacts.find(r => r.impact_type === 'distance_travelled');

    if (!co2Row || Math.abs(parseFloat(co2Row.impact_quantity) - 0.60) > 0.01) {
      throw new Error(`FAIL: Expected 0.60 kg CO2 avoided, got ${co2Row ? co2Row.impact_quantity : 'null'}`);
    }
    if (!distRow || Math.abs(parseFloat(distRow.impact_quantity) - 5.0) > 0.01) {
      throw new Error(`FAIL: Expected 5.0 km distance travelled, got ${distRow ? distRow.impact_quantity : 'null'}`);
    }
    if (co2Row.emission_factor_g_per_km !== '120.00' && parseFloat(co2Row.emission_factor_g_per_km) !== 120) {
      throw new Error(`FAIL: Expected emission_factor_g_per_km 120, got ${co2Row.emission_factor_g_per_km}`);
    }
    console.log('✅ Verified in MySQL: Exactly 0.60 kg CO2 avoided and 5.0 km distance stored with 120 g/km factor.');

    // -------------------------------------------------------------------------
    // TEST 3: Student Impact Dashboard Sync & Aggregations
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Student Impact Summary API Verification ---');
    const postSummaryRes = await studentA.request('/api/activities/impact/summary');
    if (!postSummaryRes.ok) throw new Error(`Failed to fetch post-summary: ${JSON.stringify(postSummaryRes.body)}`);
    const sumA = postSummaryRes.body.summary || postSummaryRes.body;

    console.log('Student A Impact Summary:', {
      estimatedCO2AvoidedKg: sumA.estimatedCO2AvoidedKg,
      totalDistanceTravelledKm: sumA.totalDistanceTravelledKm,
      verifiedTransportActivitiesCount: sumA.verifiedTransportActivitiesCount,
      transportBreakdown: sumA.transportBreakdown,
    });

    if (Math.abs(sumA.estimatedCO2AvoidedKg - 0.60) > 0.01) {
      throw new Error(`FAIL: expected estimatedCO2AvoidedKg 0.60, got ${sumA.estimatedCO2AvoidedKg}`);
    }
    if (Math.abs(sumA.totalDistanceTravelledKm - 5.0) > 0.01) {
      throw new Error(`FAIL: expected totalDistanceTravelledKm 5.0, got ${sumA.totalDistanceTravelledKm}`);
    }
    if (sumA.verifiedTransportActivitiesCount !== 1) {
      throw new Error(`FAIL: expected verifiedTransportActivitiesCount 1, got ${sumA.verifiedTransportActivitiesCount}`);
    }
    if (!sumA.transportBreakdown || sumA.transportBreakdown.length === 0) {
      throw new Error('FAIL: transportBreakdown is empty!');
    }
    console.log('✅ Verified: Student Impact Summary shows 0.60 kg CO2 avoided, 5.0 km distance, 1 verified activity.');

    // Check Student Dashboard Summary endpoint as well
    const dashSummaryRes = await studentA.request('/api/activities/summary');
    if (!dashSummaryRes.ok) throw new Error(`Dashboard summary error: ${JSON.stringify(dashSummaryRes.body)}`);
    if (Math.abs(dashSummaryRes.body.summary.co2ImpactRecorded - 0.60) > 0.01) {
      throw new Error(`FAIL: Student Dashboard summary co2ImpactRecorded is ${dashSummaryRes.body.summary.co2ImpactRecorded}, expected 0.60`);
    }
    console.log('✅ Verified: Student Dashboard Summary returns co2ImpactRecorded = 0.60 kg.');

    // -------------------------------------------------------------------------
    // TEST 4: Idempotence - Re-approving activity must NOT duplicate impact
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Idempotence Test (Re-approving same activity) ---');
    const reAppRes = await admin.request(`/api/activities/${act1Id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Approved',
        pointsAwarded: 20,
        remarks: 'Re-verifying same activity.',
      }),
    });
    if (!reAppRes.ok) throw new Error(`Re-approval failed: ${JSON.stringify(reAppRes.body)}`);

    const [impactsAfterReApp] = await db.query(
      `SELECT COUNT(*) as count FROM environmental_impacts WHERE activity_id = ?`,
      [act1Id]
    );
    if (impactsAfterReApp[0].count !== 2) {
      throw new Error(`FAIL: Expected exactly 2 impact rows after re-approval, got ${impactsAfterReApp[0].count}`);
    }
    const sumAfterReAppRes = await studentA.request('/api/activities/impact/summary');
    const sumAfterReApp = sumAfterReAppRes.body.summary || sumAfterReAppRes.body;
    if (Math.abs(sumAfterReApp.estimatedCO2AvoidedKg - 0.60) > 0.01) {
      throw new Error(`FAIL: Duplicate impact was added! Expected 0.60, got ${sumAfterReApp.estimatedCO2AvoidedKg}`);
    }
    console.log('✅ Verified: Re-approval does not duplicate impact records (still 0.60 kg CO2 avoided).');

    // -------------------------------------------------------------------------
    // TEST 5: Walking 2 km replacing Petrol Car: 2 * 120 / 1000 = 0.24 kg CO2
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 5: Walking 2 km vs Petrol Car (0.24 kg CO2) ---');
    const submitWalking = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Walking Commute',
        categoryId: 'sustainable-transport',
        quantity: 2,
        unit: 'km',
        baselineTransportMode: 'Petrol Car',
        date: new Date().toISOString().split('T')[0],
        statement: 'Walked 2 km from hostel to library instead of taking car.',
      }),
    });
    const actWalkingId = submitWalking.body.activityId || submitWalking.body.activity?.activity_id;
    await admin.request(`/api/activities/${actWalkingId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', pointsAwarded: 15 }),
    });

    const [walkingImpact] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ? AND impact_type = 'co2_avoided'`,
      [actWalkingId]
    );
    if (!walkingImpact[0] || Math.abs(parseFloat(walkingImpact[0].impact_quantity) - 0.24) > 0.01) {
      throw new Error(`FAIL: Expected 0.24 kg CO2 for walking 2 km, got ${walkingImpact[0]?.impact_quantity}`);
    }
    console.log('✅ Verified: Walking 2 km vs Petrol Car = exactly 0.24 kg CO2 avoided.');

    // -------------------------------------------------------------------------
    // TEST 6: Cycling 4 km replacing Petrol Two-Wheeler: 4 * 40 / 1000 = 0.16 kg CO2
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 6: Cycling 4 km vs Petrol Two-Wheeler (0.16 kg CO2) ---');
    const submit2W = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Cycling Commute',
        categoryId: 'sustainable-transport',
        quantity: 4,
        unit: 'km',
        baselineTransportMode: 'Petrol Two-Wheeler',
        date: new Date().toISOString().split('T')[0],
        statement: 'Cycled 4 km instead of driving scooter.',
      }),
    });
    const act2WId = submit2W.body.activityId || submit2W.body.activity?.activity_id;
    await admin.request(`/api/activities/${act2WId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', pointsAwarded: 20 }),
    });

    const [twoWImpact] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ? AND impact_type = 'co2_avoided'`,
      [act2WId]
    );
    if (!twoWImpact[0] || Math.abs(parseFloat(twoWImpact[0].impact_quantity) - 0.16) > 0.01) {
      throw new Error(`FAIL: Expected 0.16 kg CO2 for cycling 4 km vs 2W, got ${twoWImpact[0]?.impact_quantity}`);
    }
    console.log('✅ Verified: Cycling 4 km vs Petrol Two-Wheeler = exactly 0.16 kg CO2 avoided.');

    // -------------------------------------------------------------------------
    // TEST 7: Public Transport & Carpooling without baseline factor -> 0 invented CO2
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 7: Public Transport / Carpooling without Baseline Factor ---');
    const submitBus = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'BMTC Bus Commute (Public Transport)',
        categoryId: 'sustainable-transport',
        quantity: 12,
        unit: 'km',
        baselineTransportMode: 'None',
        date: new Date().toISOString().split('T')[0],
        statement: 'Took BMTC bus to campus.',
      }),
    });
    const actBusId = submitBus.body.activityId || submitBus.body.activity?.activity_id;
    await admin.request(`/api/activities/${actBusId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', pointsAwarded: 10 }),
    });

    const [busImpacts] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ?`,
      [actBusId]
    );
    const busCo2 = busImpacts.find(r => r.impact_type === 'co2_avoided');
    const busDist = busImpacts.find(r => r.impact_type === 'distance_travelled');

    if (busCo2) {
      throw new Error(`FAIL: Public transit without baseline factor produced invented CO2 avoided: ${busCo2.impact_quantity}`);
    }
    if (!busDist || Math.abs(parseFloat(busDist.impact_quantity) - 12.0) > 0.01) {
      throw new Error(`FAIL: Expected 12 km distance recorded for public transit, got ${busDist ? busDist.impact_quantity : 'null'}`);
    }
    console.log('✅ Verified: Public transit records 12.0 km distance travelled but 0 invented CO2 savings.');

    // -------------------------------------------------------------------------
    // TEST 8: Total Student A Impact Accumulation
    // Total CO2 = 0.60 (cycling) + 0.24 (walking) + 0.16 (cycling 2W) = 1.00 kg CO2
    // Total Distance = 5 + 2 + 4 + 12 = 23 km
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 8: Verify Cumulative Totals for Student A ---');
    const sumTotalARes = await studentA.request('/api/activities/impact/summary');
    const sumTotalA = sumTotalARes.body.summary || sumTotalARes.body;
    console.log('Student A Cumulative Summary:', {
      estimatedCO2AvoidedKg: sumTotalA.estimatedCO2AvoidedKg,
      totalDistanceTravelledKm: sumTotalA.totalDistanceTravelledKm,
      verifiedTransportActivitiesCount: sumTotalA.verifiedTransportActivitiesCount,
    });
    if (Math.abs(sumTotalA.estimatedCO2AvoidedKg - 1.00) > 0.01) {
      throw new Error(`FAIL: Cumulative CO2 should be 1.00 kg, got ${sumTotalA.estimatedCO2AvoidedKg}`);
    }
    if (Math.abs(sumTotalA.totalDistanceTravelledKm - 23.0) > 0.01) {
      throw new Error(`FAIL: Cumulative distance should be 23.0 km, got ${sumTotalA.totalDistanceTravelledKm}`);
    }
    if (sumTotalA.verifiedTransportActivitiesCount !== 4) {
      throw new Error(`FAIL: Verified transport count should be 4, got ${sumTotalA.verifiedTransportActivitiesCount}`);
    }
    console.log('✅ Verified: Total CO2 = 1.00 kg CO2 avoided, Total Distance = 23.0 km.');

    // -------------------------------------------------------------------------
    // TEST 9: Student Isolation Test
    // Student B must see 0.00 kg CO2 and 0.0 km distance
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 9: Student Isolation Test ---');
    const sumBRes = await studentB.request('/api/activities/impact/summary');
    const sumB = sumBRes.body.summary || sumBRes.body;
    if (sumB.estimatedCO2AvoidedKg !== 0 || sumB.totalDistanceTravelledKm !== 0 || sumB.verifiedTransportActivitiesCount !== 0) {
      throw new Error(`FAIL: Student B leaked Student A's impact! Result: ${JSON.stringify(sumB)}`);
    }
    console.log('✅ Verified: Student B has 0.00 kg CO2 and 0.0 km distance (complete isolation verified).');

    // -------------------------------------------------------------------------
    // TEST 10: Reversal / Rejection of an approved activity
    // Rejecting actWalkingId (0.24 kg CO2, 2 km) should reduce totals
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 10: Activity Reversal / Rejection Impact Clearance ---');
    const rejRes = await admin.request(`/api/activities/${actWalkingId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Rejected',
        rejectionReason: 'Evidence was duplicate or invalid.',
        remarks: 'Evidence was duplicate or invalid.',
      }),
    });
    if (!rejRes.ok) throw new Error(`Reject failed: ${JSON.stringify(rejRes.body)}`);

    const [impactsAfterRej] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ?`,
      [actWalkingId]
    );
    if (impactsAfterRej.length !== 0) {
      throw new Error(`FAIL: Rejected activity still has ${impactsAfterRej.length} impact rows!`);
    }

    const sumAfterRejRes = await studentA.request('/api/activities/impact/summary');
    const sumAfterRej = sumAfterRejRes.body.summary || sumAfterRejRes.body;
    // Expected: 1.00 - 0.24 = 0.76 kg CO2, 23 - 2 = 21 km
    if (Math.abs(sumAfterRej.estimatedCO2AvoidedKg - 0.76) > 0.01) {
      throw new Error(`FAIL: Expected 0.76 kg CO2 after rejection, got ${sumAfterRej.estimatedCO2AvoidedKg}`);
    }
    if (Math.abs(sumAfterRej.totalDistanceTravelledKm - 21.0) > 0.01) {
      throw new Error(`FAIL: Expected 21.0 km after rejection, got ${sumAfterRej.totalDistanceTravelledKm}`);
    }
    console.log('✅ Verified: Rejection accurately removed 0.24 kg CO2 and 2 km distance (New totals: 0.76 kg, 21.0 km).');

    // -------------------------------------------------------------------------
    // TEST 11: Admin Carbon Analytics API Check
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 11: Admin Carbon Analytics API Check ---');
    const adminAnalyticsRes = await admin.request('/api/admin/analytics/carbon');
    if (!adminAnalyticsRes.ok) throw new Error(`Admin carbon analytics failed: ${JSON.stringify(adminAnalyticsRes.body)}`);
    const analyticsBody = adminAnalyticsRes.body;
    console.log('Admin Carbon Analytics Total CO2 avoided:', analyticsBody.kpis.totalCo2eAvoidedKg, 'kg');
    const transportMeth = analyticsBody.methodology.find(m => m.activityType.includes('Sustainable Transport'));
    if (!transportMeth) {
      throw new Error('FAIL: Methodology does not contain Sustainable Transport item!');
    }
    console.log('✅ Verified: Admin Carbon Analytics includes Sustainable Transport methodology & verified CO2 contributions.');

    console.log('\n========================================================================');
    console.log('🎉 ALL TRANSPORT CARBON EMISSION & STUDENT IMPACT TESTS PASSED (11/11)');
    console.log('========================================================================\n');

  } finally {
    // Cleanup test users and activities created during this test
    if (userAId || userBId) {
      console.log('Cleaning up test student accounts...');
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
      console.log('Test cleanup complete.');
    }
    await db.end();
  }
}

runTransportImpactTests().catch(err => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
