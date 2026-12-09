import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from './app.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('BookMyDoc API Tests', () => {
  it('GET /api/health returns status ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
  });

  it('GET /api/doctors returns doctor list', async () => {
    const res = await fetch(`${baseUrl}/api/doctors`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data) && data.length > 0);
  });

  it('POST /api/appointments creates a booking', async () => {
    const res = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: 'Test Patient',
        doctorId: 1,
        date: '2026-12-15'
      })
    });
    assert.equal(res.status, 201);
    const booking = await res.json();
    assert.equal(booking.patientName, 'Test Patient');
  });
});
