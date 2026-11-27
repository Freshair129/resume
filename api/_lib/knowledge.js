// Client for the Portfolio Knowledge API (feat/portfolio-intelligence), reached through
// its public bridge. The bridge forwards POST /api/chat {message, lang} only, and only
// with the shared bridge token. Retrieval runs on GenesisBlockDB and the grounded
// summary on the owner's local Ollama, so this module never sees a model key.

export const BRIDGE_HEADER = 'x-portfolio-bridge-token';
const TIMEOUT_MS = 12000;

export function knowledgeConfig(env = process.env) {
  const origin = env.KNOWLEDGE_API_ORIGIN;
  const token = env.PORTFOLIO_BRIDGE_TOKEN;
  if (!origin || !token || token.length < 32) return null;
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.username || url.password) return null;
    return { origin: url, token };
  } catch {
    return null;
  }
}

// Returns {text, citations} for a grounded answer, or null when the knowledge base is
// unreachable, errors, or has no verified evidence; the caller then falls back.
export async function askKnowledge(config, message, lang) {
  const target = new URL('/api/chat', config.origin);
  let upstream;
  try {
    upstream = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', [BRIDGE_HEADER]: config.token },
      body: JSON.stringify({ message, lang }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return null;
  }
  if (!upstream.ok) return null;

  let data;
  try {
    data = await upstream.json();
  } catch {
    return null;
  }
  const answer = typeof data?.answer === 'string' ? data.answer.trim() : '';
  const citations = Array.isArray(data?.citations) ? data.citations : [];
  // Only a finished, grounded summary is shown. When the local summarizer is slow the API
  // returns raw source excerpts ("source_excerpt"); the caller falls back to Claude instead.
  if (!answer || data.confidence !== 'grounded_summary' || !citations.length) return null;

  const sources = citations
    .filter((c) => c && typeof c.title === 'string')
    .map((c, i) => `[${i + 1}] ${c.title}${typeof c.url === 'string' && /^https:\/\//.test(c.url) ? ` ${c.url}` : ''}`);
  const heading = lang === 'en' ? 'Sources' : 'แหล่งอ้างอิง';
  return {
    text: sources.length ? `${answer}\n\n${heading}:\n${sources.join('\n')}` : answer,
    citations: citations.length,
  };
}
