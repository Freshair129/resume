import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { GET as chatGet, POST as chatPost } from '../api/chat.js';
import { POST as leadPost } from '../api/lead.js';

const savedEnvironment = new Map();
const environmentKeys = ['GEMINI_API_KEY', 'GEMINI_MODEL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
const logLines = [];
const savedConsoleError = console.error;

beforeEach(() => {
  logLines.length = 0;
  console.error = (...values) => logLines.push(values.join(' '));
  for (const key of environmentKeys) {
    savedEnvironment.set(key, process.env[key]);
    delete process.env[key];
  }
});

afterEach(() => {
  globalThis.fetch = savedFetch;
  AbortSignal.timeout = savedTimeout;
  console.error = savedConsoleError;
  for (const key of environmentKeys) {
    const value = savedEnvironment.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  savedEnvironment.clear();
  assert.ok(logLines.every((line) => !line.includes(testApiKey)), 'API key must not appear in logs');
});

const savedFetch = globalThis.fetch;
const savedTimeout = AbortSignal.timeout;
const testApiKey = 'unit-test-gemini-key-must-not-leak';

function chatRequest(body, ip, raw = false) {
  return new Request('https://resume.test/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: raw ? body : JSON.stringify(body),
  });
}

async function postChat(body, ip, raw = false) {
  const response = await chatPost(chatRequest(body, ip, raw));
  const text = await response.text();
  assert.equal(text.includes(testApiKey), false, 'API key must not appear in a response');
  return { response, text, data: text ? JSON.parse(text) : null };
}

function stubReply(text = 'Hello') {
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers['x-goog-api-key'], testApiKey);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
}

test('chat GET reports unconfigured when the key is missing', async () => {
  const response = chatGet();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type').includes('application/json'), true);
  const text = await response.text();
  assert.equal(text.includes(testApiKey), false);
  assert.equal(JSON.parse(text).configured, false);
});

test('chat GET reports configured when a key is present', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  const text = await chatGet().text();
  assert.equal(text.includes(testApiKey), false);
  assert.equal(JSON.parse(text).configured, true);
});

test('chat POST returns 503 without a key', async () => {
  const { response } = await postChat({ message: 'Hi' }, 'chat-no-key');
  assert.equal(response.status, 503);
});

test('chat POST returns 400 for invalid JSON', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  const { response } = await postChat('{', 'chat-invalid-json', true);
  assert.equal(response.status, 400);
});

test('chat POST returns 400 when message is missing', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  assert.equal((await postChat({}, 'chat-no-message')).response.status, 400);
});

test('chat POST returns 413 when message exceeds 2000 characters', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  assert.equal((await postChat({ message: 'x'.repeat(2001) }, 'chat-long-message')).response.status, 413);
});

test('chat POST returns the expected success shape and sends a timeout signal', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  let timeoutMs;
  AbortSignal.timeout = (milliseconds) => {
    timeoutMs = milliseconds;
    return new AbortController().signal;
  };
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.signal instanceof AbortSignal, true);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hello' }] } }] }));
  };
  const { response, data } = await postChat({ message: 'Hi' }, 'chat-success');
  assert.equal(response.status, 200);
  assert.deepEqual(data, { response: 'Hello' });
  assert.equal(timeoutMs, 20000);
});

test('chat history begins with a user turn even when supplied history starts with model', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  globalThis.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.contents[0].role, 'user');
    assert.equal(payload.contents[0].parts[0].text, 'user turn');
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
  };
  const { response } = await postChat({ message: 'follow up', history: [
    { role: 'model', content: 'old model turn' },
    { role: 'user', content: 'user turn' },
  ] }, 'chat-history-start');
  assert.equal(response.status, 200);
});

test('chat history is capped at 12000 characters by dropping oldest turns', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  globalThis.fetch = async (_url, options) => {
    const contents = JSON.parse(options.body).contents;
    const history = contents.slice(0, -1);
    assert.ok(history.reduce((sum, turn) => sum + turn.parts[0].text.length, 0) <= 12000);
    assert.ok(history.every((turn) => turn.parts[0].text !== 'a'.repeat(2000)));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
  };
  const history = Array.from({ length: 8 }, (_, index) => ({
    role: 'user', content: String.fromCharCode(97 + index).repeat(2000),
  }));
  const { response } = await postChat({ message: 'latest', history }, 'chat-history-cap');
  assert.equal(response.status, 200);
});

test('chat POST returns 502 for an upstream non-OK response', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  globalThis.fetch = async () => new Response('secret-like upstream response', { status: 503 });
  assert.equal((await postChat({ message: 'Hi' }, 'chat-upstream-status')).response.status, 502);
});

test('chat POST returns 502 when fetch rejects', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  globalThis.fetch = async () => { throw new Error(`network failed ${testApiKey}`); };
  assert.equal((await postChat({ message: 'Hi' }, 'chat-fetch-reject')).response.status, 502);
});

test('chat POST returns 504 when fetch rejects with TimeoutError', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  globalThis.fetch = async () => { throw Object.assign(new Error('timed out'), { name: 'TimeoutError' }); };
  assert.equal((await postChat({ message: 'Hi' }, 'chat-fetch-timeout')).response.status, 504);
});

test('chat POST returns 502 when parsing upstream JSON fails', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  globalThis.fetch = async () => new Response('{invalid json', { status: 200 });
  assert.equal((await postChat({ message: 'Hi' }, 'chat-invalid-upstream-json')).response.status, 502);
});

test('chat POST returns 502 for malformed successful upstream payloads', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  const payloads = [null, { candidates: [{ content: { parts: {} } }] }, { candidates: [{ content: { parts: [null] } }] }];
  for (const [index, payload] of payloads.entries()) {
    globalThis.fetch = async () => new Response(JSON.stringify(payload));
    assert.equal((await postChat({ message: 'Hi' }, `chat-malformed-${index}`)).response.status, 502);
  }
});

test('chat POST limits the 21st valid message and includes Retry-After', async () => {
  process.env.GEMINI_API_KEY = testApiKey;
  stubReply();
  const ip = 'chat-limit-unique';
  for (let index = 0; index < 20; index += 1) {
    assert.equal((await postChat({ message: 'Hi' }, ip)).response.status, 200);
  }
  const { response, data } = await postChat({ message: 'Hi' }, ip);
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('retry-after')) > 0);
  assert.equal(typeof data.error, 'string');
});

test('lead POST rejects a non-object body', async () => {
  const response = await leadPost(new Request('https://resume.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]',
  }));
  assert.equal(response.status, 400);
});

test('lead POST rejects a missing name', async () => {
  const response = await leadPost(new Request('https://resume.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'x@example.com' }),
  }));
  assert.equal(response.status, 400);
});

test('lead POST requires email or phone', async () => {
  const response = await leadPost(new Request('https://resume.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test' }),
  }));
  assert.equal(response.status, 400);
});

test('lead POST rejects malformed email', async () => {
  const response = await leadPost(new Request('https://resume.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test', email: 'bad' }),
  }));
  assert.equal(response.status, 400);
});

test('lead POST returns 201 for honeypot without storage configuration', async () => {
  const response = await leadPost(new Request('https://resume.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test', website: 'bot' }),
  }));
  assert.equal(response.status, 201);
});

test('lead POST returns 503 when Supabase env vars are unset', async () => {
  const response = await leadPost(new Request('https://resume.test/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': 'lead-no-supabase' },
    body: JSON.stringify({ name: 'Test', email: 'test@example.com' }),
  }));
  assert.equal(response.status, 503);
});
