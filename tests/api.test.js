import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { GET as chatGet, POST as chatPost, buildMessages } from '../api/chat.js';
import { POST as leadPost } from '../api/lead.js';

const savedEnvironment = new Map();
const environmentKeys = [
  'ANTHROPIC_API_KEY', 'CLAUDE_MODEL', 'KNOWLEDGE_API_ORIGIN', 'PORTFOLIO_BRIDGE_TOKEN',
  'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY',
];
const logLines = [];
const savedConsoleError = console.error;
const savedFetch = globalThis.fetch;
const testApiKey = 'unit-test-anthropic-key-must-not-leak';
const bridgeToken = 'unit-test-bridge-token-must-not-leak-0123456789';
const kbOrigin = 'https://knowledge.example.test';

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
  console.error = savedConsoleError;
  for (const key of environmentKeys) {
    const value = savedEnvironment.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  savedEnvironment.clear();
  assert.ok(logLines.every((line) => !line.includes(testApiKey) && !line.includes(bridgeToken)), 'secrets must not appear in logs');
});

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
  assert.equal(text.includes(bridgeToken), false, 'bridge token must not appear in a response');
  return { response, text, data: text ? JSON.parse(text) : null };
}

const claudeMessage = (text, extra = {}) => ({
  id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-opus-5-5',
  content: text === null ? [] : [{ type: 'text', text }],
  stop_reason: 'end_turn', stop_sequence: null,
  usage: { input_tokens: 1, output_tokens: 1 },
  ...extra,
});

const isClaude = (url) => String(url).startsWith('https://api.anthropic.com/');
const isKnowledge = (url) => String(url) === `${kbOrigin}/api/chat`;

// Routes fetch by host. Handlers receive (url, init) and return a Response.
function stubFetch({ claude, knowledge }) {
  const calls = { claude: [], knowledge: [] };
  globalThis.fetch = async (url, init = {}) => {
    if (isClaude(url)) {
      calls.claude.push({ url, init, body: JSON.parse(init.body) });
      if (!claude) throw new Error('unexpected Claude call');
      return claude(url, init);
    }
    if (isKnowledge(url)) {
      calls.knowledge.push({ url, init, body: JSON.parse(init.body) });
      if (!knowledge) throw new Error('unexpected knowledge call');
      return knowledge(url, init);
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  return calls;
}

const okJson = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json' },
});

test('chat GET reports unconfigured when no source is set', async () => {
  const data = await chatGet().json();
  assert.equal(data.configured, false);
  assert.equal(data.knowledge, false);
  assert.equal(data.claude, false);
  assert.equal(data.model, 'claude-opus-5-5');
});

test('chat GET reports each configured source without leaking values', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  const text = await chatGet().text();
  const data = JSON.parse(text);
  assert.equal(data.configured, true);
  assert.equal(data.knowledge, true);
  assert.equal(data.claude, true);
  assert.equal(text.includes(testApiKey) || text.includes(bridgeToken), false);
});

test('knowledge config rejects a non-HTTPS origin or a short token', async () => {
  process.env.KNOWLEDGE_API_ORIGIN = 'http://knowledge.example.test';
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  assert.equal((await chatGet().json()).knowledge, false);
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = 'short';
  assert.equal((await chatGet().json()).knowledge, false);
});

test('chat POST returns 503 without any source', async () => {
  const { response } = await postChat({ message: 'Hi' }, 'chat-no-source');
  assert.equal(response.status, 503);
});

test('chat POST validates the body', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  assert.equal((await postChat('{', 'chat-invalid-json', true)).response.status, 400);
  assert.equal((await postChat({}, 'chat-no-message')).response.status, 400);
  assert.equal((await postChat({ message: 'x'.repeat(2001) }, 'chat-long-message')).response.status, 413);
});

test('chat POST answers with Claude when no knowledge base is set', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  const calls = stubFetch({ claude: () => okJson(claudeMessage('Hello')) });
  const { response, data } = await postChat({ message: 'Hi' }, 'chat-claude');
  assert.equal(response.status, 200);
  assert.deepEqual(data, { response: 'Hello', source: 'claude' });
  const { body, init } = calls.claude[0];
  const sent = new Headers(init.headers);
  assert.ok([sent.get('x-api-key'), sent.get('authorization')].some((value) => value?.includes(testApiKey)));
  assert.ok(sent.get('anthropic-beta').includes('server-side-fallback-2026-07-01'));
  assert.equal(body.model, 'claude-opus-5-5');
  assert.equal(body.fallbacks, 'default');
  assert.equal(body.output_config.effort, 'low');
  assert.ok(body.system[0].text.includes('Pornpon Thanasuwannatarn'));
  assert.deepEqual(body.messages.at(-1), { role: 'user', content: 'Hi' });
});

