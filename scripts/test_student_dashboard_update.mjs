import mysql from '../backend/node_modules/mysql2/promise.js';

const BASE_URL = 'http://localhost:5001';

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

async function runTest() {
  console.log('===============================================================');
  console.log('🧪 TESTING STUDENT DASHBOARD ACTIVITIES LOGGED & RECENT ACTIVITIES');
  console.log('===============================================================\n');

  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const student = new SessionClient('Student');
  const admin = new SessionClient('Admin');
  const email = `test_dashboard_${Date.now()}@bmsce.ac.in`;
  let studentUserId = null;
  let activityId = null;

  try {
    // 1. Register new student
    const regRes = await student.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Dashboard Test Student',
        email,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Electronics',
        studentId: '1BM26EC099',
      }),
    });
    if (!regRes.ok) throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);

    // 2. Login student
    const loginRes = await student.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Password#123' }),
    });
    if (!loginRes.ok) throw new Error(`Login failed: ${JSON.stringify(loginRes.body)}`);
    studentUserId = loginRes.body.user.userId;
    console.log(`✅ Step 1: Registered & logged in student #${studentUserId} (${email})`);

    // 3. Check Initial Dashboard Summary (Should be 0)
    const summaryBefore = await student.request('/api/activities/summary');
    if (!summaryBefore.ok) throw new Error(`Failed to get summary: ${JSON.stringify(summaryBefore.body)}`);
    const s0 = summaryBefore.body.summary;
    console.log('📊 Initial Summary:', s0);
    if (s0.totalActivities !== 0 || s0.pendingActivities !== 0 || s0.approvedActivities !== 0 || s0.totalEcoPoints !== 0) {
      throw new Error(`Initial stats were not zero! ${JSON.stringify(s0)}`);
    }

    // Check Initial Activities List
    const actsBefore = await student.request('/api/activities/my');
    if (!actsBefore.ok || !Array.isArray(actsBefore.body?.activities) || actsBefore.body.activities.length !== 0) {
      throw new Error(`Initial activities list was not empty! ${JSON.stringify(actsBefore.body)}`);
    }
    console.log('✅ Step 2: Confirmed initial state: 0 activities logged, empty recent activities list.');

    // 4. Student submits an activity
    const submitRes = await student.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'sustainable-transport',
        categoryName: 'Sustainable Transport',
        activityName: 'Cycled to campus',
        quantity: 6,
        unit: 'km',
        statement: 'Cycled 6km to college instead of motorbike commute.',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });
    if (!submitRes.ok || !submitRes.body?.success) {
      throw new Error(`Submission failed: ${JSON.stringify(submitRes.body)}`);
    }
    activityId = submitRes.body.activity.activity_id;
    console.log(`✅ Step 3: Submitted activity #${activityId} for student #${studentUserId}`);

    // 5. Check Dashboard Summary Immediately After Submission
    const summaryAfterSubmit = await student.request('/api/activities/summary');
    const s1 = summaryAfterSubmit.body?.summary;
    console.log('📊 Summary After Submission:', s1);
    if (s1.totalActivities !== 1 || s1.pendingActivities !== 1 || s1.approvedActivities !== 0) {
      throw new Error(`Summary after submission mismatch! Expected totalActivities=1, pendingActivities=1. Got: ${JSON.stringify(s1)}`);
    }

    // Check Recent Activities List Immediately After Submission
    const actsAfterSubmit = await student.request('/api/activities/my');
    const actsList1 = actsAfterSubmit.body?.activities || [];
    if (actsList1.length !== 1) {
      throw new Error(`Recent activities length mismatch! Expected 1, got ${actsList1.length}`);
    }
    const recentAct = actsList1[0];
    if (recentAct.activity_id !== activityId || recentAct.status !== 'Pending') {
      throw new Error(`Recent activity status mismatch: ${JSON.stringify(recentAct)}`);
    }
    console.log(`✅ Step 4: Activities Logged increased to 1, Pending Activities increased to 1, Recent Activities shows activity #${activityId} with Pending status.`);

    // 6. Admin logs in and approves activity
    const adminLoginRes = await admin.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@ecotrack.demo', password: '6769' }),
    });
    if (!adminLoginRes.ok) throw new Error('Admin login failed');

    const approveRes = await admin.request(`/api/activities/${activityId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', adminNote: 'Approved distance tracking.' }),
    });
    if (!approveRes.ok || !approveRes.body?.success) {
      throw new Error(`Approval failed: ${JSON.stringify(approveRes.body)}`);
    }
    console.log(`✅ Step 5: Administrator approved activity #${activityId}`);

    // 7. Student checks dashboard summary after admin approval
    const summaryAfterApproval = await student.request('/api/activities/summary');
    const s2 = summaryAfterApproval.body?.summary;
    console.log('📊 Summary After Approval:', s2);
    if (s2.totalActivities !== 1 || s2.pendingActivities !== 0 || s2.approvedActivities !== 1 || s2.totalEcoPoints <= 0) {
      throw new Error(`Summary after approval mismatch! Expected total=1, pending=0, approved=1, ecoPoints > 0. Got: ${JSON.stringify(s2)}`);
    }

    // Student checks recent activities after admin approval
    const actsAfterApproval = await student.request('/api/activities/my');
    const actsList2 = actsAfterApproval.body?.activities || [];
    if (actsList2[0]?.status !== 'Approved' || Number(actsList2[0]?.points_awarded) <= 0) {
      throw new Error(`Recent activities after approval did not update to Approved! ${JSON.stringify(actsList2[0])}`);
    }
    console.log(`✅ Step 6: Verified after admin approval:`);
    console.log(`   - Activities Logged: ${s2.totalActivities}`);
    console.log(`   - Pending Activities: ${s2.pendingActivities}`);
    console.log(`   - Approved Activities: ${s2.approvedActivities}`);
    console.log(`   - Total Eco Points: ${s2.totalEcoPoints}`);
    console.log(`   - Recent Activity Status: ${actsList2[0].status} (+${actsList2[0].points_awarded} pts)`);

    console.log('\n===============================================================');
    console.log('🎉 ALL TESTS PASSED: ACTIVITIES LOGGED & RECENT ACTIVITIES FULLY VERIFIED!');
    console.log('===============================================================\n');

  } finally {
    // Cleanup
    if (activityId) {
      await db.query('DELETE FROM activity_status_history WHERE activity_id = ?', [activityId]);
      await db.query('DELETE FROM activities WHERE activity_id = ?', [activityId]);
    }
    if (studentUserId) {
      await db.query('DELETE FROM points_transactions WHERE user_id = ?', [studentUserId]);
      await db.query('DELETE FROM users WHERE user_id = ?', [studentUserId]);
    }
    await db.end();
  }
}

runTest().catch((err) => {
  console.error('\n❌ Test failed with error:', err);
  process.exit(1);
});
