import { createHash } from 'node:crypto';

export function clientKey(request) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const address = forwardedFor?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')?.trim()
    || 'unknown';
  return createHash('sha256').update(address).digest('hex');
}

export function createRateLimiter({ limit, windowMs, maxKeys = 5000 }) {
  const hitsByKey = new Map();

  function prune(now) {
    for (const [key, timestamps] of hitsByKey) {
      const active = timestamps.filter((timestamp) => now - timestamp < windowMs);
      if (active.length) hitsByKey.set(key, active);
      else hitsByKey.delete(key);
    }
  }

  function trimKeys() {
    while (hitsByKey.size > maxKeys) {
      hitsByKey.delete(hitsByKey.keys().next().value);
    }
  }

  return {
    check(key, now = Date.now()) {
      prune(now);
      const timestamps = hitsByKey.get(key) || [];
      if (timestamps.length >= limit) {
        const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
        return { limited: true, retryAfterSeconds };
      }

      timestamps.push(now);
      hitsByKey.set(key, timestamps);
      trimKeys();
      return { limited: false, retryAfterSeconds: 0 };
    },
  };
}
