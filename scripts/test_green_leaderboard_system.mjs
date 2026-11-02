import { pool } from '../backend/src/config/db.js';

async function runLeaderboardTests() {
  console.log('🧪 Starting EcoTrack Campus Green Leaderboard Verification Suite...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, detail = '') {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} ${detail ? `-> ${detail}` : ''}`);
      failed++;
    }
  }

  const ts = Date.now();
  const testStudentAEmail = `test_lead_a_${ts}@ecotrack.test`;
  const testStudentBEmail = `test_lead_b_${ts}@ecotrack.test`;
  const testStudentCEmail = `test_lead_c_${ts}@ecotrack.test`;

  let userAId = null;
  let userBId = null;
  let userCId = null;
  let actA1Id = null;
  let actA2Id = null;
  let actB1Id = null;
  let actC1Id = null;

  try {
    // --- STEP 1: Create 3 Isolated Test Students ---
    console.log('--- 1. Setting up 3 Test Students Across Departments ---');
    const [uARes] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, college, department)
       VALUES (?, ?, 'hash', 'student', 'BMS College', 'Dept-Mechanical')`,
      ['Student Alpha Mechanical', testStudentAEmail]
    );
    userAId = uARes.insertId;

    const [uBRes] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, college, department)
       VALUES (?, ?, 'hash', 'student', 'BMS College', 'Dept-Electrical')`,
      ['Student Beta Electrical', testStudentBEmail]
    );
    userBId = uBRes.insertId;

    const [uCRes] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, college, department)
       VALUES (?, ?, 'hash', 'student', 'BMS College', 'Dept-Civil')`,
      ['Student Gamma Civil', testStudentCEmail]
    );
    userCId = uCRes.insertId;

    assert(userAId && userBId && userCId, '3 test students created in MySQL with distinct departments');

    // --- STEP 2: Submit and Approve Activities per Phase 8 Spec ---
    console.log('\n--- 2. Submitting and Approving Specified Activities ---');

    // Student A: Activity 1 (10 pts), Activity 2 (15 pts) -> Total 25 pts
    const [actA1] = await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, points_awarded)
       VALUES (?, 'waste-recycling', 'Waste & Recycling', 'Plastic Recycling Drive', 'Plastic recycled', '5', 'kg', '2026-11-02', 'Approved', 10)`,
      [userAId]
    );
    actA1Id = actA1.insertId;
    await pool.query(
      `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by)
       VALUES (?, 'Activity Reward', 10, 'activity', ?, '10 points awarded', 'Activity approval', 2)`,
      [userAId, `ACT${String(actA1Id).padStart(3, '0')}`]
    );

    const [actA2] = await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, points_awarded)
       VALUES (?, 'sustainable-transport', 'Sustainable Transport', 'Public Transit Commute', 'Bus journey', '15', 'km', '2026-11-02', 'Approved', 15)`,
      [userAId]
    );
    actA2Id = actA2.insertId;
    await pool.query(
      `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by)
       VALUES (?, 'Activity Reward', 15, 'activity', ?, '15 points awarded', 'Activity approval', 2)`,
      [userAId, `ACT${String(actA2Id).padStart(3, '0')}`]
    );

    // Student B: Activity 3 (20 pts) -> Total 20 pts
    const [actB1] = await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, points_awarded)
       VALUES (?, 'tree-planting', 'Tree Planting & Biodiversity', 'Planted Sapling', 'Tree plantation', '2', 'trees', '2026-11-02', 'Approved', 20)`,
      [userBId]
    );
    actB1Id = actB1.insertId;
    await pool.query(
      `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, calculation_details, reason, created_by)
       VALUES (?, 'Activity Reward', 20, 'activity', ?, '20 points awarded', 'Activity approval', 2)`,
      [userBId, `ACT${String(actB1Id).padStart(3, '0')}`]
    );

    // Student C: Activity 4 (Pending, 0 earned pts)
    const [actC1] = await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, points_awarded)
       VALUES (?, 'energy-water', 'Energy & Water Conservation', 'LED Lighting Replacement', 'Lighting', '3', 'bulbs', '2026-11-02', 'Pending', 0)`,
      [userCId]
    );
    actC1Id = actC1.insertId;

    // --- STEP 3: Verify All-Time Leaderboard via API ---
    console.log('\n--- 3. Verifying All-Time Campus Leaderboard API ---');
    const allRes = await fetch('http://localhost:5001/api/leaderboard?period=all');
    assert(allRes.status === 200, 'HTTP GET /api/leaderboard returned 200 OK');
    const allData = await allRes.json();

    assert(allData.success === true, 'Response success is true');
    assert(Array.isArray(allData.rankings), 'Response rankings is an array');

    // Find test students in rankings
    const rankA = allData.rankings.find((r) => r.user_id === userAId);
    const rankB = allData.rankings.find((r) => r.user_id === userBId);
    const rankC = allData.rankings.find((r) => r.user_id === userCId);

    assert(rankA && rankA.points === 25, `Student A has 25 points (got ${rankA?.points})`);
    assert(rankA && rankA.approved_activities === 2, `Student A has 2 approved activities (got ${rankA?.approved_activities})`);
    assert(rankB && rankB.points === 20, `Student B has 20 points (got ${rankB?.points})`);
    assert(rankB && rankB.approved_activities === 1, `Student B has 1 approved activity (got ${rankB?.approved_activities})`);
    assert(!rankC, 'Student C with 0 earned points is excluded from ranked list per earned-points policy');

    // Verify relative rank: Student A ranks above Student B
    assert(rankA.rank < rankB.rank, `Student A (Rank #${rankA.rank}) ranks above Student B (Rank #${rankB.rank})`);

    // Verify all-time user list includes Student C with 0 points
    const userCInAll = allData.users.find((u) => u.user_id === userCId);
    assert(userCInAll && userCInAll.points === 0, 'Student C is present in all users list with points = 0');

    // --- STEP 4: Department Filtering ---
    console.log('\n--- 4. Verifying Department Filtering ---');
    const deptMechRes = await fetch('http://localhost:5001/api/leaderboard?department=Dept-Mechanical');
    const deptMechData = await deptMechRes.json();
    assert(
      deptMechData.rankings.length === 1 && deptMechData.rankings[0].user_id === userAId,
      'Department filter "Dept-Mechanical" returns only Student A at Rank #1'
    );

    const deptElecRes = await fetch('http://localhost:5001/api/leaderboard?department=Dept-Electrical');
    const deptElecData = await deptElecRes.json();
    assert(
      deptElecData.rankings.length === 1 && deptElecData.rankings[0].user_id === userBId,
      'Department filter "Dept-Electrical" returns only Student B at Rank #1'
    );

    const deptCivilRes = await fetch('http://localhost:5001/api/leaderboard?department=Dept-Civil');
    const deptCivilData = await deptCivilRes.json();
    assert(
      deptCivilData.rankings.length === 0,
      'Department filter "Dept-Civil" returns 0 ranked students (Student C has 0 earned points)'
    );

    // --- STEP 5: Time Period Filtering (monthly, yearly, all) ---
    console.log('\n--- 5. Verifying Time Period Filtering ---');
    const monthlyRes = await fetch('http://localhost:5001/api/leaderboard?period=monthly');
    const monthlyData = await monthlyRes.json();
    const monthlyA = monthlyData.rankings.find((r) => r.user_id === userAId);
    assert(monthlyA && monthlyA.points === 25, 'This Month filter includes activities created this month (25 pts)');

    const yearlyRes = await fetch('http://localhost:5001/api/leaderboard?period=yearly');
    const yearlyData = await yearlyRes.json();
    const yearlyA = yearlyData.rankings.find((r) => r.user_id === userAId);
    assert(yearlyA && yearlyA.points === 25, 'This Year filter includes activities created this year (25 pts)');

    // --- STEP 6: Duplicate Approval Prevention & Reversals ---
    console.log('\n--- 6. Duplicate Approval Prevention & Reversals ---');
    // Simulate approval reversal on Student A's activity 1 (-10 pts)
    await pool.query(
      `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, reason, created_by)
       VALUES (?, 'Reversal', -10, 'activity', ?, 'Status changed to Rejected', 2)`,
      [userAId, `ACT${String(actA1Id).padStart(3, '0')}`]
    );
    const postReversalRes = await fetch('http://localhost:5001/api/leaderboard?period=all');
    const postReversalData = await postReversalRes.json();
    const postRevA = postReversalData.rankings.find((r) => r.user_id === userAId);
    const postRevB = postReversalData.rankings.find((r) => r.user_id === userBId);

    assert(postRevA && postRevA.points === 15, `Student A points decreased to 15 after reversal (got ${postRevA?.points})`);
    assert(postRevB && postRevB.points === 20, 'Student B points remained 20');
    assert(postRevB.rank < postRevA.rank, `Student B (Rank #${postRevB.rank}) now ranks above Student A (Rank #${postRevA.rank})`);

    // --- STEP 7: Admin Manual Points Adjustment ---
    console.log('\n--- 7. Admin Manual Points Adjustment ---');
    // Add manual adjustment +15 to Student A (now total 30 pts)
    await pool.query(
      `INSERT INTO points_transactions (user_id, transaction_type, points_delta, reference_type, reference_id, reason, created_by)
       VALUES (?, 'Manual Adjustment', 15, 'adjustment', 'ADJ999', 'Bonus award for campus drive', 2)`,
      [userAId]
    );
    const postAdjRes = await fetch('http://localhost:5001/api/leaderboard?period=all');
    const postAdjData = await postAdjRes.json();
    const postAdjA = postAdjData.rankings.find((r) => r.user_id === userAId);
    const postAdjB = postAdjData.rankings.find((r) => r.user_id === userBId);

    assert(postAdjA && postAdjA.points === 30, `Student A points updated to 30 with manual adjustment (got ${postAdjA?.points})`);
    assert(postAdjA && postAdjB && postAdjA.rank < postAdjB.rank, `Student A (Rank #${postAdjA?.rank}) reclaimed higher rank than Student B (Rank #${postAdjB?.rank})`);

    const deptAdjRes = await fetch('http://localhost:5001/api/leaderboard?department=Dept-Mechanical');
    const deptAdjData = await deptAdjRes.json();
    assert(deptAdjData.rankings[0]?.user_id === userAId && deptAdjData.rankings[0]?.rank === 1, 'Student A is Rank #1 in Dept-Mechanical');

    // --- STEP 8: Exclude Administrators from Leaderboard ---
    console.log('\n--- 8. Verify Administrator Exclusion ---');
    const adminInRankings = postAdjData.rankings.some((r) => r.email === 'admin@ecotrack.demo' || r.role === 'admin');
    assert(!adminInRankings, 'Administrators are strictly excluded from student leaderboard rankings');

    // --- STEP 9: Codebase Integrity Check on LeaderboardPlaceholder.jsx ---
    console.log('\n--- 9. Frontend Component Integrity Check ---');
    const fs = await import('fs/promises');
    const lbContent = await fs.readFile('src/components/LeaderboardPlaceholder.jsx', 'utf-8');

    assert(!lbContent.includes('getStoredActivities'), 'LeaderboardPlaceholder does NOT use fake getStoredActivities/localStorage');
    assert(lbContent.includes('Campus Green Leaderboard'), 'Header "Campus Green Leaderboard" is preserved');
    assert(lbContent.includes('All Time') && lbContent.includes('This Month') && lbContent.includes('This Year'), 'Time period filters present');
    assert(lbContent.includes('All Departments'), 'Department filter dropdown present');
    assert(lbContent.includes('All Student Standings'), 'All Student Standings table present');
    assert(lbContent.includes('Rank') && lbContent.includes('Student') && lbContent.includes('Department') && lbContent.includes('Eco Points'), 'Required columns present in standings table');
    assert(lbContent.includes('ecotrack:data-updated'), 'Real-time synchronization listener ecotrack:data-updated is registered');

    // --- CLEANUP ---
    console.log('\n--- Cleanup: Removing isolated test records ---');
    await pool.query(`DELETE FROM points_transactions WHERE user_id IN (?, ?, ?)`, [userAId, userBId, userCId]);
    await pool.query(`DELETE FROM activities WHERE user_id IN (?, ?, ?)`, [userAId, userBId, userCId]);
    await pool.query(`DELETE FROM users WHERE user_id IN (?, ?, ?)`, [userAId, userBId, userCId]);
    console.log('✅ Isolated test records cleanly removed.');

    console.log(`\n========================================`);
    console.log(`Total tests passed: ${passed}`);
    console.log(`Total tests failed: ${failed}`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    if (userAId || userBId || userCId) {
      await pool.query(`DELETE FROM points_transactions WHERE user_id IN (?, ?, ?)`, [userAId, userBId, userCId]);
      await pool.query(`DELETE FROM activities WHERE user_id IN (?, ?, ?)`, [userAId, userBId, userCId]);
      await pool.query(`DELETE FROM users WHERE user_id IN (?, ?, ?)`, [userAId, userBId, userCId]);
    }
    process.exit(1);
  }
}

runLeaderboardTests();
