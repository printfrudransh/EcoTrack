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

async function runTests() {
  console.log('===============================================================');
  console.log('🧪 OFFICIAL ENVIRONMENTAL IMPACT CALCULATIONS & SYNC TEST SUITE');
  console.log('===============================================================\n');

  const db = await mysql.createConnection({
    socketPath: '/tmp/mysql_ecotrack.sock',
    user: 'root',
    database: 'ecotrack_db',
  });

  const studentA = new SessionClient('Student A');
  const studentB = new SessionClient('Student B');
  const admin = new SessionClient('Admin');

  const stamp = Date.now();
  const emailA = `test_impact_a_${stamp}@bmsce.ac.in`;
  const emailB = `test_impact_b_${stamp}@bmsce.ac.in`;

  let userAId = null;
  let userBId = null;

  try {
    // 0. Admin Login
    console.log('--- STEP 0: Admin Authentication ---');
    const adminLoginRes = await admin.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@ecotrack.demo', password: '6769' }),
    });
    if (!adminLoginRes.ok) throw new Error(`Admin login failed: ${JSON.stringify(adminLoginRes.body)}`);
    console.log('✅ Admin logged in successfully.');

    // 0b. Register & Login Student A
    const regARes = await studentA.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Impact Test Student Alpha',
        email: emailA,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Computer Science',
        studentId: `1BM25CS${Math.floor(100 + Math.random() * 899)}`,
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
    console.log(`✅ Registered & logged in Student A: #${userAId} (${emailA})`);

    // Verify initial impact stats for Student A are strictly 0
    const initImpactRes = await studentA.request('/api/activities/impact/summary');
    if (!initImpactRes.ok) throw new Error(`Initial impact summary failed: ${JSON.stringify(initImpactRes.body)}`);
    const s0 = initImpactRes.body.summary;
    console.log('📊 Student A Initial Verified Impact Summary:', s0);
    if (s0.verifiedWasteRecycledKg !== 0 || s0.verifiedTreesPlanted !== 0 ||
        s0.verifiedWaterConservedL !== 0 || s0.verifiedEnergySavedKWh !== 0 ||
        s0.co2EmissionsAvoidedKg !== 0 || s0.approvedActivitiesCount !== 0) {
      throw new Error(`Initial Student A stats were not zero: ${JSON.stringify(s0)}`);
    }

    // -------------------------------------------------------------------------
    // TEST A: Energy and CO₂
    // -------------------------------------------------------------------------
    console.log('\n--- TEST A: Energy Saved & CEA CO₂ Baseline Calculation ---');
    // Student submits an energy-saving activity: 10 kWh saved
    const energySubmitRes = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'energy-water',
        categoryName: 'Energy & Water Conservation',
        activityName: 'Switched off unused lights or equipment',
        quantity: 10,
        unit: 'kWh',
        statement: 'Shut down computer labs during lunch break saving measured 10 kWh.',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });
    if (!energySubmitRes.ok) throw new Error(`Energy activity submission failed: ${JSON.stringify(energySubmitRes.body)}`);
    const energyActId = energySubmitRes.body.activity.activity_id;
    console.log(`✅ Student A submitted energy activity #${energyActId} (10 kWh).`);

    // Verify Pending activity does NOT yet affect verified impact
    const summaryWhilePending = await studentA.request('/api/activities/impact/summary');
    if (summaryWhilePending.body.summary.verifiedEnergySavedKWh !== 0) {
      throw new Error('Pending activity improperly contributed to verified energy impact!');
    }

    // Admin Approves the Energy Activity
    const approveEnergyRes = await admin.request(`/api/activities/${energyActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Verified by campus electrical supervisor.' }),
    });
    if (!approveEnergyRes.ok) throw new Error(`Admin approval failed: ${JSON.stringify(approveEnergyRes.body)}`);
    console.log(`✅ Admin approved energy activity #${energyActId}.`);

    // Verify Impact Summary for Student A
    const summaryAfterEnergy = await studentA.request('/api/activities/impact/summary');
    const sEnergy = summaryAfterEnergy.body.summary;
    console.log('📊 Student A Impact after Energy Approval:', {
      energySavedKWh: sEnergy.verifiedEnergySavedKWh,
      co2AvoidedKg: sEnergy.co2EmissionsAvoidedKg,
      approvedCount: sEnergy.approvedActivitiesCount,
    });

    if (sEnergy.verifiedEnergySavedKWh !== 10) {
      throw new Error(`Expected 10 kWh saved, got: ${sEnergy.verifiedEnergySavedKWh}`);
    }
    // 10 kWh * 0.675 kg CO2/kWh = 6.75 kg CO2
    if (sEnergy.co2EmissionsAvoidedKg !== 6.75) {
      throw new Error(`Expected 6.75 kg CO2 avoided, got: ${sEnergy.co2EmissionsAvoidedKg}`);
    }
    console.log('✅ TEST A PASSED: Verified 10 kWh saved and exact CEA Version 22.0 CO₂ factor (10 × 0.675 = 6.75 kg CO₂).');

    // Verify Impact History & Calculation audit trail
    const historyRes = await studentA.request('/api/activities/impact/history');
    if (!historyRes.ok) throw new Error(`Impact history failed: ${JSON.stringify(historyRes.body)}`);
    const history = historyRes.body.history;
    const co2Item = history.find(h => h.impact_type === 'co2_avoided');
    if (!co2Item) throw new Error('CO2 avoided item missing in impact history!');
    console.log('🔍 Verified Calculation Audit Item:', {
      formula: co2Item.calculation_formula,
      factor: co2Item.emission_factor,
      source: co2Item.emission_factor_source,
      version: co2Item.emission_factor_version,
      source_url: co2Item.source_url,
    });
    if (!co2Item.emission_factor_source.includes('Central Electricity Authority')) {
      throw new Error(`Incorrect authority source: ${co2Item.emission_factor_source}`);
    }

    // -------------------------------------------------------------------------
    // TEST B: Water Conservation & Duplicate Prevention
    // -------------------------------------------------------------------------
    console.log('\n--- TEST B: Water Conservation & Duplicate Approval Protection ---');
    const waterSubmitRes = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'energy-water',
        categoryName: 'Energy & Water Conservation',
        activityName: 'Participated in a water-saving initiative',
        quantity: 50,
        unit: 'litres',
        statement: 'Monitored hostel rainwater harvesting and tap flow reduction, conserving 50 litres.',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });
    if (!waterSubmitRes.ok) throw new Error(`Water submission failed: ${JSON.stringify(waterSubmitRes.body)}`);
    const waterActId = waterSubmitRes.body.activity.activity_id;
    console.log(`✅ Student A submitted water activity #${waterActId} (50 L).`);

    // Admin Approves Water Activity
    const approveWaterRes1 = await admin.request(`/api/activities/${waterActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Water conservation verified.' }),
    });
    if (!approveWaterRes1.ok) throw new Error(`Water approval failed: ${JSON.stringify(approveWaterRes1.body)}`);

    // Click Approve AGAIN to test idempotent duplicate prevention
    const approveWaterRes2 = await admin.request(`/api/activities/${waterActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Repeated approval test click.' }),
    });
    if (!approveWaterRes2.ok) throw new Error(`Repeated approval failed: ${JSON.stringify(approveWaterRes2.body)}`);

    // Check database records count in MySQL
    const [waterRows] = await db.query(
      `SELECT * FROM environmental_impacts WHERE activity_id = ? AND impact_type = 'water_conserved'`,
      [waterActId]
    );
    if (waterRows.length !== 1) {
      throw new Error(`Expected exactly 1 water impact row, but found ${waterRows.length}! Duplicate protection failed!`);
    }

    const summaryAfterWater = await studentA.request('/api/activities/impact/summary');
    const sWater = summaryAfterWater.body.summary;
    console.log('📊 Student A Impact after Water Approval:', {
      waterConservedL: sWater.verifiedWaterConservedL,
      co2AvoidedKg: sWater.co2EmissionsAvoidedKg,
    });
    if (sWater.verifiedWaterConservedL !== 50) {
      throw new Error(`Expected 50 L conserved, got: ${sWater.verifiedWaterConservedL}`);
    }
    // Water savings must NOT add to CO2 avoided!
    if (sWater.co2EmissionsAvoidedKg !== 6.75) {
      throw new Error(`Water incorrectly affected CO2! Expected 6.75, got: ${sWater.co2EmissionsAvoidedKg}`);
    }
    console.log('✅ TEST B PASSED: Water conserved 50 L verified. No duplication on repeated approval. Zero false CO₂ added.');

    // -------------------------------------------------------------------------
    // TEST C: Waste Recycling
    // -------------------------------------------------------------------------
    console.log('\n--- TEST C: Waste Recycling & Material Diversion ---');
    // Create multipart form with dummy image evidence
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const formFields = [
      { name: 'categoryId', value: 'waste-recycling' },
      { name: 'categoryName', value: 'Waste & Recycling' },
      { name: 'activityName', value: 'Recycled plastic, paper, glass, or metal' },
      { name: 'quantity', value: '5000' },
      { name: 'unit', value: 'grams' },
      { name: 'statement', value: 'Segregated and recycled plastic bottles and containers from campus cafeteria.' },
      { name: 'activityDate', value: new Date().toISOString().split('T')[0] },
    ];

    let multipartBody = '';
    for (const f of formFields) {
      multipartBody += `--${boundary}\r\nContent-Disposition: form-data; name="${f.name}"\r\n\r\n${f.value}\r\n`;
    }
    multipartBody += `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="recycling_proof.png"\r\nContent-Type: image/png\r\n\r\n`;
    const dummyImageBytes = Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2D0B400000000049454E44AE426082', 'hex');
    const fullBody = Buffer.concat([
      Buffer.from(multipartBody, 'utf-8'),
      dummyImageBytes,
      Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8'),
    ]);

    const wasteSubmitRes = await studentA.request('/api/activities', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: fullBody,
    });
    if (!wasteSubmitRes.ok) throw new Error(`Waste submission failed: ${JSON.stringify(wasteSubmitRes.body)}`);
    const wasteActId = wasteSubmitRes.body.activity.activity_id;
    console.log(`✅ Student A submitted waste activity #${wasteActId} (5000 grams).`);

    // Admin Approves Waste Activity
    const approveWasteRes = await admin.request(`/api/activities/${wasteActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Cafeteria plastic recycling verified.' }),
    });
    if (!approveWasteRes.ok) throw new Error(`Waste approval failed: ${JSON.stringify(approveWasteRes.body)}`);

    const summaryAfterWaste = await studentA.request('/api/activities/impact/summary');
    const sWaste = summaryAfterWaste.body.summary;
    const plasticItem = (sWaste.wasteBreakdown || []).find(w => w.material === 'Plastic');
    console.log('📊 Student A Impact after Waste Approval:', {
      wasteRecycledKg: sWaste.verifiedWasteRecycledKg,
      plasticRecycledKg: plasticItem?.quantityKg,
      co2AvoidedKg: sWaste.co2EmissionsAvoidedKg,
    });
    // 5000 grams = 5.0 kg
    if (sWaste.verifiedWasteRecycledKg !== 5.0) {
      throw new Error(`Expected 5.0 kg recycled waste, got: ${sWaste.verifiedWasteRecycledKg}`);
    }
    if (!plasticItem || plasticItem.quantityKg !== 5.0) {
      throw new Error(`Expected 5.0 kg in Plastic waste stream, got: ${plasticItem?.quantityKg}`);
    }
    // Strict requirement: Do NOT treat kg of waste as kg of CO2 avoided!
    if (sWaste.co2EmissionsAvoidedKg !== 6.75) {
      throw new Error(`Waste converted into CO2! Expected 6.75, got: ${sWaste.co2EmissionsAvoidedKg}`);
    }
    console.log('✅ TEST C PASSED: 5000 grams converted accurately to 5 kg Plastic recycling. No fake CO₂ added.');

    // -------------------------------------------------------------------------
    // TEST D: Tree Planting
    // -------------------------------------------------------------------------
    console.log('\n--- TEST D: Tree Planting & Biodiversity Count ---');
    let treeForm = '';
    const treeFields = [
      { name: 'categoryId', value: 'tree-planting' },
      { name: 'categoryName', value: 'Tree Planting & Biodiversity' },
      { name: 'activityName', value: 'Planted a sapling' },
      { name: 'quantity', value: '3' },
      { name: 'unit', value: 'trees' },
      { name: 'statement', value: 'Planted 3 native Neem and Peepal saplings near the campus botanical garden.' },
      { name: 'activityDate', value: new Date().toISOString().split('T')[0] },
    ];
    for (const f of treeFields) {
      treeForm += `--${boundary}\r\nContent-Disposition: form-data; name="${f.name}"\r\n\r\n${f.value}\r\n`;
    }
    treeForm += `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="trees_proof.png"\r\nContent-Type: image/png\r\n\r\n`;
    const treeFullBody = Buffer.concat([
      Buffer.from(treeForm, 'utf-8'),
      dummyImageBytes,
      Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8'),
    ]);

    const treeSubmitRes = await studentA.request('/api/activities', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: treeFullBody,
    });
    if (!treeSubmitRes.ok) throw new Error(`Tree submission failed: ${JSON.stringify(treeSubmitRes.body)}`);
    const treeActId = treeSubmitRes.body.activity.activity_id;
    console.log(`✅ Student A submitted tree activity #${treeActId} (3 trees).`);

    // Admin Approves Tree Activity
    const approveTreeRes = await admin.request(`/api/activities/${treeActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Saplings verified by horticulture team.' }),
    });
    if (!approveTreeRes.ok) throw new Error(`Tree approval failed: ${JSON.stringify(approveTreeRes.body)}`);

    const summaryAfterTree = await studentA.request('/api/activities/impact/summary');
    const sTree = summaryAfterTree.body.summary;
    console.log('📊 Student A Impact after Tree Approval:', {
      treesPlanted: sTree.verifiedTreesPlanted,
      co2AvoidedKg: sTree.co2EmissionsAvoidedKg,
    });
    if (sTree.verifiedTreesPlanted !== 3) {
      throw new Error(`Expected 3 trees planted, got: ${sTree.verifiedTreesPlanted}`);
    }
    // Strict requirement: Trees must NOT be converted to invented CO2 absorption
    if (sTree.co2EmissionsAvoidedKg !== 6.75) {
      throw new Error(`Tree planting converted into CO2! Expected 6.75, got: ${sTree.co2EmissionsAvoidedKg}`);
    }
    console.log('✅ TEST D PASSED: 3 trees counted. Carbon sequestration strictly separated from direct count.');

    // -------------------------------------------------------------------------
    // TEST E: Unquantifiable Activities (Awareness / Sustainable Transport)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST E: Unquantifiable Awareness Activities ---');
    const awareSubmitRes = await studentA.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'community-awareness',
        categoryName: 'Community & Awareness',
        activityName: 'Participated in an environmental workshop',
        quantity: 1,
        unit: 'session',
        statement: 'Attended the campus circular economy workshop and pledge.',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });
    if (!awareSubmitRes.ok) throw new Error(`Awareness submission failed: ${JSON.stringify(awareSubmitRes.body)}`);
    const awareActId = awareSubmitRes.body.activity.activity_id;

    // Admin Approves
    const approveAwareRes = await admin.request(`/api/activities/${awareActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Workshop attendance confirmed.' }),
    });
    if (!approveAwareRes.ok) throw new Error(`Awareness approval failed: ${JSON.stringify(approveAwareRes.body)}`);

    const summaryAfterAware = await studentA.request('/api/activities/impact/summary');
    const sAware = summaryAfterAware.body.summary;
    console.log('📊 Student A Impact after Awareness Approval:', {
      approvedCount: sAware.approvedActivitiesCount,
      energySavedKWh: sAware.verifiedEnergySavedKWh,
      co2AvoidedKg: sAware.co2EmissionsAvoidedKg,
    });
    // Approved count incremented to 5
    if (sAware.approvedActivitiesCount !== 5) {
      throw new Error(`Expected 5 approved activities, got: ${sAware.approvedActivitiesCount}`);
    }
    // Physical metrics remain identical
    if (sAware.verifiedEnergySavedKWh !== 10 || sAware.co2EmissionsAvoidedKg !== 6.75 ||
        sAware.verifiedWaterConservedL !== 50 || sAware.verifiedWasteRecycledKg !== 5 ||
        sAware.verifiedTreesPlanted !== 3) {
      throw new Error('Unquantifiable activity generated unsupported impact metrics!');
    }
    console.log('✅ TEST E PASSED: Activity approved and counted, zero unsupported physical impact generated.');

    // -------------------------------------------------------------------------
    // TEST F: Student Isolation
    // -------------------------------------------------------------------------
    console.log('\n--- TEST F: Student Isolation & Data Separation ---');
    // Register Student B
    const regBRes = await studentB.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Impact Test Student Beta',
        email: emailB,
        password: 'Password#123',
        confirmPassword: 'Password#123',
        college: 'BMS College of Engineering',
        department: 'Mechanical',
        studentId: `1BM25ME${Math.floor(100 + Math.random() * 899)}`,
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
    console.log(`✅ Registered & logged in Student B: #${userBId} (${emailB})`);

    // Check Student B impact summary - must be 0!
    const summaryB0 = await studentB.request('/api/activities/impact/summary');
    const sB0 = summaryB0.body.summary;
    console.log('📊 Student B Initial Impact Summary (must be 0):', sB0);
    if (sB0.verifiedEnergySavedKWh !== 0 || sB0.co2EmissionsAvoidedKg !== 0 ||
        sB0.verifiedWaterConservedL !== 0 || sB0.verifiedWasteRecycledKg !== 0) {
      throw new Error('Student B was contaminated with Student A records!');
    }

    // Student B logs their own 20 kWh energy savings
    const submitBRes = await studentB.request('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: 'energy-water',
        categoryName: 'Energy & Water Conservation',
        activityName: 'Switched off unused lights or equipment',
        quantity: 20,
        unit: 'kWh',
        statement: 'Switched off heavy mechanical lab heaters over the weekend (20 kWh).',
        activityDate: new Date().toISOString().split('T')[0],
      }),
    });
    const actBId = submitBRes.body.activity.activity_id;
    await admin.request(`/api/activities/${actBId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved' }),
    });

    const summaryBAfter = await studentB.request('/api/activities/impact/summary');
    const sBAfter = summaryBAfter.body.summary;
    console.log('📊 Student B Impact after Approval:', {
      energySavedKWh: sBAfter.verifiedEnergySavedKWh,
      co2AvoidedKg: sBAfter.co2EmissionsAvoidedKg,
    });
    // 20 kWh * 0.675 = 13.5 kg CO2
    if (sBAfter.verifiedEnergySavedKWh !== 20 || sBAfter.co2EmissionsAvoidedKg !== 13.5) {
      throw new Error(`Student B stats incorrect: ${JSON.stringify(sBAfter)}`);
    }

    // Verify Student A remains completely unaffected
    const summaryACheck = await studentA.request('/api/activities/impact/summary');
    const sACheck = summaryACheck.body.summary;
    if (sACheck.verifiedEnergySavedKWh !== 10 || sACheck.co2EmissionsAvoidedKg !== 6.75) {
      throw new Error(`Student A stats were corrupted by Student B! ${JSON.stringify(sACheck)}`);
    }
    console.log('✅ TEST F PASSED: Student isolation perfectly maintained. Zero cross-student data leakage.');

    // -------------------------------------------------------------------------
    // TEST G: Status Reversal & Persistence
    // -------------------------------------------------------------------------
    console.log('\n--- TEST G: Status Reversal, Re-approval & Persistence ---');
    // Admin Rejects Student A's energy activity
    const rejectEnergyRes = await admin.request(`/api/activities/${energyActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Rejected', rejectionReason: 'Meter reading unsubstantiated on audit.', adminNote: 'Meter reading unsubstantiated on audit.' }),
    });
    if (!rejectEnergyRes.ok) throw new Error(`Energy rejection failed: ${JSON.stringify(rejectEnergyRes.body)}`);

    const summaryAfterReject = await studentA.request('/api/activities/impact/summary');
    const sReject = summaryAfterReject.body.summary;
    console.log('📊 Student A Impact after Energy Activity Rejection:', {
      energySavedKWh: sReject.verifiedEnergySavedKWh,
      co2AvoidedKg: sReject.co2EmissionsAvoidedKg,
    });
    if (sReject.verifiedEnergySavedKWh !== 0 || sReject.co2EmissionsAvoidedKg !== 0) {
      throw new Error(`Rejection failed to reverse energy and CO2 impact! ${JSON.stringify(sReject)}`);
    }

    // Re-approve energy activity
    await admin.request(`/api/activities/${energyActId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', note: 'Resubmitted log verified.' }),
    });
    const summaryRestored = await studentA.request('/api/activities/impact/summary');
    if (summaryRestored.body.summary.verifiedEnergySavedKWh !== 10 ||
        summaryRestored.body.summary.co2EmissionsAvoidedKg !== 6.75) {
      throw new Error('Re-approval failed to restore verified impact!');
    }

    // Test Persistence across fresh session
    const studentA2 = new SessionClient('Student A (New Session)');
    await studentA2.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'Password#123' }),
    });
    const summarySession2 = await studentA2.request('/api/activities/impact/summary');
    const s2 = summarySession2.body.summary;
    if (s2.verifiedEnergySavedKWh !== 10 || s2.co2EmissionsAvoidedKg !== 6.75 ||
        s2.verifiedWaterConservedL !== 50 || s2.verifiedWasteRecycledKg !== 5 ||
        s2.verifiedTreesPlanted !== 3) {
      throw new Error(`Session persistence failed! ${JSON.stringify(s2)}`);
    }
    console.log('✅ TEST G PASSED: Impact accurately reversed on rejection, restored on re-approval, and fully persisted across sessions.');

    console.log('\n===============================================================');
    console.log('🎉 ALL END-TO-END IMPACT CALCULATION TESTS PASSED SUCCESSFULLY!');
    console.log('===============================================================\n');

  } finally {
    // Clean up test students and their records
    console.log('🧹 Cleaning up test accounts...');
    if (userAId) {
      await db.query(`DELETE FROM environmental_impacts WHERE student_id = ?`, [userAId]);
      await db.query(`DELETE FROM points_transactions WHERE user_id = ?`, [userAId]);
      await db.query(`DELETE FROM activity_status_history WHERE activity_id IN (SELECT activity_id FROM activities WHERE user_id = ?)`, [userAId]);
      await db.query(`DELETE FROM activities WHERE user_id = ?`, [userAId]);
      await db.query(`DELETE FROM users WHERE user_id = ?`, [userAId]);
    }
    if (userBId) {
      await db.query(`DELETE FROM environmental_impacts WHERE student_id = ?`, [userBId]);
      await db.query(`DELETE FROM points_transactions WHERE user_id = ?`, [userBId]);
      await db.query(`DELETE FROM activity_status_history WHERE activity_id IN (SELECT activity_id FROM activities WHERE user_id = ?)`, [userBId]);
      await db.query(`DELETE FROM activities WHERE user_id = ?`, [userBId]);
      await db.query(`DELETE FROM users WHERE user_id = ?`, [userBId]);
    }
    await db.end();
    console.log('✅ Test accounts safely cleaned up. Database in pristine state.');
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
