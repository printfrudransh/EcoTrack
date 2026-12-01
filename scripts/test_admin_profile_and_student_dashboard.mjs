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

async function runTests() {
  console.log('========================================================================');
  console.log('🧪 TESTING ADMIN VIEW PROFILE & STUDENT DASHBOARD METRICS');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, name, details = '') {
    if (condition) {
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${name} ${details ? `-> ${details}` : ''}`);
      failed++;
    }
  }

  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const adminClient = new SessionClient('Admin');
  const studentClient = new SessionClient('Student');
  const anonClient = new SessionClient('Anonymous');

  try {
    // -------------------------------------------------------------
    // Test 1: Authentication & Authorization Guards
    // -------------------------------------------------------------
    console.log('--- 1. Testing Admin Endpoint Security & Access Control ---');

    // Unauthenticated request to /api/admin/users/21
    const unauthRes = await anonClient.request('/api/admin/users/21');
    assert(unauthRes.status === 401, 'Anonymous user rejected with 401 from admin user profile');

    // Register & Login a Student
    const studentEmail = `student_guard_${Date.now()}@bmsce.ac.in`;
    const studentReg = await studentClient.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Security Test Student',
        email: studentEmail,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Computer Science',
        studentId: '1BM26CS999',
      }),
    });
    assert(studentReg.ok, 'Registered test student for security check');

    const studentLogin = await studentClient.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: studentEmail,
        password: 'Password#123',
      }),
    });
    assert(studentLogin.ok, 'Logged in test student session');
    const newStudentUserId = studentLogin.body.user.userId;

    // Student attempting to access admin profile API
    const studentForbiddenRes = await studentClient.request('/api/admin/users/21');
    assert(studentForbiddenRes.status === 403, 'Student account rejected with 403 Forbidden from admin endpoints');

    // Admin login
    const adminLogin = await adminClient.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@ecotrack.demo',
        password: '6769',
      }),
    });
    assert(adminLogin.ok, 'Administrator logged in successfully (HTTP 200)');

    // -------------------------------------------------------------
    // Test 2: Admin View Profile for Real Students
    // -------------------------------------------------------------
    console.log('\n--- 2. Testing Admin User Profile Retrieval for Real Students ---');

    // Fetch student directory
    const dirRes = await adminClient.request('/api/admin/users');
    assert(dirRes.ok && Array.isArray(dirRes.body.users) && dirRes.body.users.length > 0, 'Admin directory returns students');

    const sampleStudent = dirRes.body.users.find(u => u.full_name === 'ARJUN YADAV') || dirRes.body.users[0];
    const studentId = sampleStudent.user_id;
    console.log(`Testing profile endpoints for student #${studentId} (${sampleStudent.full_name})...`);

    // Profile detail API
    const profRes = await adminClient.request(`/api/admin/users/${studentId}`);
    assert(profRes.ok, `GET /api/admin/users/${studentId} succeeded`);
    const p = profRes.body.profile;
    assert(p.full_name && p.email, 'Profile contains full_name and email');
    assert(p.stats && typeof p.stats.total_activities === 'number', 'Profile contains activity statistics');
    assert(typeof p.stats.total_points === 'number', 'Profile contains total eco points');
    assert(p.account_status === 'Active' || p.account_status === 'Suspended', 'Profile contains valid account status');

    // Activities API
    const actsRes = await adminClient.request(`/api/admin/users/${studentId}/activities`);
    assert(actsRes.ok && Array.isArray(actsRes.body.activities), `GET /api/admin/users/${studentId}/activities succeeded`);
    if (actsRes.body.activities.length > 0) {
      const act = actsRes.body.activities[0];
      assert(act.activity_name && act.status, 'Activity record has name and verification status');
    }

    // Activity Analytics API (for Doughnut Charts)
    const analyticsRes = await adminClient.request(`/api/admin/users/${studentId}/activity-analytics`);
    assert(analyticsRes.ok && Array.isArray(analyticsRes.body.categoryDistribution), `GET /api/admin/users/${studentId}/activity-analytics succeeded`);
    assert(analyticsRes.body.categoryDistribution.length === 5, 'Category distribution includes all 5 EcoTrack categories');

    // Campaigns API
    const campsRes = await adminClient.request(`/api/admin/users/${studentId}/campaigns`);
    assert(campsRes.ok && Array.isArray(campsRes.body.campaigns), `GET /api/admin/users/${studentId}/campaigns succeeded`);

    // Points Ledger API
    const pointsRes = await adminClient.request(`/api/admin/users/${studentId}/points`);
    assert(pointsRes.ok && Array.isArray(pointsRes.body.transactions), `GET /api/admin/users/${studentId}/points succeeded`);
    assert(typeof pointsRes.body.currentBalance === 'number', 'Points response includes currentBalance');

    // Reports API
    const reportsRes = await adminClient.request(`/api/admin/users/${studentId}/reports`);
    assert(reportsRes.ok && Array.isArray(reportsRes.body.reports), `GET /api/admin/users/${studentId}/reports succeeded`);

    // History API
    const historyRes = await adminClient.request(`/api/admin/users/${studentId}/history`);
    assert(historyRes.ok && Array.isArray(historyRes.body.history), `GET /api/admin/users/${studentId}/history succeeded`);

    // Non-existent student (404 check)
    const notFoundRes = await adminClient.request('/api/admin/users/9999999');
    assert(notFoundRes.status === 404, 'Non-existent student ID returns 404 with error state');

    // -------------------------------------------------------------
    // Test 3: New Student with Zero History
    // -------------------------------------------------------------
    console.log('\n--- 3. Testing Student with Zero Activity / Clean State ---');
    const newStudentProf = await adminClient.request(`/api/admin/users/${newStudentUserId}`);
    assert(newStudentProf.ok, `Retrieved profile for brand new student #${newStudentUserId}`);
    assert(newStudentProf.body.profile.stats.total_activities === 0, 'New student total_activities is 0');
    assert(newStudentProf.body.profile.stats.total_points === 0, 'New student total_points is 0');

    const newStudentAnalytics = await adminClient.request(`/api/admin/users/${newStudentUserId}/activity-analytics`);
    assert(newStudentAnalytics.ok && newStudentAnalytics.body.hasData === false, 'New student analytics hasData is false');

    // -------------------------------------------------------------
    // Test 4: Student Dashboard Summary & Impact Calculations Preserved
    // -------------------------------------------------------------
    console.log('\n--- 4. Testing Student Dashboard & Impact Page Calculations ---');

    // Check Student Dashboard summary endpoint
    const dashSummary = await studentClient.request('/api/activities/summary');
    assert(dashSummary.ok && dashSummary.body.summary, 'Student summary endpoint functions normally');

    // Check Student Impact summary endpoint (keeps Water and CO2)
    const impactSummary = await studentClient.request('/api/activities/impact/summary');
    assert(impactSummary.ok && impactSummary.body.summary, 'Student impact summary endpoint functions normally');
    const imp = impactSummary.body.summary;
    assert('verifiedWaterConservedL' in imp, 'Water conserved calculation is preserved in impact summary');
    assert('estimatedCO2AvoidedKg' in imp, 'CO2 avoided calculation is preserved in impact summary');

    // Check Track Activities allows logging water conservation activity
    const waterActRes = await studentClient.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activityName: 'Identified and reported a water leak',
        categoryId: 'energy-water',
        categoryName: 'Energy & Water Conservation',
        quantity: '1',
        unit: 'report',
        activityDate: '2026-11-02',
        statement: 'Reported dripping water tap in hostel bathroom.',
        location: 'Hostel Block B',
      }),
    });
    assert(waterActRes.ok, 'Student can submit Water & Energy Conservation activity in Track Activities');

  } catch (err) {
    console.error('Fatal error during test run:', err);
    failed++;
  } finally {
    await db.end();
  }

  console.log('\n========================================================================');
  console.log(`Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();
