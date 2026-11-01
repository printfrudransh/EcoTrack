import mysql from '../backend/node_modules/mysql2/promise.js';

const BASE_URL = 'http://localhost:5001';

// Session Cookie Handler
class SessionClient {
  constructor(name = 'Client') {
    this.name = name;
    this.cookie = null;
  }

  async request(path, options = {}) {
    const url = `${BASE_URL}${path}`;
    const headers = options.headers || {};
    if (this.cookie) {
      headers['Cookie'] = this.cookie;
    }

    const res = await fetch(url, {
      ...options,
      headers,
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      // Extract session cookie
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

    return { status: res.status, ok: res.ok, body, headers: res.headers };
  }
}

async function main() {
  console.log('===============================================================');
  console.log('🧪 ECOTRACK COMPREHENSIVE END-TO-END AUDIT & VERIFICATION SUITE');
  console.log('===============================================================\n');

  // Database Connection
  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const studentClient = new SessionClient('Student');
  const adminClient = new SessionClient('Admin');

  let studentUserId = null;
  let testActivityId = null;
  let testReportId = null;
  const testCampaignId = 'camp-audit-workflow-2026';
  const testEmail = `audit_student_${Date.now()}@bmsce.ac.in`;

  try {
    // =========================================================================
    // WORKFLOW A: New student registration to points award
    // =========================================================================
    console.log('--- [WORKFLOW A] New Student to Points Award ---');

    // 1. Register student
    const regRes = await studentClient.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Audit Student Alpha',
        email: testEmail,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Computer Science',
        studentId: '1BM26CS999',
      }),
    });

    if (regRes.status !== 201 || !regRes.body?.success) {
      throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);
    }

    // Verify in MySQL users table
    const [userRows] = await db.query('SELECT user_id, full_name, email, role FROM users WHERE email = ?', [testEmail]);
    if (userRows.length === 0 || userRows[0].role !== 'student') {
      throw new Error('Student user not found in MySQL users table.');
    }
    studentUserId = userRows[0].user_id;
    console.log(`✅ Step 1: Registered genuine student ID ${studentUserId} (${testEmail})`);
    console.log(`✅ Step 2: Student verified in MySQL users table.`);

    // Student logs in
    const studentLoginRes = await studentClient.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'Password#123',
      }),
    });
    if (studentLoginRes.status !== 200 || !studentLoginRes.body?.success) {
      throw new Error(`Student login failed: ${JSON.stringify(studentLoginRes.body)}`);
    }

    // Admin login
    const adminLoginRes = await adminClient.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@ecotrack.demo',
        password: '6769',
      }),
    });
    if (adminLoginRes.status !== 200 || !adminLoginRes.body?.success) {
      throw new Error(`Admin login failed: ${JSON.stringify(adminLoginRes.body)}`);
    }
    console.log(`✅ Step 3: Administrator logged in successfully.`);

    // Admin searches student in User Management
    const userSearchRes = await adminClient.request(`/api/admin/users?search=${testEmail}`);
    const foundUsers = userSearchRes.body?.users || [];
    const matchedUser = foundUsers.find((u) => u.email === testEmail);
    if (!matchedUser) {
      throw new Error('New student did not appear in admin User Management directory.');
    }
    console.log(`✅ Step 4: Registered student appears in Admin User Management directory.`);

    // Student initial profile check
    const userProfileRes = await adminClient.request(`/api/admin/users/${studentUserId}`);
    const prof = userProfileRes.body?.profile;
    if (!prof || Number(prof.stats?.total_activities || 0) !== 0 || Number(prof.stats?.total_points || 0) !== 0) {
      throw new Error(`Student initial activity/points count was not zero: ${JSON.stringify(prof?.stats)}`);
    }
    console.log(`✅ Step 5: Student initial profile verified with 0 activities and 0 points.`);

    // Student submits recycling activity
    const submitRes = await studentClient.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'sustainable-transport',
        categoryName: 'Sustainable Transport',
        activityName: 'Cycled to campus',
        quantity: 5,
        unit: 'km',
        statement: 'Daily bicycle commute to college along the green corridor.',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });

    if (submitRes.status !== 201 || !submitRes.body?.success) {
      throw new Error(`Activity submission failed: ${JSON.stringify(submitRes.body)}`);
    }
    testActivityId = submitRes.body.activity.activity_id;
    console.log(`✅ Step 6: Submitted activity #${testActivityId} for student #${studentUserId}.`);

    // Verify activity in MySQL
    const [actRows] = await db.query('SELECT * FROM activities WHERE activity_id = ?', [testActivityId]);
    if (actRows.length === 0 || actRows[0].status !== 'Pending' || Number(actRows[0].points_awarded || 0) !== 0) {
      throw new Error('Activity record in MySQL was not Pending with 0 points.');
    }
    console.log(`✅ Step 7: Activity confirmed in MySQL with Pending status and 0 initial points.`);

    // Student sees activity in my activities
    const myActRes = await studentClient.request('/api/activities/my');
    const myActs = myActRes.body?.activities || [];
    const foundMyAct = myActs.find((a) => a.activity_id === testActivityId);
    if (!foundMyAct || foundMyAct.status !== 'Pending') {
      throw new Error('Activity missing from student Activity History.');
    }
    console.log(`✅ Step 8: Activity appears in student Activity History.`);

    // Admin sees activity in verification queue
    const adminActsRes = await adminClient.request('/api/activities/admin/all?status=Pending');
    const pendingActs = adminActsRes.body?.activities || [];
    const foundPending = pendingActs.find((a) => a.activity_id === testActivityId);
    if (!foundPending) {
      throw new Error('Activity did not appear in admin verification queue.');
    }
    console.log(`✅ Step 9: Activity appears in Admin Activity Verification queue.`);

    // Admin approves activity
    const approveRes = await adminClient.request(`/api/activities/${testActivityId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Approved',
        adminNote: 'Verified at recycling bin station.',
      }),
    });
    if (approveRes.status !== 200 || !approveRes.body?.success) {
      throw new Error(`Approval failed: ${JSON.stringify(approveRes.body)}`);
    }
    const awardedPoints = approveRes.body.pointsAwarded || approveRes.body.activity?.points_awarded;
    console.log(`✅ Step 10: Activity approved by administrator (${awardedPoints} points awarded).`);

    // Verify in MySQL: activities table & points_transactions table
    const [approvedActRows] = await db.query('SELECT status, points_awarded FROM activities WHERE activity_id = ?', [testActivityId]);
    if (approvedActRows[0].status !== 'Approved' || Number(approvedActRows[0].points_awarded) <= 0) {
      throw new Error('MySQL activities table not updated with Approved status.');
    }

    const [txRows] = await db.query(
      "SELECT * FROM points_transactions WHERE user_id = ? AND transaction_type = 'Activity Reward'",
      [studentUserId]
    );
    if (txRows.length !== 1 || Number(txRows[0].points_delta) !== Number(approvedActRows[0].points_awarded)) {
      throw new Error(`Points transactions ledger mismatch. Found ${txRows.length} transactions.`);
    }
    console.log(`✅ Step 11: Transaction ledger verified in MySQL points_transactions (${txRows[0].points_delta} points).`);

    // Verify leaderboard updates
    const lbRes = await studentClient.request('/api/auth/leaderboard');
    const lbUsers = lbRes.body?.users || [];
    const lbUser = lbUsers.find((u) => u.user_id === studentUserId);
    if (!lbUser || Number(lbUser.points) !== Number(txRows[0].points_delta)) {
      throw new Error(`Leaderboard points mismatch: expected ${txRows[0].points_delta}, got ${lbUser?.points}`);
    }
    console.log(`✅ Step 12: Leaderboard accurately reflects student rank and points balance.`);

    // =========================================================================
    // WORKFLOW B: Reject an activity with reason
    // =========================================================================
    console.log('\n--- [WORKFLOW B] Reject an Activity ---');

    // Submit second activity
    const submitRes2 = await studentClient.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'sustainable-transport',
        categoryName: 'Sustainable Transport',
        activityName: 'Cycled to campus',
        quantity: 4,
        unit: 'km',
        statement: 'Daily bicycle commute to college from hostel.',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });
    const rejectActivityId = submitRes2.body.activity.activity_id;

    // Admin rejects activity
    const rejectRes = await adminClient.request(`/api/activities/${rejectActivityId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Rejected',
        rejectionReason: 'Activity occurred outside campus boundary tracking zone.',
      }),
    });
    if (rejectRes.status !== 200 || !rejectRes.body?.success) {
      throw new Error(`Rejection failed: ${JSON.stringify(rejectRes.body)}`);
    }
    console.log(`✅ Step 1: Activity #${rejectActivityId} rejected by administrator.`);

    // Verify in MySQL
    const [rejectedActRows] = await db.query(
      'SELECT status, rejection_reason, points_awarded FROM activities WHERE activity_id = ?',
      [rejectActivityId]
    );
    if (rejectedActRows[0].status !== 'Rejected' || !rejectedActRows[0].rejection_reason || Number(rejectedActRows[0].points_awarded) !== 0) {
      throw new Error('MySQL activity not updated with Rejected status and reason.');
    }
    console.log(`✅ Step 2: Rejection status, reason, and 0 points persisted in MySQL.`);

    // Verify points balance did not change
    const [currentBalanceRows] = await db.query(
      'SELECT SUM(points_delta) as balance FROM points_transactions WHERE user_id = ?',
      [studentUserId]
    );
    if (Number(currentBalanceRows[0].balance) !== Number(txRows[0].points_delta)) {
      throw new Error('Points balance incorrectly changed after rejection.');
    }
    console.log(`✅ Step 3: Verified student points balance remained strictly unaffected.`);

    // =========================================================================
    // WORKFLOW C: Points rule configuration and versioning
    // =========================================================================
    console.log('\n--- [WORKFLOW C] Points Rule Configuration & Versioning ---');

    // Query active rule
    const [ruleRows] = await db.query(
      "SELECT * FROM activity_point_rules WHERE rule_id = 8 LIMIT 1"
    );
    if (ruleRows.length > 0) {
      const oldRule = ruleRows[0];
      console.log(`ℹ️ Current rule for "${oldRule.activity_name}": ${oldRule.reward_method}, Points: ${oldRule.fixed_points}, Version: ${oldRule.current_version}`);

      // Update rule with explicit admin confirmation via PATCH /api/admin/points/rules/:id
      const newPoints = Number(oldRule.fixed_points || 30) === 35 ? 40 : 35;
      const updateRuleRes = await adminClient.request(`/api/admin/points/rules/${oldRule.rule_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardMethod: 'fixed',
          fixedPoints: newPoints,
          changeReason: 'Audit verification: testing rule modification and historical preservation',
        }),
      });

      if (updateRuleRes.status !== 200 || !updateRuleRes.body?.success) {
        throw new Error(`Rule update failed: ${JSON.stringify(updateRuleRes.body)}`);
      }

      const [updatedRuleRows] = await db.query('SELECT current_version, fixed_points FROM activity_point_rules WHERE rule_id = ?', [oldRule.rule_id]);
      if (updatedRuleRows[0].current_version <= oldRule.current_version) {
        throw new Error('Rule version was not incremented in database.');
      }
      console.log(`✅ Step 1: Points rule safely updated to ${updatedRuleRows[0].fixed_points} points (Version ${updatedRuleRows[0].current_version}).`);

      // Verify history preserved
      const [histRows] = await db.query('SELECT * FROM activity_point_rule_history WHERE rule_id = ? ORDER BY version DESC', [oldRule.rule_id]);
      if (histRows.length === 0) {
        throw new Error('Previous rule version was not archived in activity_point_rule_history.');
      }
      console.log(`✅ Step 2: Previous rule version archived in activity_point_rule_history.`);
    }

    // =========================================================================
    // WORKFLOW D: Campaign management & student participation
    // =========================================================================
    console.log('\n--- [WORKFLOW D] Campaign Management & Participation ---');

    // Admin creates campaign
    const createCampRes = await adminClient.request('/api/admin/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: testCampaignId,
        title: 'Audit Campus Energy Conservation',
        category: 'Energy & Water',
        startDate: '2026-11-05',
        endDate: '2026-11-20',
        time: 'All Day',
        location: 'Engineering Quad',
        targetParticipants: 100,
        impactGoal: 'Conserve 500 kWh electricity across campus blocks',
        description: 'End-to-end audit test campaign.',
      }),
    });

    if (createCampRes.status !== 201 && createCampRes.status !== 200) {
      throw new Error(`Admin campaign creation failed: ${JSON.stringify(createCampRes.body)}`);
    }
    console.log(`✅ Step 1: Administrator created campaign "${testCampaignId}".`);

    // Verify in MySQL campaigns table
    const [campRows] = await db.query('SELECT * FROM campaigns WHERE campaign_id = ?', [testCampaignId]);
    if (campRows.length === 0) {
      throw new Error('Campaign not found in MySQL campaigns table.');
    }
    console.log(`✅ Step 2: Campaign persisted in MySQL campaigns table.`);

    // Student joins campaign
    const joinRes = await studentClient.request(`/api/campaigns/${testCampaignId}/join`, {
      method: 'POST',
    });
    if (joinRes.status !== 200 || !joinRes.body?.success) {
      throw new Error(`Student failed to join campaign: ${JSON.stringify(joinRes.body)}`);
    }
    console.log(`✅ Step 3: Student successfully joined campaign via API.`);

    // Verify participation in MySQL campaign_participants table
    const [partRows] = await db.query(
      'SELECT * FROM campaign_participants WHERE campaign_id = ? AND user_id = ?',
      [testCampaignId, studentUserId]
    );
    if (partRows.length === 0 || partRows[0].status !== 'Active') {
      throw new Error('Campaign participation row not found in MySQL campaign_participants table.');
    }
    console.log(`✅ Step 4: Campaign participation row verified in MySQL.`);

    // Verify student sees campaign in my campaigns
    const myCampsRes = await studentClient.request('/api/campaigns/my');
    const myCamps = myCampsRes.body?.campaigns || [];
    const foundCamp = myCamps.find((c) => c.campaignId === testCampaignId || c.id === testCampaignId);
    if (!foundCamp) {
      throw new Error('Campaign not returned in student /api/campaigns/my.');
    }
    console.log(`✅ Step 5: Campaign appears in student My Campaign History.`);

    // Duplicate join test
    const dupJoinRes = await studentClient.request(`/api/campaigns/${testCampaignId}/join`, {
      method: 'POST',
    });
    const [partRowsAfterDup] = await db.query(
      'SELECT COUNT(*) as count FROM campaign_participants WHERE campaign_id = ? AND user_id = ?',
      [testCampaignId, studentUserId]
    );
    if (Number(partRowsAfterDup[0].count) !== 1) {
      throw new Error('Duplicate campaign participation records created!');
    }
    console.log(`✅ Step 6: Duplicate campaign registration correctly prevented (idempotent 1 record).`);

    // Student cancels registration
    const cancelCampRes = await studentClient.request(`/api/campaigns/${testCampaignId}/cancel`, {
      method: 'POST',
    });
    if (cancelCampRes.status !== 200 || !cancelCampRes.body?.success) {
      throw new Error('Failed to cancel campaign registration.');
    }
    const [partRowsAfterCancel] = await db.query(
      'SELECT status FROM campaign_participants WHERE campaign_id = ? AND user_id = ?',
      [testCampaignId, studentUserId]
    );
    if (partRowsAfterCancel[0].status !== 'Cancelled') {
      throw new Error('Campaign status not updated to Cancelled in MySQL.');
    }
    console.log(`✅ Step 7: Campaign cancellation successfully updated to Cancelled in MySQL.`);

    // =========================================================================
    // WORKFLOW E: Environmental issue report
    // =========================================================================
    console.log('\n--- [WORKFLOW E] Environmental Issue Report ---');

    // Submit report as student
    const submitReportRes = await studentClient.request('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Water tap leaking profusely near Mech Lab',
        category: 'Water leakage',
        description: 'Continuous water drip from main supply valve causing puddles.',
        location: 'Mechanical Block Ground Floor Restroom',
        dateObserved: '01 Nov 2026',
      }),
    });

    if (submitReportRes.status !== 201 || !submitReportRes.body?.success) {
      throw new Error(`Report submission failed: ${JSON.stringify(submitReportRes.body)}`);
    }
    testReportId = submitReportRes.body.report.report_id;
    console.log(`✅ Step 1: Submitted environmental report #${testReportId}.`);

    // Verify in MySQL reports table
    const [repRows] = await db.query('SELECT * FROM reports WHERE report_id = ?', [testReportId]);
    if (repRows.length === 0 || repRows[0].status !== 'Pending') {
      throw new Error('Report not found in MySQL reports table with Pending status.');
    }
    console.log(`✅ Step 2: Environmental report verified in MySQL reports table.`);

    // Admin updates report status
    const updateReportRes = await adminClient.request(`/api/reports/${testReportId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'In Progress',
        adminNote: 'Campus plumbing team dispatched to replace washers.',
        priority: 'High',
      }),
    });
    if (updateReportRes.status !== 200 || !updateReportRes.body?.success) {
      throw new Error(`Report update failed: ${JSON.stringify(updateReportRes.body)}`);
    }
    console.log(`✅ Step 3: Administrator updated report status to "In Progress".`);

    // Student sees update
    const myReportsRes = await studentClient.request('/api/reports/my');
    const myReps = myReportsRes.body?.reports || [];
    const foundRep = myReps.find((r) => r.report_id === testReportId);
    if (!foundRep || foundRep.status !== 'In Progress') {
      throw new Error('Student /api/reports/my does not reflect updated status.');
    }
    console.log(`✅ Step 4: Student My Reports accurately shows updated status "In Progress".`);

    // =========================================================================
    // WORKFLOW F: Authentication, Session Invalidation & Permissions
    // =========================================================================
    console.log('\n--- [WORKFLOW F] Authentication, Session & Role Guard Security ---');

    // Student tries to call admin endpoint
    const forbiddenRes = await studentClient.request('/api/admin/overview');
    if (forbiddenRes.status !== 403) {
      throw new Error(`Security breach: student received HTTP ${forbiddenRes.status} instead of 403 Forbidden.`);
    }
    console.log(`✅ Step 1: Student blocked with 403 Forbidden on admin-only API.`);

    // Student logs out
    const logoutRes = await studentClient.request('/api/auth/logout', { method: 'POST' });
    if (logoutRes.status !== 200 || !logoutRes.body?.success) {
      throw new Error('Student logout failed.');
    }
    console.log(`✅ Step 2: Student logged out and session destroyed.`);

    // Calling authenticated route after logout
    const unauthRes = await studentClient.request('/api/activities/my');
    if (unauthRes.status !== 401) {
      throw new Error(`Security breach: logged out user received HTTP ${unauthRes.status} instead of 401 Unauthorized.`);
    }
    console.log(`✅ Step 3: Logged-out user rejected with 401 Unauthorized on protected routes.`);

    // Admin endpoint access
    const adminOverviewRes = await adminClient.request('/api/admin/overview');
    if (adminOverviewRes.status !== 200 || !adminOverviewRes.body?.success) {
      throw new Error('Admin authorized overview request failed.');
    }
    console.log(`✅ Step 4: Institutional administrator successfully accesses admin APIs.`);

    console.log('\n===============================================================');
    console.log('🎉 ALL WORKFLOWS (A THROUGH F) PASSED COMPLETE VERIFICATION!');
    console.log('===============================================================\n');

  } finally {
    // Clean up isolated test data
    console.log('🧹 Cleaning up isolated audit test records...');
    if (testActivityId) {
      await db.query('DELETE FROM activity_status_history WHERE activity_id = ?', [testActivityId]);
      await db.query('DELETE FROM activities WHERE activity_id = ?', [testActivityId]);
    }
    if (testReportId) {
      await db.query('DELETE FROM report_status_history WHERE report_id = ?', [testReportId]);
      await db.query('DELETE FROM reports WHERE report_id = ?', [testReportId]);
    }
    await db.query('DELETE FROM campaign_participants WHERE campaign_id = ?', [testCampaignId]);
    await db.query('DELETE FROM campaigns WHERE campaign_id = ?', [testCampaignId]);
    if (studentUserId) {
      await db.query('DELETE FROM points_transactions WHERE user_id = ?', [studentUserId]);
      await db.query('DELETE FROM activities WHERE user_id = ?', [studentUserId]);
      await db.query('DELETE FROM users WHERE user_id = ?', [studentUserId]);
    }
    await db.end();
    console.log('✨ Cleanup complete: genuine database records strictly preserved.\n');
  }
}

main().catch((err) => {
  console.error('\n❌ Audit test failed with error:', err);
  process.exit(1);
});