test('buildMessages starts with a user turn and caps history at 12000 characters', () => {
  const started = buildMessages([
    { role: 'model', content: 'old model turn' },
    { role: 'user', content: 'user turn' },
  ], 'follow up');
  assert.equal(started[0].role, 'user');
  assert.equal(started[0].content, 'user turn');

  const history = Array.from({ length: 8 }, (_, index) => ({
    role: 'user', content: String.fromCharCode(97 + index).repeat(2000),
  }));
  const capped = buildMessages(history, 'latest').slice(0, -1);
  assert.ok(capped.reduce((sum, turn) => sum + turn.content.length, 0) <= 12000);
  assert.ok(capped.every((turn) => turn.content !== 'a'.repeat(2000)));
});

test('chat POST answers from the knowledge base first and lists its sources', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  const calls = stubFetch({
    knowledge: () => okJson({
      answer: 'GenesisBlockDB is a graph database. [1]',
      citations: [{ title: 'GenesisBlockDB', url: 'https://github.com/Freshair129/GenesisBlock' }],
      confidence: 'grounded_summary',
    }),
  });
  const { response, data } = await postChat({ message: 'What is GenesisBlockDB?', visitor: { language: 'en' } }, 'chat-kb');
  assert.equal(response.status, 200);
  assert.equal(data.source, 'knowledge');
  assert.ok(data.response.startsWith('GenesisBlockDB is a graph database. [1]'));
  assert.ok(data.response.includes('Sources:\n[1] GenesisBlockDB https://github.com/Freshair129/GenesisBlock'));
  assert.equal(calls.claude.length, 0);
  const { init, body } = calls.knowledge[0];
  assert.equal(new Headers(init.headers).get('x-portfolio-bridge-token'), bridgeToken);
  assert.deepEqual(body, { message: 'What is GenesisBlockDB?', lang: 'en' });
});

test('chat POST falls back to Claude when the knowledge base has no evidence', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  const calls = stubFetch({
    knowledge: () => okJson({ answer: 'no verified evidence', citations: [], confidence: 'none' }),
    claude: () => okJson(claudeMessage('fallback answer')),
  });
  const { data } = await postChat({ message: 'Hi' }, 'chat-kb-none');
  assert.deepEqual(data, { response: 'fallback answer', source: 'claude' });
  assert.equal(calls.knowledge[0].body.lang, 'th');
});

test('chat POST falls back to Claude when the knowledge base returns only raw excerpts', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  stubFetch({
    knowledge: () => okJson({
      answer: 'Summary temporarily unavailable. [1] excerpt',
      citations: [{ title: 'GenesisBlockDB' }],
      confidence: 'source_excerpt',
      status: 'summary_unavailable',
    }),
    claude: () => okJson(claudeMessage('fallback answer')),
  });
  assert.equal((await postChat({ message: 'Hi' }, 'chat-kb-excerpt')).data.source, 'claude');
});

test('chat POST falls back to Claude when the knowledge base is unreachable', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  stubFetch({
    knowledge: () => { throw new Error('connect ECONNREFUSED'); },
    claude: () => okJson(claudeMessage('fallback answer')),
  });
  assert.equal((await postChat({ message: 'Hi' }, 'chat-kb-down')).data.source, 'claude');
});

test('chat POST returns 502 when only the knowledge base is set and it has no answer', async () => {
  process.env.KNOWLEDGE_API_ORIGIN = kbOrigin;
  process.env.PORTFOLIO_BRIDGE_TOKEN = bridgeToken;
  stubFetch({ knowledge: () => okJson({ error: 'KNOWLEDGE_ORIGIN_NOT_CONFIGURED' }, 503) });
  assert.equal((await postChat({ message: 'Hi' }, 'chat-kb-only')).response.status, 502);
});

test('chat POST returns a SAFETY reason when Claude refuses', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  stubFetch({ claude: () => okJson(claudeMessage(null, { stop_reason: 'refusal' })) });
  const { response, data } = await postChat({ message: 'Hi' }, 'chat-refusal');
  assert.equal(response.status, 200);
  assert.deepEqual(data, { response: null, reason: 'SAFETY' });
});

test('chat POST returns 502 for a Claude error without leaking the key', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  stubFetch({ claude: () => okJson({ type: 'error', error: { type: 'invalid_request_error', message: 'bad' } }, 400) });
  assert.equal((await postChat({ message: 'Hi' }, 'chat-claude-400')).response.status, 502);
});

test('chat POST limits the 21st valid message and includes Retry-After', async () => {
  process.env.ANTHROPIC_API_KEY = testApiKey;
  stubFetch({ claude: () => okJson(claudeMessage('Hello')) });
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
