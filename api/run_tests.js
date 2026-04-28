const http = require('http');

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(data && { 'Content-Length': Buffer.byteLength(data) })
      }
    };
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, data: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

const ok  = (msg) => console.log(`  ✓ ${msg}`);
const err = (msg) => console.log(`  ✗ ${msg}`);
const hdr = (msg) => console.log(`\n[${msg}]`);

async function run() {
  console.log('=== HOPES Hospital API Test Suite ===\n');

  let adminToken, doctorToken, patientToken;

  // ── 1. Admin Login ──────────────────────────────────────────────
  hdr('1. Admin Login');
  let r = await request('POST', '/api/auth/login', { email: 'rahul950rs@hopes', password: 'rahul@123hopes' });
  if (r.status === 200 && r.data.token) {
    adminToken = r.data.token;
    ok(`Login success | Role: ${r.data.user.role} | Name: ${r.data.user.name}`);
  } else {
    err(`Login failed: ${JSON.stringify(r.data)}`);
  }

  // ── 2. Doctor Login ─────────────────────────────────────────────
  hdr('2. Doctor Login');
  r = await request('POST', '/api/auth/login', { email: 'anjali.sharma@hopes.hospital', password: 'demo123' });
  if (r.status === 200 && r.data.token) {
    doctorToken = r.data.token;
    ok(`Login success | Role: ${r.data.user.role} | Name: ${r.data.user.name}`);
  } else {
    err(`Login failed: ${JSON.stringify(r.data)}`);
  }

  // ── 3. Patient Login ─────────────────────────────────────────────
  hdr('3. Patient Login');
  r = await request('POST', '/api/auth/login', { email: 'patient@hopes.hospital', password: '123456' });
  if (r.status === 200 && r.data.token) {
    patientToken = r.data.token;
    ok(`Login success | Role: ${r.data.user.role} | Name: ${r.data.user.name}`);
  } else {
    err(`Login failed: ${JSON.stringify(r.data)}`);
  }

  // ── 4. Admin: Get All Users ──────────────────────────────────────
  hdr('4. GET /api/admin/users');
  r = await request('GET', '/api/admin/users', null, adminToken);
  if (r.status === 200) {
    ok(`${r.data.length} users returned`);
    const roles = {};
    r.data.forEach(u => { roles[u.role] = (roles[u.role] || 0) + 1; });
    console.log('     Role breakdown:', JSON.stringify(roles));
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 5. Doctors List ──────────────────────────────────────────────
  hdr('5. GET /api/doctors');
  r = await request('GET', '/api/doctors', null, adminToken);
  if (r.status === 200) {
    ok(`${Array.isArray(r.data) ? r.data.length : '?'} doctors returned`);
    if (Array.isArray(r.data)) {
      r.data.slice(0, 3).forEach(d => console.log(`     → ${d.name} [${d.department}]`));
    }
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 6. Patient: Get Appointments ─────────────────────────────────
  hdr('6. GET /api/appointments (patient)');
  r = await request('GET', '/api/appointments', null, patientToken);
  if (r.status === 200) {
    ok(`${Array.isArray(r.data) ? r.data.length : '?'} appointments`);
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 7. Doctor: Get Appointments ──────────────────────────────────
  hdr('7. GET /api/appointments (doctor)');
  r = await request('GET', '/api/appointments', null, doctorToken);
  if (r.status === 200) {
    ok(`${Array.isArray(r.data) ? r.data.length : '?'} appointments`);
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 8. Prescriptions ─────────────────────────────────────────────
  hdr('8. GET /api/prescriptions (patient)');
  r = await request('GET', '/api/prescriptions', null, patientToken);
  if (r.status === 200) {
    ok(`${Array.isArray(r.data) ? r.data.length : '?'} prescriptions`);
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 9. Notifications ─────────────────────────────────────────────
  hdr('9. GET /api/notifications (patient)');
  r = await request('GET', '/api/notifications', null, patientToken);
  if (r.status === 200) {
    ok(`${Array.isArray(r.data) ? r.data.length : '?'} notifications`);
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 10. Admin Stats ───────────────────────────────────────────────
  hdr('10. GET /api/admin/stats');
  r = await request('GET', '/api/admin/stats', null, adminToken);
  if (r.status === 200) {
    ok(`Stats: ${JSON.stringify(r.data)}`);
  } else {
    err(`Failed (${r.status}): ${JSON.stringify(r.data)}`);
  }

  // ── 11. Auth Guard: No Token ──────────────────────────────────────
  hdr('11. Auth Guard Test (no token)');
  r = await request('GET', '/api/appointments', null, null);
  if (r.status === 401) {
    ok(`Correctly blocked (401)`);
  } else {
    err(`Expected 401, got ${r.status}`);
  }

  // ── 12. Role Guard: Patient → Admin Route ─────────────────────────
  hdr('12. Role Guard Test (patient → admin route)');
  r = await request('GET', '/api/admin/users', null, patientToken);
  if (r.status === 403) {
    ok(`Correctly blocked (403 Forbidden)`);
  } else {
    err(`Expected 403, got ${r.status}: ${JSON.stringify(r.data)}`);
  }

  console.log('\n=== Test Suite Complete ===');
}

run().catch(console.error);
