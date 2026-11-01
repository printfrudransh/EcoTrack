import { pool } from '../backend/src/config/db.js';

const BASE_URL = 'http://localhost:5001';

async function runNavigationAudit() {
  console.log('===============================================================');
  console.log('🧭 ECOTRACK STUDENT SIDEBAR NAVIGATION & ROUTING TEST');
  console.log('===============================================================');

  const timestamp = Date.now();
  const testEmail = `test_nav_${timestamp}@bmsce.ac.in`;
  const testPassword = 'Password#123';
  let testUserId = null;

  try {
    // Step 1: Register test student
    console.log(`\n🔹 Step 1: Registering test student: ${testEmail}...`);
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Navigation Tester',
        email: testEmail,
        password: testPassword,
        confirmPassword: testPassword,
        college: 'BMS College of Engineering',
        department: 'Computer Science',
        yearOfStudy: '2nd Year',
      }),
    });

    const regData = await regRes.json();
    if (!regRes.ok || !regData.success) {
      throw new Error(`Registration failed: ${regData.error || regRes.statusText}`);
    }
    testUserId = regData.user?.id || regData.user?.user_id;
    console.log(`✅ Step 1: Registered test student #${testUserId}`);

    // Step 2: Login and extract session cookie
    console.log(`\n🔹 Step 2: Logging in test student...`);
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });

    const setCookie = loginRes.headers.get('set-cookie');
    if (!setCookie) {
      throw new Error('No session cookie returned on login');
    }
    const cookie = setCookie.split(';')[0];
    console.log(`✅ Step 2: Logged in successfully. Session cookie acquired.`);

    // Step 3: Verify Student Dashboard Summary endpoint responds with session-derived user
    console.log(`\n🔹 Step 3: Testing GET /api/activities/summary for student #${testUserId}...`);
    const sumRes = await fetch(`${BASE_URL}/api/activities/summary`, {
      headers: { Cookie: cookie },
    });
    const sumData = await sumRes.json();
    if (!sumRes.ok || !sumData.success) {
      throw new Error(`Failed to fetch student dashboard summary: ${sumData.error}`);
    }
    console.log('📊 Summary response:', sumData.summary);
    if (sumData.summary.totalActivities !== 0) {
      throw new Error(`Expected 0 initial activities, got ${sumData.summary.totalActivities}`);
    }
    console.log(`✅ Step 3: Verified student session and initial state (0 activities logged).`);

    console.log('\n===============================================================');
    console.log('🎉 BACKEND & SESSION INTEGRATION VERIFIED FOR NAVIGATION TESTS');
    console.log('===============================================================');
    return { testEmail, testPassword, testUserId };
  } catch (err) {
    console.error('❌ Test failed:', err.message);
    if (testUserId) {
      await pool.query('DELETE FROM users WHERE user_id = ?', [testUserId]);
    }
    process.exit(1);
  }
}

runNavigationAudit();
