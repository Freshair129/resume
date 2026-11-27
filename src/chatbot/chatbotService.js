/**
 * Chatbot Service
 *
 * Sends requests to /api/chat — the Vercel Function that asks the Portfolio Knowledge API
 * first and falls back to Claude, keeping every key server-side (see api/chat.js).
 * VITE_CHAT_API_URL may override the endpoint.
 *
 * The browser never sees an API key.
 */
import { getConversationId, getSource, getVisitorId, isDoNotTrackEnabled } from '../lib/visitor';

const CHAT_API_URL = import.meta.env.VITE_CHAT_API_URL || '/api/chat';

const FALLBACK_BY_REASON = {
    RECITATION: 'ขออภัยครับ ข้อมูลนี้ติดข้อจำกัดด้านลิขสิทธิ์ โปรดถามคำถามอื่นแทนนะครับ',
    SAFETY: 'ขออภัยครับ ข้อความนี้ถูกกรองโดยระบบความปลอดภัย โปรดลองถามคำถามอื่นนะครับ',
};

export async function sendMessage(userMessage, conversationHistory = [], identity = {}) {
    return sendMessageServer(userMessage, conversationHistory, identity);
}

async function sendMessageServer(userMessage, conversationHistory, identity) {
    const history = conversationHistory
        .filter((msg) => msg?.role && msg?.content)
        .map((msg) => ({ role: msg.role === 'user' ? 'user' : 'model', content: msg.content }));

    const response = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message: userMessage,
            history,
            visitor: {
                id: getVisitorId(),
                name: identity?.name || null,
                company: identity?.company || null,
                source: getSource(),
                language: identity?.language === 'en' ? 'en' : 'th',
            },
            conversationId: getConversationId(),
            dnt: isDoNotTrackEnabled(),
        }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || `Chat API error: ${response.status}`);
    }

    if (data.response) return data.response;
    return FALLBACK_BY_REASON[data.reason] || 'ขออภัยครับ ตอบไม่ได้ในตอนนี้ ลองถามใหม่อีกครั้งนะครับ';
}
