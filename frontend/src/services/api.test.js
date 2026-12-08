import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, createApiClient } from './api.js';

test('sends Bearer auth and JSON bodies and parses JSON responses', async () => {
  const apiRequest = createApiClient('http://localhost:5000/api/v1/');
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'http://localhost:5000/api/v1/appointments');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.get('Authorization'), 'Bearer test-token');
    assert.equal(options.headers.get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(options.body), { doctorId: 'doctor-1' });
    return new Response(JSON.stringify({ appointmentNo: 'MS-1' }), {
      headers: { 'Content-Type': 'application/json' },
      status: 201,
    });
  };

  try {
    assert.deepEqual(await apiRequest('/appointments', {
      body: { doctorId: 'doctor-1' },
      method: 'POST',
      token: 'test-token',
    }), { appointmentNo: 'MS-1' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('preserves server error messages and HTTP status codes', async () => {
  const apiRequest = createApiClient('http://localhost:5000/api/v1');
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ message: 'That slot is already booked.' }), {
    headers: { 'Content-Type': 'application/json' },
    status: 409,
  });

  try {
    await assert.rejects(
      apiRequest('appointments', { method: 'POST' }),
      (error) => error instanceof ApiError
        && error.status === 409
        && error.message === 'That slot is already booked.',
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
