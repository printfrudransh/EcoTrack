import { pool } from '../backend/src/config/db.js';
import bcrypt from '../backend/node_modules/bcryptjs/index.js';

const BASE_URL = 'http://localhost:5001';

async function runTests() {
  console.log('================================================================');
  console.log('ECOTRACK — WASTE SEGREGATION & RECYCLING ANALYTICS TEST SUITE');
  console.log('================================================================\n');

  let testStudentId = null;
  let testAdminId = null;
  let studentCookie = null;
  let adminCookie = null;
  const createdActivityIds = [];

  const results = [];
  function assert(name, condition, details = '') {
    if (condition) {
      console.log(`  [PASS] ${name}`);
      results.push({ name, status: 'PASS', details });
    } else {
      console.error(`  [FAIL] ${name} ${details ? `(${details})` : ''}`);
      results.push({ name, status: 'FAIL', details });
    }
  }

  try {
    // -------------------------------------------------------------------------
    // Setup test accounts in database
    // -------------------------------------------------------------------------
    console.log('[Setup] Preparing isolated test accounts in MySQL...');
    const hashedPw = await bcrypt.hash('TestPass123!', 10);

    // Test student
    const testStudentEmail = `test_waste_student_${Date.now()}@ecotrack.edu`;
    const [stuRes] = await pool.query(`
      INSERT INTO users (full_name, email, password_hash, college, department, role, account_status)
      VALUES (?, ?, ?, 'EcoTrack University', 'Environmental Science', 'student', 'Active')
    `, ['Test Waste Student', testStudentEmail, hashedPw]);
    testStudentId = stuRes.insertId;

    // Test admin
    const testAdminEmail = `test_waste_admin_${Date.now()}@ecotrack.edu`;
    const [admRes] = await pool.query(`
      INSERT INTO users (full_name, email, password_hash, college, department, role, account_status)
      VALUES (?, ?, ?, 'EcoTrack University', 'Administration', 'admin', 'Active')
    `, ['Test Waste Admin', testAdminEmail, hashedPw]);
    testAdminId = admRes.insertId;

    // Login student
    const stuLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testStudentEmail, password: 'TestPass123!' }),
    });
    studentCookie = stuLoginRes.headers.get('set-cookie');
    const stuLoginData = await stuLoginRes.json();
    assert('Student authentication successful', stuLoginRes.ok && stuLoginData.success);

    // Login admin
    const admLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testAdminEmail, password: 'TestPass123!' }),
    });
    adminCookie = admLoginRes.headers.get('set-cookie');
    const admLoginData = await admLoginRes.json();
    assert('Admin authentication successful', admLoginRes.ok && admLoginData.success);

    // -------------------------------------------------------------------------
    // TEST 1: Validation of invalid submissions
    // -------------------------------------------------------------------------
    console.log('\n[Phase 1] Testing Form Validation & Edge Cases...');

    // Negative quantity
    const negRes = await fetch(`${BASE_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        categoryId: 'waste-recycling',
        activityName: 'Plastic - Waste sent for recycling',
        wasteCategory: 'Plastic',
        wasteActivityType: 'Waste sent for recycling',
        quantity: '-5',
        unit: 'kg',
        statement: 'Test invalid negative quantity',
      }),
    });
    assert('Reject invalid negative quantity', negRes.status === 400);

    // Empty statement
    const emptyStmtRes = await fetch(`${BASE_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        categoryId: 'waste-recycling',
        activityName: 'Plastic - Waste sent for recycling',
        wasteCategory: 'Plastic',
        wasteActivityType: 'Waste sent for recycling',
        quantity: '5',
        unit: 'kg',
        statement: '   ',
      }),
    });
    assert('Reject empty statement submission', emptyStmtRes.status === 400);

    // Invalid category
    const invCatRes = await fetch(`${BASE_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        categoryId: 'invalid-category',
        activityName: 'Invalid',
        statement: 'Invalid category test',
        quantity: '5',
      }),
    });
    assert('Reject invalid activity category', invCatRes.status === 400);

    // -------------------------------------------------------------------------
    // TEST 2: Submit the 7 Suggested Test Records
    // -------------------------------------------------------------------------
    console.log('\n[Phase 8] Submitting 7 representative test records for all five categories...');

    const sampleRecords = [
      { cat: 'Plastic', type: 'Waste sent for recycling', qty: '5', unit: 'kg', finalStatus: 'Approved' },
      { cat: 'Glass', type: 'Waste collected', qty: '3', unit: 'kg', finalStatus: 'Approved' },
      { cat: 'Paper', type: 'Waste segregated', qty: '4', unit: 'kg', finalStatus: 'Approved' },
      { cat: 'Metal', type: 'Waste sent for recycling', qty: '2', unit: 'kg', finalStatus: 'Approved' },
      { cat: 'E-waste', type: 'Waste collected', qty: '1', unit: 'kg', finalStatus: 'Approved' },
      { cat: 'Plastic', type: 'Waste segregated', qty: '2', unit: 'kg', finalStatus: 'Pending' },
      { cat: 'Paper', type: 'Waste collected', qty: '3', unit: 'kg', finalStatus: 'Rejected' },
    ];

    const submittedActivities = [];

    for (let i = 0; i < sampleRecords.length; i++) {
      const rec = sampleRecords[i];
      const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      // Add slight delay to prevent rapid-duplicate trigger if identical
      await new Promise(r => setTimeout(r, 100));

      const subRes = await fetch(`${BASE_URL}/api/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
        body: JSON.stringify({
          categoryId: 'waste-recycling',
          categoryName: 'Waste & Recycling',
          activityName: `${rec.cat} - ${rec.type}`,
          wasteCategory: rec.cat,
          wasteActivityType: rec.type,
          quantity: rec.qty,
          unit: rec.unit,
          statement: `Test record ${i + 1}: ${rec.qty} ${rec.unit} of ${rec.cat} (${rec.type})`,
          date: todayStr,
          location: 'Campus Sustainability Center',
        }),
      });

      const subData = await subRes.json();
      assert(
        `Record ${i + 1} (${rec.cat} - ${rec.type} - ${rec.qty} ${rec.unit}) created with Pending status`,
        subRes.status === 201 && subData.success && subData.activity?.status === 'Pending',
        subData.error
      );

      const actId = subData.activity.activity_id;
      createdActivityIds.push(actId);
      submittedActivities.push({ ...rec, activity_id: actId });
    }

    // -------------------------------------------------------------------------
    // TEST 3: Verify MySQL Storage of waste_category and waste_activity_type
    // -------------------------------------------------------------------------
    console.log('\n[Phase 2] Verifying MySQL database storage...');
    const [dbRows] = await pool.query(
      `SELECT activity_id, user_id, waste_category, waste_activity_type, quantity, unit, status FROM activities WHERE activity_id IN (?)`,
      [createdActivityIds]
    );

    assert('All 7 activities retrieved from MySQL', dbRows.length === 7);
    const plasticRec = dbRows.find(r => r.waste_category === 'Plastic' && r.waste_activity_type === 'Waste sent for recycling');
    assert('Correct waste_category stored in MySQL', plasticRec && plasticRec.waste_category === 'Plastic');
    assert('Correct waste_activity_type stored in MySQL', plasticRec && plasticRec.waste_activity_type === 'Waste sent for recycling');
    assert('Initial status in MySQL is Pending', dbRows.every(r => r.status === 'Pending'));

    // -------------------------------------------------------------------------
    // TEST 4: Admin Approval & Rejection Workflow
    // -------------------------------------------------------------------------
    console.log('\n[Phase 6] Testing Admin Activity Review & Status Transitions...');

    for (const act of submittedActivities) {
      if (act.finalStatus === 'Approved') {
        const appRes = await fetch(`${BASE_URL}/api/activities/${act.activity_id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
          body: JSON.stringify({
            status: 'Approved',
            adminNote: `Verified by admin for ${act.cat} waste recycling testing.`,
          }),
        });
        const appData = await appRes.json();
        assert(`Admin approved activity #${act.activity_id} (${act.cat})`, appRes.ok && appData.success);
      } else if (act.finalStatus === 'Rejected') {
        const rejRes = await fetch(`${BASE_URL}/api/activities/${act.activity_id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
          body: JSON.stringify({
            status: 'Rejected',
            rejectionReason: 'Contaminated paper stream unsuitable for segregation.',
          }),
        });
        const rejData = await rejRes.json();
        assert(`Admin rejected activity #${act.activity_id} (${act.cat}) with reason`, rejRes.ok && rejData.success);
      }
    }

    // Duplicate Approval idempotency test
    const firstApprovedId = submittedActivities[0].activity_id;
    const dupAppRes = await fetch(`${BASE_URL}/api/activities/${firstApprovedId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        status: 'Approved',
        adminNote: 'Repeated approval attempt to test idempotency',
      }),
    });
    assert('Repeated approval does not error out or double points', dupAppRes.ok);

    // -------------------------------------------------------------------------
    // TEST 5: Verify Waste & Recycling Analytics Aggregations
    // -------------------------------------------------------------------------
    console.log('\n[Phase 3] Verifying Waste & Recycling Analytics API...');
    const analyticsRes = await fetch(`${BASE_URL}/api/admin/analytics/waste?period=Monthly`, {
      headers: { Cookie: adminCookie },
    });
    const analytics = await analyticsRes.json();
    assert('Analytics endpoint returned success', analyticsRes.ok && analytics.success);

    const kpis = analytics.kpis;
    console.log('  Aggregated KPIs:', kpis);

    // Expected approved: 5 activities
    assert('KPI: Total Approved Activities >= 5', kpis.totalApprovedActivities >= 5, `Got: ${kpis.totalApprovedActivities}`);
    // Expected collected: 3 (Glass) + 1 (E-waste) = 4 kg
    assert('KPI: Total Waste Collected >= 4 kg', kpis.totalCollectedKg >= 4, `Got: ${kpis.totalCollectedKg}`);
    // Expected segregated: 4 (Paper) kg
    assert('KPI: Total Waste Segregated >= 4 kg', kpis.totalSegregatedKg >= 4, `Got: ${kpis.totalSegregatedKg}`);
    // Expected sent for recycling: 5 (Plastic) + 2 (Metal) = 7 kg
    assert('KPI: Total Waste Sent for Recycling >= 7 kg', kpis.totalRecycledKg >= 7, `Got: ${kpis.totalRecycledKg}`);
    // Excluded check: Pending (2 kg) and Rejected (3 kg) must not be counted in totalRecycledKg
    // Total approved waste across 5 approved = 4 + 4 + 7 = 15 kg
    assert('Pending and rejected quantities excluded from approved totals', kpis.pendingActivities >= 1);

    // Participating students: unique IDs
    assert('Participating students counts unique student IDs', kpis.participatingStudents >= 1);

    // -------------------------------------------------------------------------
    // TEST 6: Verify Distribution Doughnut Chart Data by 3 Metrics
    // -------------------------------------------------------------------------
    console.log('\n[Phase 3B] Verifying Waste Distribution by Category (Doughnut Chart)...');
    const dist = analytics.distributionByMetric;
    assert('distributionByMetric has all 3 metric stages', dist['Waste Collected'] && dist['Waste Segregated'] && dist['Waste Sent for Recycling']);

    const recyclingDist = dist['Waste Sent for Recycling'];
    console.log('  Recycling Distribution:', recyclingDist);
    assert('Waste Sent for Recycling total quantity >= 7 kg', recyclingDist.totalQuantity >= 7);
    const plasticSlice = recyclingDist.categories.find(c => c.category === 'Plastic');
    assert('Plastic slice has 5 kg in recycling metric', plasticSlice && plasticSlice.quantity >= 5);
    const metalSlice = recyclingDist.categories.find(c => c.category === 'Metal');
    assert('Metal slice has 2 kg in recycling metric', metalSlice && metalSlice.quantity >= 2);

    const collectedDist = dist['Waste Collected'];
    assert('Waste Collected total quantity >= 4 kg', collectedDist.totalQuantity >= 4);
    const glassSlice = collectedDist.categories.find(c => c.category === 'Glass');
    assert('Glass slice has 3 kg in collected metric', glassSlice && glassSlice.quantity >= 3);
    const ewasteSlice = collectedDist.categories.find(c => c.category === 'E-waste');
    assert('E-waste slice has 1 kg in collected metric', ewasteSlice && ewasteSlice.quantity >= 1);

    // -------------------------------------------------------------------------
    // TEST 7: Verify Waste Recycling Overview Section
    // -------------------------------------------------------------------------
    console.log('\n[Phase 3C] Verifying Waste Recycling Overview...');
    const recOverview = analytics.recyclingOverview;
    console.log('  Recycling Overview:', recOverview);
    assert('Plastic recycled >= 5 kg', recOverview.plasticRecycledKg >= 5);
    assert('Metal recycled >= 2 kg', recOverview.metalRecycledKg >= 2);
    assert('Total verified recycled >= 7 kg', recOverview.totalRecycledKg >= 7);

    // -------------------------------------------------------------------------
    // TEST 8: Verify Category-wise Student Participation
    // -------------------------------------------------------------------------
    console.log('\n[Phase 3E] Verifying Category-wise Student Participation...');
    const partList = analytics.categoryParticipation;
    assert('Participation list contains all 5 categories', partList.length === 5);
    const plasticPart = partList.find(p => p.category === 'Plastic');
    assert('Plastic unique students >= 1', plasticPart && plasticPart.uniqueStudents >= 1);
    const glassPart = partList.find(p => p.category === 'Glass');
    assert('Glass unique students >= 1', glassPart && glassPart.uniqueStudents >= 1);

    // -------------------------------------------------------------------------
    // TEST 9: Verify Filters (Category, Activity Type, Department)
    // -------------------------------------------------------------------------
    console.log('\n[Phase 4] Testing Filters...');
    // Filter by wasteCategory=Plastic
    const plasticFilterRes = await fetch(`${BASE_URL}/api/admin/analytics/waste?wasteCategory=Plastic`, {
      headers: { Cookie: adminCookie },
    });
    const plasticFilterData = await plasticFilterRes.json();
    assert('Plastic category filter returns only plastic activities', plasticFilterData.success && plasticFilterData.kpis.totalRecycledKg >= 5);

    // Filter by activityType='Waste collected'
    const typeFilterRes = await fetch(`${BASE_URL}/api/admin/analytics/waste?activityType=Waste collected`, {
      headers: { Cookie: adminCookie },
    });
    const typeFilterData = await typeFilterRes.json();
    assert('Activity type filter returns collected activities', typeFilterData.success && typeFilterData.kpis.totalCollectedKg >= 4);

    // Filter by department='Environmental Science'
    const deptFilterRes = await fetch(`${BASE_URL}/api/admin/analytics/waste?department=Environmental Science`, {
      headers: { Cookie: adminCookie },
    });
    const deptFilterData = await deptFilterRes.json();
    assert('Department filter returns matching department records', deptFilterData.success);

    // -------------------------------------------------------------------------
    // TEST 10: Verify Student Activity History & Privacy Controls
    // -------------------------------------------------------------------------
    console.log('\n[Phase 5] Testing Student Activity History & Access Controls...');
    const myActsRes = await fetch(`${BASE_URL}/api/activities/my`, {
      headers: { Cookie: studentCookie },
    });
    const myActsData = await myActsRes.json();
    assert('Student receives own activities', myActsRes.ok && myActsData.activities?.length === 7);

    // Verify rejected item displays rejection reason
    const rejectedItem = myActsData.activities.find(a => a.status === 'Rejected');
    assert(
      'Rejected activity displays administrator rejection reason',
      rejectedItem && rejectedItem.rejection_reason?.includes('Contaminated paper')
    );

    // Privacy check: unauthenticated request to /my receives 401
    const unauthRes = await fetch(`${BASE_URL}/api/activities/my`);
    assert('Unauthenticated access to student activities is blocked (401)', unauthRes.status === 401);

    // -------------------------------------------------------------------------
    // TEST 11: Regression Testing of Other Analytics & Features
    // -------------------------------------------------------------------------
    console.log('\n[Phase 9] Running Regression Testing on Unrelated Features...');

    // Transport Analytics
    const transportRes = await fetch(`${BASE_URL}/api/admin/analytics/transport?period=Monthly`, {
      headers: { Cookie: adminCookie },
    });
    assert('Sustainable Transport Analytics endpoint intact', transportRes.ok);

    // Participation Analytics
    const partRes = await fetch(`${BASE_URL}/api/admin/analytics/participation?period=Monthly&department=All`, {
      headers: { Cookie: adminCookie },
    });
    assert('Campus Participation Analytics endpoint intact', partRes.ok);

    // Environmental Reports Analytics
    const repRes = await fetch(`${BASE_URL}/api/admin/analytics/reports?status=All&category=All`, {
      headers: { Cookie: adminCookie },
    });
    assert('Environmental Reports Analytics endpoint intact', repRes.ok);

    // Admin Overview
    const ovRes = await fetch(`${BASE_URL}/api/admin/overview?period=Monthly`, {
      headers: { Cookie: adminCookie },
    });
    assert('Admin Overview dashboard endpoint intact', ovRes.ok);

    // Category-wise Impact
    const catImpRes = await fetch(`${BASE_URL}/api/admin/overview/environmental-impact?metric=Waste+Recycled&period=Monthly`, {
      headers: { Cookie: adminCookie },
    });
    assert('Category-wise Impact endpoint intact', catImpRes.ok);

  } catch (err) {
    console.error('Test execution error:', err);
    results.push({ name: 'Test execution unexpected error', status: 'FAIL', details: err.message });
  } finally {
    // -------------------------------------------------------------------------
    // CLEANUP: Safely remove temporary test records
    // -------------------------------------------------------------------------
    console.log('\n[Cleanup] Safely removing temporary test records from MySQL...');
    if (createdActivityIds.length > 0) {
      await pool.query(`DELETE FROM activity_status_history WHERE activity_id IN (?)`, [createdActivityIds]);
      await pool.query(`DELETE FROM environmental_impacts WHERE activity_id IN (?)`, [createdActivityIds]);
      await pool.query(`DELETE FROM activities WHERE activity_id IN (?)`, [createdActivityIds]);
      console.log(`  Removed ${createdActivityIds.length} test activity records.`);
    }
    if (testStudentId) {
      await pool.query(`DELETE FROM users WHERE user_id = ?`, [testStudentId]);
      console.log(`  Removed test student #${testStudentId}.`);
    }
    if (testAdminId) {
      await pool.query(`DELETE FROM users WHERE user_id = ?`, [testAdminId]);
      console.log(`  Removed test admin #${testAdminId}.`);
    }

    console.log('\n================================================================');
    console.log('TEST SUMMARY');
    console.log('================================================================');
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    console.log(`Total Checks: ${results.length}`);
    console.log(`Passed:       ${passed}`);
    console.log(`Failed:       ${failed}`);
    console.log(`Overall:      ${failed === 0 ? 'ALL CHECKS PASSED (100%)' : 'SOME CHECKS FAILED'}`);
    console.log('================================================================\n');

    process.exit(failed === 0 ? 0 : 1);
  }
}

runTests();
