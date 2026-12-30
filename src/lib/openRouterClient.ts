import { piiScrubber } from './piiScrubber';

export interface OpenRouterChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface OpenRouterChatResponse {
  reply?: unknown;
  error?: { message?: string };
}

export async function requestOpenRouterChat(
  messages: OpenRouterChatMessage[],
  plannerContext: string,
  override?: string
): Promise<string> {
  const routedMessages = messages.slice(-12).map(message => ({
    role: message.role,
    content: piiScrubber(message.content)
  }));
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({
      model: override ?? 'openrouter/free',
      messages: routedMessages,
      plannerContext: piiScrubber(plannerContext)
    })
  });
  let payload: OpenRouterChatResponse;
  try {
    payload = await response.json() as OpenRouterChatResponse;
  } catch {
    throw new Error('Cloud chat is unavailable from this deployment. The offline assistant is ready.');
  }
  if (!response.ok) throw new Error(payload.error?.message ?? 'Cloud chat could not complete the request.');
  if (typeof payload.reply === 'string' && payload.reply.trim()) return payload.reply.trim();
  throw new Error('Cloud chat returned an empty reply.');
}
