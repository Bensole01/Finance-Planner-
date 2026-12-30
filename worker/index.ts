interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface WorkerEnvironment {
  OPENROUTER_API_KEY?: string;
  ASSETS: { fetch(request: Request): Promise<Response> };
}

interface OpenRouterPayload {
  choices?: { message?: { content?: unknown } }[];
  error?: { message?: string };
}

const requestWindows = new Map<string, { startedAt: number; count: number }>();

const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) return null;
  const messages: ChatMessage[] = [];
  for (const item of value) {
    if (!isRecord(item) || (item.role !== 'user' && item.role !== 'assistant') ||
      typeof item.content !== 'string' || item.content.length > 4000) return null;
    messages.push({ role: item.role, content: item.content });
  }
  return messages;
}

export async function handleChatRequest(request: Request, env: WorkerEnvironment): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Cross-origin chat requests are not allowed.' }, 403);
  if (request.method !== 'POST') return json({ error: 'Use POST to send a chat message.' }, 405);
  const now = Date.now();
  const client = request.headers.get('CF-Connecting-IP') ?? origin ?? 'unknown';
  const window = requestWindows.get(client);
  if (window && now - window.startedAt < 60_000 && window.count >= 20) {
    return json({ error: 'Chat request limit reached. Please wait a minute and try again.' }, 429);
  }
  requestWindows.set(client, window && now - window.startedAt < 60_000
    ? { ...window, count: window.count + 1 }
    : { startedAt: now, count: 1 });
  if (requestWindows.size > 10_000) {
    for (const [key, value] of requestWindows) if (now - value.startedAt >= 60_000) requestWindows.delete(key);
    if (requestWindows.size > 10_000) {
      const oldestClient = requestWindows.keys().next().value;
      if (oldestClient) requestWindows.delete(oldestClient);
    }
  }
  if (!env.OPENROUTER_API_KEY) return json({ error: 'Cloud chat is not configured. The offline assistant remains available.' }, 503);

  const bodyText = await request.text();
  if (bodyText.length > 64_000) return json({ error: 'Chat request is too large.' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return json({ error: 'Chat request must be valid JSON.' }, 400);
  }
  if (!isRecord(body)) return json({ error: 'Chat request is invalid.' }, 400);
  const messages = parseMessages(body.messages);
  const plannerContext = typeof body.plannerContext === 'string' && body.plannerContext.length <= 12_000 ? body.plannerContext : null;
  const model = typeof body.model === 'string' && /^[\w./:-]{1,128}$/.test(body.model) ? body.model : null;
  if (!messages || plannerContext === null || !model) return json({ error: 'Chat messages or planner context are invalid.' }, 400);

  const routedMessages = [
    {
      role: 'system',
      content: 'You are a helpful assistant for a local-first personal finance planner in Nigeria. Use only the provided chat and planner snapshot. Never invent missing facts, calculate or alter financial records, or activate a plan. You may explain recorded data and draft suggestions for the user to review. Never request credentials, account numbers, or personal identifiers.'
    },
    { role: 'system', content: plannerContext },
    ...messages
  ];
  const models = [...new Set([model, 'openrouter/free'])];
  for (const selectedModel of models) {
    let response: Response;
    try {
      response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, messages: routedMessages })
      });
    } catch {
      return json({ error: 'The OpenRouter service could not be reached.' }, 502);
    }
    let payload: OpenRouterPayload = {};
    try {
      payload = await response.json() as OpenRouterPayload;
    } catch {
      if (response.ok) return json({ error: 'OpenRouter returned an unreadable response.' }, 502);
    }
    if (response.ok) {
      const content = payload.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.trim()) return json({ reply: content.trim() });
      return json({ error: 'OpenRouter returned an empty reply.' }, 502);
    }
    if (response.status === 402 || response.status === 429) {
      return json({ error: payload.error?.message?.slice(0, 300) || 'OpenRouter request limit or billing block.' }, response.status);
    }
    if (response.status !== 400 && response.status !== 404 && response.status !== 422) {
      return json({ error: 'OpenRouter could not complete the chat request.' }, 502);
    }
  }
  return json({ error: 'No compatible OpenRouter chat model was available.' }, 502);
}

export default {
  async fetch(request: Request, env: WorkerEnvironment): Promise<Response> {
    if (new URL(request.url).pathname === '/api/chat') return handleChatRequest(request, env);
    return env.ASSETS.fetch(request);
  }
};
