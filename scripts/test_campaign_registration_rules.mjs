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
  console.log('🌱 ECOTRACK: CAMPAIGN STATUS & REGISTRATION VALIDATION TEST SUITE');
  console.log('========================================================================\n');

  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const student1 = new SessionClient('Student 1');
  const student2 = new SessionClient('Student 2');
  const admin = new SessionClient('Admin');

  const ts = Date.now();
  const student1Email = `student1_${ts}@bmsce.ac.in`;
  const student2Email = `student2_${ts}@bmsce.ac.in`;
  const adminEmail = `admin@ecotrack.demo`; // Pre-seeded admin

  let testCampaignIds = [];
  let testUserIds = [];

  try {
    // 0. Register & login students
    console.log('--- SETUP: Register & Login Test Users ---');
    const reg1 = await student1.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Student One',
        email: student1Email,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        college: 'BMS College of Engineering',
        department: 'Computer Science',
      }),
    });
    console.log(`Student 1 registration: ${reg1.status}`);

    const log1 = await student1.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: student1Email,
        password: 'Password123!',
      }),
    });
    console.log(`Student 1 login: ${log1.status} (user: ${log1.body?.user?.userId})`);
    if (log1.body?.user?.userId) testUserIds.push(log1.body.user.userId);

    const reg2 = await student2.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Student Two',
        email: student2Email,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        college: 'BMS College of Engineering',
        department: 'Civil Engineering',
      }),
    });
    console.log(`Student 2 registration: ${reg2.status}`);

    const log2 = await student2.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: student2Email,
        password: 'Password123!',
      }),
    });
    console.log(`Student 2 login: ${log2.status} (user: ${log2.body?.user?.userId})`);
    if (log2.body?.user?.userId) testUserIds.push(log2.body.user.userId);

    // Login Admin
    const adminLog = await admin.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: '6769',
      }),
    });
    console.log(`Admin login: ${adminLog.status} (ok: ${adminLog.ok})\n`);

    // Helper to create isolated campaign
    async function createIsolatedCampaign(camp) {
      testCampaignIds.push(camp.id);
      await db.query(`
        INSERT INTO campaigns (
          campaign_id, title, category, status, start_date, end_date,
          registration_start_date, registration_end_date,
          time, location, organizer, description, target_participants, impact_goal
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        camp.id,
        camp.title,
        camp.category || 'Sustainability',
        camp.status || 'Active',
        camp.startDate,
        camp.endDate || null,
        camp.regStartDate || null,
        camp.regEndDate || null,
        camp.time || '10:00 AM',
        camp.location || 'Campus Quad',
        camp.organizer || 'Eco Council',
        camp.description || 'Test campaign',
        camp.target || 100,
        camp.goal || 'Goal',
      ]);
    }

    // -------------------------------------------------------------------------
    // TEST 1: Student joins an Upcoming campaign with open registration
    // -------------------------------------------------------------------------
    console.log('--- TEST 1: Student joins Upcoming campaign with open registration ---');
    const camp1Id = `camp-iso-upcoming-open-${ts}`;
    await createIsolatedCampaign({
      id: camp1Id,
      title: 'Upcoming Open Campaign',
      status: 'Upcoming',
      startDate: '2026-11-20',
      endDate: '2026-11-25',
      regStartDate: '2026-11-01', // Open since Nov 1
      regEndDate: '2026-11-19',
    });

    const t1 = await student1.request(`/api/campaigns/${camp1Id}/join`, { method: 'POST' });
    console.log(`Status: ${t1.status}, body:`, t1.body);
    if (t1.status === 200 && t1.body.success) {
      console.log('✅ TEST 1 PASSED: Successfully joined Upcoming campaign with open registration.\n');
    } else {
      throw new Error(`TEST 1 FAILED: Expected 200 success, got ${t1.status} ${JSON.stringify(t1.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 2: Student attempts to join an Upcoming campaign before registration opens
    // -------------------------------------------------------------------------
    console.log('--- TEST 2: Student attempts to join Upcoming campaign before registration opens ---');
    const camp2Id = `camp-iso-upcoming-notopen-${ts}`;
    await createIsolatedCampaign({
      id: camp2Id,
      title: 'Upcoming Not Open Campaign',
      status: 'Upcoming',
      startDate: '2026-12-01',
      endDate: '2026-12-05',
      regStartDate: '2026-11-15', // Opens in future
      regEndDate: '2026-11-30',
    });

    const t2 = await student1.request(`/api/campaigns/${camp2Id}/join`, { method: 'POST' });
    console.log(`Status: ${t2.status}, body:`, t2.body);
    if (t2.status === 400 && t2.body.error === 'Registration for this campaign has not opened yet.') {
      console.log('✅ TEST 2 PASSED: Correctly rejected with: "Registration for this campaign has not opened yet."\n');
    } else {
      throw new Error(`TEST 2 FAILED: Expected 400 with "Registration for this campaign has not opened yet.", got: ${t2.status} ${JSON.stringify(t2.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 3: Student joins an Active campaign with open registration
    // -------------------------------------------------------------------------
    console.log('--- TEST 3: Student joins an Active campaign with open registration ---');
    const camp3Id = `camp-iso-active-open-${ts}`;
    await createIsolatedCampaign({
      id: camp3Id,
      title: 'Active Open Campaign',
      status: 'Active',
      startDate: '2026-11-01',
      endDate: '2026-11-10',
      regStartDate: null,
      regEndDate: '2026-11-09',
    });

    const t3 = await student1.request(`/api/campaigns/${camp3Id}/join`, { method: 'POST' });
    console.log(`Status: ${t3.status}, body:`, t3.body);
    if (t3.status === 200 && t3.body.success) {
      console.log('✅ TEST 3 PASSED: Successfully joined Active campaign with open registration.\n');
    } else {
      throw new Error(`TEST 3 FAILED: Expected 200 success, got ${t3.status} ${JSON.stringify(t3.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 4: Student attempts to join an Active campaign after registration closes
    // -------------------------------------------------------------------------
    console.log('--- TEST 4: Student attempts to join Active campaign after registration closes ---');
    const camp4Id = `camp-iso-active-regclosed-${ts}`;
    await createIsolatedCampaign({
      id: camp4Id,
      title: 'Active Reg Closed Campaign',
      status: 'Active',
      startDate: '2026-10-25',
      endDate: '2026-11-10',
      regStartDate: '2026-10-20',
      regEndDate: '2026-10-31', // Closed yesterday (Oct 31)
    });

    const t4 = await student1.request(`/api/campaigns/${camp4Id}/join`, { method: 'POST' });
    console.log(`Status: ${t4.status}, body:`, t4.body);
    if (t4.status === 400 && t4.body.error === 'Registration for this campaign has closed.') {
      console.log('✅ TEST 4 PASSED: Correctly rejected with: "Registration for this campaign has closed."\n');
    } else {
      throw new Error(`TEST 4 FAILED: Expected 400 with "Registration for this campaign has closed.", got: ${t4.status} ${JSON.stringify(t4.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 5: Student attempts to join a Completed campaign
    // -------------------------------------------------------------------------
    console.log('--- TEST 5: Student attempts to join a Completed campaign ---');
    const camp5Id = `camp-iso-completed-${ts}`;
    await createIsolatedCampaign({
      id: camp5Id,
      title: 'Completed Test Campaign',
      status: 'Completed',
      startDate: '2025-05-01',
      endDate: '2025-05-10',
    });

    const t5 = await student1.request(`/api/campaigns/${camp5Id}/join`, { method: 'POST' });
    console.log(`Status: ${t5.status}, body:`, t5.body);
    if (t5.status === 400 && t5.body.error === 'This campaign has already been completed. Registration is closed.') {
      console.log('✅ TEST 5 PASSED: Correctly rejected with: "This campaign has already been completed. Registration is closed."\n');
    } else {
      throw new Error(`TEST 5 FAILED: Expected 400 with "This campaign has already been completed. Registration is closed.", got: ${t5.status} ${JSON.stringify(t5.body)}`);
    }

    // Also test an Active campaign whose end date is in the past
    console.log('--- TEST 5B: Active campaign with past end date ---');
    const camp5bId = `camp-iso-past-end-date-${ts}`;
    await createIsolatedCampaign({
      id: camp5bId,
      title: 'Past End Date Campaign',
      status: 'Active',
      startDate: '2025-01-01',
      endDate: '2025-01-15',
    });
    const t5b = await student1.request(`/api/campaigns/${camp5bId}/join`, { method: 'POST' });
    console.log(`Status: ${t5b.status}, body:`, t5b.body);
    if (t5b.status === 400 && t5b.body.error === 'This campaign has already been completed. Registration is closed.') {
      console.log('✅ TEST 5B PASSED: Correctly rejected past-end-date campaign with: "This campaign has already been completed. Registration is closed."\n');
    } else {
      throw new Error(`TEST 5B FAILED: Expected 400 with "This campaign has already been completed. Registration is closed.", got: ${t5b.status} ${JSON.stringify(t5b.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 6: Student attempts to join a Cancelled campaign
    // -------------------------------------------------------------------------
    console.log('--- TEST 6: Student attempts to join a Cancelled campaign ---');
    const camp6Id = `camp-iso-cancelled-${ts}`;
    await createIsolatedCampaign({
      id: camp6Id,
      title: 'Cancelled Test Campaign',
      status: 'Cancelled',
      startDate: '2026-11-15',
      endDate: '2026-11-20',
    });

    const t6 = await student1.request(`/api/campaigns/${camp6Id}/join`, { method: 'POST' });
    console.log(`Status: ${t6.status}, body:`, t6.body);
    if (t6.status === 400 && t6.body.error === 'This campaign has been cancelled.') {
      console.log('✅ TEST 6 PASSED: Correctly rejected with: "This campaign has been cancelled."\n');
    } else {
      throw new Error(`TEST 6 FAILED: Expected 400 with "This campaign has been cancelled.", got: ${t6.status} ${JSON.stringify(t6.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 7: Student attempts to join the same campaign twice
    // -------------------------------------------------------------------------
    console.log('--- TEST 7: Student attempts to join the same campaign twice ---');
    // student1 already joined camp3Id in Test 3
    const t7 = await student1.request(`/api/campaigns/${camp3Id}/join`, { method: 'POST' });
    console.log(`Status: ${t7.status}, body:`, t7.body);
    if (t7.status === 400 && t7.body.error === 'You have already joined this campaign.') {
      console.log('✅ TEST 7 PASSED: Duplicate registration correctly rejected with: "You have already joined this campaign."\n');
    } else {
      throw new Error(`TEST 7 FAILED: Expected 400 with "You have already joined this campaign.", got: ${t7.status} ${JSON.stringify(t7.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 8: Admin changes an Active campaign to Completed
    // -------------------------------------------------------------------------
    console.log('--- TEST 8: Admin changes an Active campaign to Completed ---');
    const camp8Id = `camp-iso-admin-change-${ts}`;
    await createIsolatedCampaign({
      id: camp8Id,
      title: 'Admin Lifecycle Campaign',
      status: 'Active',
      startDate: '2026-11-01',
      endDate: '2026-11-15',
    });

    // Student 1 registers while it is Active
    const regStudent1 = await student1.request(`/api/campaigns/${camp8Id}/join`, { method: 'POST' });
    console.log(`Student 1 initial registration: ${regStudent1.status}`);

    // Admin updates campaign status to Completed
    const t8 = await admin.request(`/api/admin/campaigns/${camp8Id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Completed',
      }),
    });
    console.log(`Admin update status: ${t8.status}, body:`, t8.body);

    const [dbCamp] = await db.query('SELECT status FROM campaigns WHERE campaign_id = ?', [camp8Id]);
    if (t8.status === 200 && dbCamp[0]?.status === 'Completed') {
      console.log('✅ TEST 8 PASSED: Admin successfully changed Active campaign to Completed in MySQL.\n');
    } else {
      throw new Error(`TEST 8 FAILED: Expected 200 and status Completed, got: ${t8.status} db: ${dbCamp[0]?.status}`);
    }

    // -------------------------------------------------------------------------
    // TEST 9: Another student attempts to join immediately afterward
    // -------------------------------------------------------------------------
    console.log('--- TEST 9: Another student attempts to join immediately afterward ---');
    const t9 = await student2.request(`/api/campaigns/${camp8Id}/join`, { method: 'POST' });
    console.log(`Status: ${t9.status}, body:`, t9.body);
    if (t9.status === 400 && t9.body.error === 'This campaign has already been completed. Registration is closed.') {
      console.log('✅ TEST 9 PASSED: Immediately rejected registration with: "This campaign has already been completed. Registration is closed."\n');
    } else {
      throw new Error(`TEST 9 FAILED: Expected 400 with "This campaign has already been completed. Registration is closed.", got: ${t9.status} ${JSON.stringify(t9.body)}`);
    }

    // -------------------------------------------------------------------------
    // TEST 10: Refresh the browser / API and verify campaign status remains correct
    // -------------------------------------------------------------------------
    console.log('--- TEST 10: Verify campaign listing & detail status after refresh ---');
    const t10List = await student2.request('/api/campaigns');
    const fetchedCamp = t10List.body?.campaigns?.find(c => c.campaign_id === camp8Id);
    const t10Detail = await student2.request(`/api/campaigns/${camp8Id}`);

    console.log('Listing entry:', fetchedCamp?.status, 'canJoin:', fetchedCamp?.canJoin, 'regState:', fetchedCamp?.registrationState);
    console.log('Detail entry:', t10Detail.body?.campaign?.status, 'canJoin:', t10Detail.body?.campaign?.canJoin);

    if (
      fetchedCamp?.dbStatus === 'Completed' &&
      fetchedCamp?.canJoin === false &&
      t10Detail.body?.campaign?.dbStatus === 'Completed' &&
      t10Detail.body?.campaign?.canJoin === false
    ) {
      console.log('✅ TEST 10 PASSED: Campaign listing and details retain correct Completed status and reject join flags.\n');
    } else {
      throw new Error(`TEST 10 FAILED: Campaign did not retain Completed state correctly.`);
    }

    // -------------------------------------------------------------------------
    // TEST 11: Verify that existing participants remain in campaign history
    // -------------------------------------------------------------------------
    console.log('--- TEST 11: Verify existing participants remain in campaign history ---');
    const t11History = await student1.request('/api/campaigns/my');
    console.log('Student 1 campaign history count:', t11History.body?.campaigns?.length);
    const student1Camp8 = t11History.body?.campaigns?.find(c => c.campaignId === camp8Id);
    console.log('Participant record in history:', student1Camp8?.title, 'participationStatus:', student1Camp8?.participationStatus);

    // Also verify admin participants list
    const t11AdminParts = await admin.request(`/api/admin/campaigns/${camp8Id}/participants`);
    console.log('Admin participants count:', t11AdminParts.body?.participants?.length);

    if (
      student1Camp8 &&
      (student1Camp8.participationStatus === 'Completed' || student1Camp8.participationStatus === 'Active') &&
      t11AdminParts.body?.participants?.length === 1
    ) {
      console.log('✅ TEST 11 PASSED: Existing participants remain intact in history and admin records.\n');
    } else {
      throw new Error(`TEST 11 FAILED: Existing participant was lost or not found in history.`);
    }

    // -------------------------------------------------------------------------
    // TEST 12: Verify that admin campaign management continues working
    // -------------------------------------------------------------------------
    console.log('--- TEST 12: Verify admin campaign management continues working ---');
    // Create new campaign via admin API
    const camp12Id = `camp-iso-admin-mgmt-${ts}`;
    const t12Create = await admin.request('/api/admin/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: camp12Id,
        title: 'Admin Created Sustainability Drive',
        category: 'Waste & Recycling',
        status: 'Upcoming',
        startDate: '2026-11-20',
        endDate: '2026-11-25',
        registrationStartDate: '2026-11-10',
        registrationEndDate: '2026-11-19',
        location: 'Admin Building Quad',
        organizer: 'Faculty Senate',
        targetParticipants: 200,
        impactGoal: 'Collect 500 kg recyclable items',
      }),
    });
    testCampaignIds.push(camp12Id);
    console.log(`Admin create status: ${t12Create.status}, body:`, t12Create.body);

    // Edit campaign via admin API
    const t12Update = await admin.request(`/api/admin/campaigns/${camp12Id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Admin Created Sustainability Drive (Updated)',
        status: 'Active',
      }),
    });
    console.log(`Admin update status: ${t12Update.status}, body:`, t12Update.body);

    // Fetch stats via admin API
    const t12Stats = await admin.request('/api/admin/campaigns/stats');
    console.log(`Admin stats status: ${t12Stats.status}, totalCampaigns:`, t12Stats.body?.stats?.totalCampaigns);

    if (t12Create.status === 201 && t12Update.status === 200 && t12Stats.status === 200) {
      console.log('✅ TEST 12 PASSED: Admin campaign management (create, update, stats) works flawlessly.\n');
    } else {
      throw new Error(`TEST 12 FAILED: Admin campaign management failed.`);
    }

    console.log('========================================================================');
    console.log('🎉 ALL 12 CAMPAIGN REGISTRATION & STATUS TESTS PASSED PERFECTLY!');
    console.log('========================================================================\n');
  } finally {
    // Clean up isolated test data
    console.log('--- CLEANUP: Removing isolated test records ---');
    if (testCampaignIds.length > 0) {
      await db.query(`DELETE FROM campaign_participants WHERE campaign_id IN (?)`, [testCampaignIds]);
      await db.query(`DELETE FROM admin_audit_logs WHERE target_id IN (?)`, [testCampaignIds]);
      await db.query(`DELETE FROM campaigns WHERE campaign_id IN (?)`, [testCampaignIds]);
      console.log(`Cleaned up ${testCampaignIds.length} test campaigns and associated records.`);
    }
    if (testUserIds.length > 0) {
      await db.query(`DELETE FROM users WHERE user_id IN (?)`, [testUserIds]);
      console.log(`Cleaned up ${testUserIds.length} test user records.`);
    }
    await db.end();
  }
}

runTests().catch((err) => {
  console.error('\n❌ TEST RUNNER FAILED WITH ERROR:', err);
  process.exit(1);
});
