import { pool } from '../backend/src/config/db.js';
import { getStudentImpactSummary } from '../backend/src/services/environmentalImpactService.js';

async function runTests() {
  console.log('🧪 Starting Student Impact Doughnut Charts & Cards Verification Suite...\n');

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

  try {
    // Setup isolated test student
    const testEmail = `test_doughnut_${Date.now()}@ecotrack.test`;
    const [userRes] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, college) VALUES (?, ?, ?, ?, ?)`,
      ['Test Doughnut Student', testEmail, 'fakehash', 'Student', 'EcoTrack Campus']
    );
    const userId = userRes.insertId;

    // Test 1: Empty state for student with no approved activities
    console.log('\n--- 1. Empty State Validation ---');
    const emptySummary = await getStudentImpactSummary(userId);
    assert(emptySummary.totalApprovedActivities === 0, 'Empty state: totalApprovedActivities is 0');
    assert(emptySummary.totalApprovedWasteKg === 0, 'Empty state: totalApprovedWasteKg is 0');
    assert(
      emptySummary.activityDistribution.every((c) => c.approvedActivityCount === 0 && c.percentage === 0),
      'Empty state: all 5 activity distribution categories have count 0 and percentage 0'
    );
    assert(
      emptySummary.wasteSegregation.every((w) => w.approvedQuantity === 0 && w.percentage === 0),
      'Empty state: all waste segregation categories have quantity 0 and percentage 0'
    );

    // Test 2: Pending and rejected activities should NOT be included in charts
    console.log('\n--- 2. Pending and Rejected Activities Exclusion ---');
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'waste-recycling', 'Waste & Recycling', 'Pending Plastic', 'Test pending', '10', 'kg', '2026-11-02', 'Pending', 'Plastic']
    );
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'tree-planting', 'Tree Planting & Biodiversity', 'Rejected Tree', 'Test rejected', '5', 'saplings', '2026-11-02', 'Rejected', null]
    );

    const pendingSummary = await getStudentImpactSummary(userId);
    assert(pendingSummary.totalApprovedActivities === 0, 'Pending and Rejected activities not counted in totalApprovedActivities');
    assert(pendingSummary.totalApprovedWasteKg === 0, 'Pending waste not counted in totalApprovedWasteKg');

    // Test 3: Approved activities across all 5 standard categories
    console.log('\n--- 3. Activity Distribution Across 5 Categories ---');
    // Waste: 2 approved
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'waste-recycling', 'Waste & Recycling', 'Approved Plastic', 'Plastic recycling', '5', 'kg', '2026-11-02', 'Approved', 'Plastic']
    );
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'waste-recycling', 'Waste & Recycling', 'Approved Glass', 'Glass recycling', '3', 'kg', '2026-11-02', 'Approved', 'Glass']
    );
    // Tree planting: 1 approved
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'tree-planting', 'Tree Planting & Biodiversity', 'Approved Trees', 'Planted trees', '2', 'saplings', '2026-11-02', 'Approved']
    );
    // Sustainable transport: 1 approved
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, baseline_transport_mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'sustainable-transport', 'Sustainable Transport', 'Cycling commute', 'Commute', '10', 'km', '2026-11-02', 'Approved', 'petrol_car']
    );
    // Energy & Water: 1 approved
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'energy-water', 'Energy & Water Conservation', 'LED Lighting', 'Energy save', '4', 'hours', '2026-11-02', 'Approved']
    );
    // Community: 1 approved
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'community-awareness', 'Community & Awareness', 'Eco Workshop', 'Awareness workshop', '1', 'session', '2026-11-02', 'Approved']
    );

    const approvedSummary = await getStudentImpactSummary(userId);
    // Total approved activities = 2 + 1 + 1 + 1 + 1 = 6
    assert(approvedSummary.totalApprovedActivities === 6, `Total approved activities is 6 (got ${approvedSummary.totalApprovedActivities})`);

    const wasteCat = approvedSummary.activityDistribution.find((c) => c.categoryId === 'waste-recycling');
    const treeCat = approvedSummary.activityDistribution.find((c) => c.categoryId === 'tree-planting');
    const transCat = approvedSummary.activityDistribution.find((c) => c.categoryId === 'sustainable-transport');
    const energyCat = approvedSummary.activityDistribution.find((c) => c.categoryId === 'energy-water');
    const commCat = approvedSummary.activityDistribution.find((c) => c.categoryId === 'community-awareness');

    assert(wasteCat && wasteCat.count === 2 && wasteCat.percentage === 33.3, 'Waste category has 2 activities and 33.3%');
    assert(treeCat && treeCat.count === 1 && treeCat.percentage === 16.7, 'Tree category has 1 activity and 16.7%');
    assert(transCat && transCat.count === 1 && transCat.percentage === 16.7, 'Transport category has 1 activity and 16.7%');
    assert(energyCat && energyCat.count === 1 && energyCat.percentage === 16.7, 'Energy category has 1 activity and 16.7%');
    assert(commCat && commCat.count === 1 && commCat.percentage === 16.7, 'Community category has 1 activity and 16.7%');

    // Test 4: Waste Segregation Quantities & Unit Conversions
    console.log('\n--- 4. Waste Segregation & Unit Normalization ---');
    // Add Paper: 4 kg
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'waste-recycling', 'Waste & Recycling', 'Approved Paper', 'Paper', '4', 'kg', '2026-11-02', 'Approved', 'Paper']
    );
    // Add E-waste: 2000 g (= 2 kg)
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'waste-recycling', 'Waste & Recycling', 'Approved E-waste', 'E-waste', '2000', 'g', '2026-11-02', 'Approved', 'E-waste']
    );

    const wasteSummary = await getStudentImpactSummary(userId);
    // Total waste: Plastic 5kg + Glass 3kg + Paper 4kg + E-waste 2kg = 14 kg
    assert(wasteSummary.totalApprovedWasteKg === 14, `Total approved waste is exactly 14 kg (got ${wasteSummary.totalApprovedWasteKg})`);

    const plasticSeg = wasteSummary.wasteSegregation.find((w) => w.wasteType === 'Plastic');
    const glassSeg = wasteSummary.wasteSegregation.find((w) => w.wasteType === 'Glass');
    const paperSeg = wasteSummary.wasteSegregation.find((w) => w.wasteType === 'Paper');
    const ewasteSeg = wasteSummary.wasteSegregation.find((w) => w.wasteType === 'E-waste');

    assert(plasticSeg && plasticSeg.approvedQuantity === 5 && plasticSeg.percentage === 35.7, `Plastic is 5 kg (35.7%, got ${plasticSeg?.percentage}%)`);
    assert(glassSeg && glassSeg.approvedQuantity === 3 && glassSeg.percentage === 21.4, `Glass is 3 kg (21.4%, got ${glassSeg?.percentage}%)`);
    assert(paperSeg && paperSeg.approvedQuantity === 4 && paperSeg.percentage === 28.6, `Paper is 4 kg (28.6%, got ${paperSeg?.percentage}%)`);
    assert(ewasteSeg && ewasteSeg.approvedQuantity === 2 && ewasteSeg.percentage === 14.3, `E-waste normalized from 2000g to 2 kg (14.3%, got ${ewasteSeg?.percentage}%)`);

    // Test 5: Lifecycle stages deduplication
    console.log('\n--- 5. Deduplication of Waste Lifecycle Stages ---');
    // Log "Segregation" of the SAME 5 kg plastic on the SAME date
    await pool.query(
      `INSERT INTO activities (user_id, category_id, category_name, activity_name, statement, quantity, unit, activity_date, status, waste_category, waste_activity_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'waste-recycling', 'Waste & Recycling', 'Segregated Plastic', 'Plastic segregation stage', '5', 'kg', '2026-11-02', 'Approved', 'Plastic', 'Waste Segregated']
    );
    const dedupSummary = await getStudentImpactSummary(userId);
    assert(dedupSummary.totalApprovedWasteKg === 14, `Waste stages deduplicated: total remains 14 kg (got ${dedupSummary.totalApprovedWasteKg})`);

    // Test 6: User Isolation
    console.log('\n--- 6. User Isolation Verification ---');
    const otherStudentEmail = `other_student_${Date.now()}@ecotrack.test`;
    const [otherUserRes] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, college) VALUES (?, ?, ?, ?, ?)`,
      ['Other Student', otherStudentEmail, 'fakehash', 'Student', 'EcoTrack Campus']
    );
    const otherUserId = otherUserRes.insertId;

    const otherSummary = await getStudentImpactSummary(otherUserId);
    assert(otherSummary.totalApprovedActivities === 0, 'Other student has 0 activities (isolation intact)');
    assert(otherSummary.totalApprovedWasteKg === 0, 'Other student has 0 waste kg (isolation intact)');

    // Test 7: Activity rejection / status reversal updates charts
    console.log('\n--- 7. Reversal / Rejection Real-Time Reflection ---');
    const beforeReversal = await getStudentImpactSummary(userId);
    const beforeTotal = beforeReversal.totalApprovedActivities;

    // Reject one of the plastic activities
    await pool.query(
      `UPDATE activities SET status = 'Rejected' WHERE user_id = ? AND activity_name = 'Approved Plastic'`,
      [userId]
    );
    const reversedSummary = await getStudentImpactSummary(userId);
    assert(
      reversedSummary.totalApprovedActivities === beforeTotal - 1,
      `Total approved activities decreases by 1 upon rejection (before: ${beforeTotal}, after: ${reversedSummary.totalApprovedActivities})`
    );

    // Test 8: Codebase & UI Card Removal Verification
    console.log('\n--- 8. UI Impact Cards and Doughnut Charts Verification ---');
    const fs = await import('fs/promises');
    const impactFileContent = await fs.readFile('src/components/ImpactPlaceholder.jsx', 'utf-8');

    // Check that Verified Waste Recycled and Verified Energy Saved are NOT in metricCards definition
    const metricCardsMatch = impactFileContent.match(/const metricCards = useMemo\(\(\) => \{([\s\S]*?)\}, \[impactData\]\);/);
    assert(metricCardsMatch && metricCardsMatch[1], 'metricCards array found in ImpactPlaceholder.jsx');

    if (metricCardsMatch) {
      const metricCardsBody = metricCardsMatch[1];
      assert(!metricCardsBody.includes('Verified Waste Recycled'), 'Verified Waste Recycled is NOT in metricCards UI');
      assert(!metricCardsBody.includes('Verified Energy Saved'), 'Verified Energy Saved is NOT in metricCards UI');
      assert(metricCardsBody.includes('Verified Trees Planted'), 'Verified Trees Planted is preserved in metricCards');
      assert(metricCardsBody.includes('Verified Water Conserved'), 'Verified Water Conserved is preserved in metricCards');
      assert(metricCardsBody.includes('Estimated CO₂ Avoided'), 'Estimated CO₂ Avoided is preserved in metricCards');
      assert(metricCardsBody.includes('Verified Sustainable Distance'), 'Verified Sustainable Distance is preserved in metricCards');
      assert(metricCardsBody.includes('Approved Activities'), 'Approved Activities is preserved in metricCards');
    }

    // Check that both Doughnut chart sections are in ImpactPlaceholder.jsx
    assert(impactFileContent.includes('title="My Activity Distribution"'), 'My Activity Distribution doughnut chart is in ImpactPlaceholder.jsx');
    assert(impactFileContent.includes('title="My Waste Segregation"'), 'My Waste Segregation doughnut chart is in ImpactPlaceholder.jsx');
    assert(impactFileContent.includes('No approved activities yet. Start logging your sustainability actions!'), 'Empty state for Activity Distribution is present');
    assert(impactFileContent.includes('No approved waste segregation records yet.'), 'Empty state for Waste Segregation is present');

    // Test 9: HTTP Endpoint Verification
    console.log('\n--- 9. API Endpoint Verification (/api/impact/distribution) ---');
    const unauthRes = await fetch('http://localhost:5001/api/impact/distribution');
    assert(unauthRes.status === 401, 'Unauthenticated request to /api/impact/distribution is rejected with 401');

    // Clean up test data
    await pool.query(`DELETE FROM activities WHERE user_id IN (?, ?)`, [userId, otherUserId]);
    await pool.query(`DELETE FROM users WHERE user_id IN (?, ?)`, [userId, otherUserId]);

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
    process.exit(1);
  }
}

runTests();
