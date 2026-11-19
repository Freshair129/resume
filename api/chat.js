// Vercel Function: proxies chatbot requests to Gemini so the API key stays on the server.
// Web-standard handler signature (Request -> Response). The same module is served
// locally by the Vite dev middleware in vite.config.js.
import { resumeContext, systemPrompt } from '../src/chatbot/chatbotContext.js';
import { getSupabaseAdmin } from './_lib/supabase.js';
import { isUuid, upsertVisitor } from './_lib/visitorData.js';
import { clientKey, createRateLimiter } from './_lib/rateLimit.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_TURNS = 20;
const MAX_HISTORY_CHARS = 12000;
const chatLimiter = createRateLimiter({ limit: 20, windowMs: 10 * 60 * 1000 });

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export function GET() {
  return json({ ok: true, model: MODEL, configured: Boolean(process.env.GEMINI_API_KEY) });
}

async function logChatExchange(body, userMessage, assistantMessage) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const visitor = body?.visitor && typeof body.visitor === 'object' ? body.visitor : {};
  const conversationId = body?.conversationId;
  if (!isUuid(visitor.id) || !isUuid(conversationId)) return;

  await upsertVisitor(supabase, visitor);

  const { error: conversationError } = await supabase.from('conversations').upsert({
    id: conversationId,
    visitor_id: visitor.id,
    backend: 'gemini',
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

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: 'Chat is not configured on the server.' }, 503);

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
    return new Response(JSON.stringify({ error: 'Too many messages. Please try again later.' }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Retry-After': String(rateLimit.retryAfterSeconds),
      },
    });
  }

  const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY_TURNS) : [];
  const contents = [];
  for (const turn of history) {
    if (!turn || typeof turn.content !== 'string' || !turn.content.trim()) continue;
    contents.push({
      role: turn.role === 'user' ? 'user' : 'model',
      parts: [{ text: turn.content.slice(0, MAX_MESSAGE_CHARS) }],
    });
  }
  let historyChars = contents.reduce((total, turn) => total + turn.parts[0].text.length, 0);
  while (contents.length && historyChars > MAX_HISTORY_CHARS) {
    historyChars -= contents.shift().parts[0].text.length;
  }
  // Gemini requires the first turn to come from the user.
  while (contents.length && contents[0].role !== 'user') contents.shift();
  contents.push({ role: 'user', parts: [{ text: message }] });

  let upstream;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: `${systemPrompt}\n\nContext:\n${JSON.stringify(resumeContext)}` }],
          },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
        }),
        signal: AbortSignal.timeout(20000),
      },
    );

  } catch (error) {
    if (error?.name === 'TimeoutError') {
      return json({ error: 'The assistant timed out. Please try again.' }, 504);
    }
    return json({ error: 'The assistant is unavailable right now.' }, 502);
  }

  if (!upstream.ok) {
    console.error('Gemini upstream error', upstream.status);
    return json({ error: 'The assistant is unavailable right now.' }, 502);
  }

  let data;
  let candidate;
  let text;
  try {
    data = await upstream.json();
    candidate = data.candidates?.[0];
    text = candidate?.content?.parts?.map((p) => p.text).filter(Boolean).join('');
  } catch {
    return json({ error: 'The assistant is unavailable right now.' }, 502);
  }
  if (text) {
    if (body?.dnt !== true && request.headers.get('dnt') !== '1') {
      try {
        await logChatExchange(body, message, text);
      } catch (error) {
        console.error('Chat logging failed:', {
          code: error?.code || 'unknown',
          message: error?.message || 'Unknown Supabase error',
        });
      }
    }
    return json({ response: text });
  }

  const reason = candidate?.finishReason || data.promptFeedback?.blockReason || 'EMPTY';
  return json({ response: null, reason });
}
