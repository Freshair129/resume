// Vercel Function for the site chatbot. Web-standard handler signature (Request -> Response);
// the same module is served locally by the Vite dev middleware in vite.config.js.
//
// Answer order:
//   1. Portfolio Knowledge API (GenesisBlockDB retrieval + local Ollama summary) through its
//      bridge, when KNOWLEDGE_API_ORIGIN and PORTFOLIO_BRIDGE_TOKEN are set and it has evidence.
//   2. Claude with the static resume context, when ANTHROPIC_API_KEY is set.
// Every key stays on the server.
import Anthropic from '@anthropic-ai/sdk';
import { resumeContext, systemPrompt } from '../src/chatbot/chatbotContext.js';
import { getSupabaseAdmin } from './_lib/supabase.js';
import { isUuid, upsertVisitor } from './_lib/visitorData.js';
import { clientKey, createRateLimiter } from './_lib/rateLimit.js';
import { askKnowledge, knowledgeConfig } from './_lib/knowledge.js';

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
const CLAUDE_TIMEOUT_MS = 20000;
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_TURNS = 20;
const MAX_HISTORY_CHARS = 12000;
const chatLimiter = createRateLimiter({ limit: 20, windowMs: 10 * 60 * 1000 });
const SYSTEM_TEXT = `${systemPrompt}\n\nContext:\n${JSON.stringify(resumeContext)}`;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

export function GET() {
  const knowledge = Boolean(knowledgeConfig());
  const claude = Boolean(process.env.ANTHROPIC_API_KEY);
  return json({ ok: true, configured: knowledge || claude, knowledge, claude, model: MODEL });
}

async function logChatExchange(body, backend, userMessage, assistantMessage) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const visitor = body?.visitor && typeof body.visitor === 'object' ? body.visitor : {};
  const conversationId = body?.conversationId;
  if (!isUuid(visitor.id) || !isUuid(conversationId)) return;

  await upsertVisitor(supabase, visitor);

  const { error: conversationError } = await supabase.from('conversations').upsert({
    id: conversationId,
    visitor_id: visitor.id,
    backend,
  }, { onConflict: 'id', ignoreDuplicates: true });
  if (conversationError) throw conversationError;

  const { error: messagesError } = await supabase.from('messages').insert([
    { conversation_id: conversationId, role: 'user', content: userMessage },
    { conversation_id: conversationId, role: 'assistant', content: assistantMessage },
  ]);
  if (messagesError) throw messagesError;

  const { error: countError } = await supabase.rpc('increment_conversation_message_count', {
    p_conversation_id: conversationId,
    p_message_delta: 2,
  });
  if (countError) throw countError;
}

// Builds Claude messages from the client history: oldest turns dropped past the caps,
// and the list starts with a user turn.
export function buildMessages(rawHistory, message) {
  const history = Array.isArray(rawHistory) ? rawHistory.slice(-MAX_HISTORY_TURNS) : [];
  const messages = [];
  for (const turn of history) {
    if (!turn || typeof turn.content !== 'string' || !turn.content.trim()) continue;
    messages.push({ role: turn.role === 'user' ? 'user' : 'assistant', content: turn.content.slice(0, MAX_MESSAGE_CHARS) });
  }
  let historyChars = messages.reduce((total, turn) => total + turn.content.length, 0);
  while (messages.length && historyChars > MAX_HISTORY_CHARS) {
    historyChars -= messages.shift().content.length;
  }
  while (messages.length && messages[0].role !== 'user') messages.shift();
  messages.push({ role: 'user', content: message });
  return messages;
}

async function askClaude(apiKey, history, message) {
  const client = new Anthropic({
    apiKey,
    // Resolve fetch at call time so the platform (and tests) can supply it.
    fetch: (...args) => globalThis.fetch(...args),
    timeout: CLAUDE_TIMEOUT_MS,
    maxRetries: 1,
  });
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: [{ type: 'text', text: SYSTEM_TEXT, cache_control: { type: 'ephemeral' } }],
    messages: buildMessages(history, message),
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  });
  if (response.stop_reason === 'refusal') return { text: null, reason: 'SAFETY' };
  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
  return text ? { text } : { text: null, reason: response.stop_reason === 'max_tokens' ? 'MAX_TOKENS' : 'EMPTY' };
}

export async function POST(request) {
  const knowledge = knowledgeConfig();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!knowledge && !apiKey) return json({ error: 'Chat is not configured on the server.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message) return json({ error: 'message is required.' }, 400);
  if (message.length > MAX_MESSAGE_CHARS) return json({ error: 'message is too long.' }, 413);

  const rateLimit = chatLimiter.check(clientKey(request));
  if (rateLimit.limited) {
    return json({ error: 'Too many messages. Please try again later.' }, 429, {
      'Retry-After': String(rateLimit.retryAfterSeconds),
    });
  }

  const lang = body?.visitor?.language === 'en' ? 'en' : 'th';
  let backend = null;
  let text = null;
  let reason = 'EMPTY';

  if (knowledge) {
    const answer = await askKnowledge(knowledge, message, lang);
    if (answer) {
      backend = 'knowledge';
      text = answer.text;
    }
  }

  if (!text && apiKey) {
    try {
      const result = await askClaude(apiKey, body.history, message);
      backend = 'claude';
      text = result.text;
      if (!text) reason = result.reason;
    } catch (error) {
      if (error instanceof Anthropic.APIConnectionTimeoutError) {
        return json({ error: 'The assistant timed out. Please try again.' }, 504);
      }
      if (error instanceof Anthropic.APIError) {
        console.error('Claude upstream error', error.status ?? 'connection');
      } else {
        console.error('Claude request failed', error?.name || 'Error');
      }
      return json({ error: 'The assistant is unavailable right now.' }, 502);
    }
  }

  if (!text) {
    // Knowledge base only, and it had no evidence or was unreachable.
    if (!apiKey) return json({ error: 'The assistant is unavailable right now.' }, 502);
    return json({ response: null, reason });
  }

  if (body?.dnt !== true && request.headers.get('dnt') !== '1') {
    try {
      await logChatExchange(body, backend, message, text);
    } catch (error) {
      console.error('Chat logging failed:', {
        code: error?.code || 'unknown',
        message: error?.message || 'Unknown Supabase error',
      });
    }
  }
  return json({ response: text, source: backend });
}
