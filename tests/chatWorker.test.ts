import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleChatRequest } from '../worker/index';

const request = (body: unknown, origin = 'https://planner.example') => new Request('https://planner.example/api/chat', {
  method: 'POST',
  headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.50' },
  body: JSON.stringify(body)
});

describe('Cloudflare chat endpoint', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the provider key server-side and returns only the assistant reply', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: 'A private synthetic response.' } }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const response = await handleChatRequest(request({
      model: 'openrouter/free',
      messages: [{ role: 'user', content: 'How is my plan?' }],
      plannerContext: 'Only synthetic planner totals.'
    }), { OPENROUTER_API_KEY: 'test-secret', ASSETS: { fetch: vi.fn() } });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: 'A private synthetic response.' });
    expect(fetch.mock.calls[0]?.[1]?.headers).toMatchObject({ Authorization: 'Bearer test-secret' });
  });

  it('refuses cross-origin calls without contacting OpenRouter', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const response = await handleChatRequest(request({}, 'https://attacker.example'), {
      OPENROUTER_API_KEY: 'test-secret', ASSETS: { fetch: vi.fn() }
    });

    expect(response.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('uses an explicit offline-ready error when no Cloudflare secret is bound', async () => {
    const response = await handleChatRequest(request({
      model: 'openrouter/free', messages: [{ role: 'user', content: 'Help me plan.' }], plannerContext: ''
    }), { ASSETS: { fetch: vi.fn() } });

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining('offline assistant') });
  });
});
