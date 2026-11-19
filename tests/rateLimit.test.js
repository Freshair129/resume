import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { clientKey, createRateLimiter } from '../api/_lib/rateLimit.js';

test('allows up to the limit and blocks the next call with a positive retry delay', () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 10000 });
  assert.deepEqual(limiter.check('client', 1000), { limited: false, retryAfterSeconds: 0 });
  assert.deepEqual(limiter.check('client', 2000), { limited: false, retryAfterSeconds: 0 });
  const result = limiter.check('client', 3000);
  assert.equal(result.limited, true);
  assert.ok(result.retryAfterSeconds > 0);
});

test('allows requests again after the window expires', () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
  assert.equal(limiter.check('client', 100).limited, false);
  assert.equal(limiter.check('client', 1099).limited, true);
  assert.equal(limiter.check('client', 1100).limited, false);
});

test('drops the oldest keys when maxKeys is exceeded', () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 10000, maxKeys: 2 });
  limiter.check('first', 1);
  limiter.check('second', 2);
  limiter.check('third', 3);
  assert.equal(limiter.check('second', 4).limited, true);
  assert.equal(limiter.check('first', 5).limited, false);
});

test('hashes the first forwarded address', () => {
  const request = new Request('https://example.test', {
    headers: { 'x-forwarded-for': ' 192.0.2.1, 198.51.100.2' },
  });
  assert.equal(clientKey(request), createHash('sha256').update('192.0.2.1').digest('hex'));
});

test('falls back to real IP and hashes unknown when no address exists', () => {
  const realIp = new Request('https://example.test', { headers: { 'x-real-ip': '203.0.113.8' } });
  const unknown = new Request('https://example.test');
  assert.equal(clientKey(realIp), createHash('sha256').update('203.0.113.8').digest('hex'));
  assert.equal(clientKey(unknown), createHash('sha256').update('unknown').digest('hex'));
});
