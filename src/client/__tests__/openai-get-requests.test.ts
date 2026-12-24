import { describe, it, expect, vi } from 'vitest';
import { PerishableOpenAI } from '../../../dist/client/perishable-openai';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function sessionResponse(): Response {
  return jsonResponse({ token: 'token', sessionId: 'session', expiresAt: Date.now() + 30 * 60 * 1000 });
}

describe('PerishableOpenAI GET requests', () => {
  it('sends listModels and getModel as GET without a body', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchStub = vi.fn(async (input: any, init: RequestInit = {}) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      if (url.endsWith('/session')) return sessionResponse();
      return jsonResponse({ data: [] });
    });
    vi.stubGlobal('fetch', fetchStub);

    try {
      const client = new PerishableOpenAI({
        proxyUrl: 'http://localhost:3000',
        abusePreventionOptions: { requireUserInteraction: false },
      });

      await client.listModels();
      await client.getModel('gpt-4o-mini');

      const modelCalls = calls.filter((call) => call.url.includes('/openai/models'));
      expect(modelCalls.map((call) => call.init.method)).toEqual(['GET', 'GET']);
      for (const call of modelCalls) {
        expect(call.init.body).toBeUndefined();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not retry a TypeError raised before the request is sent', async () => {
    let modelAttempts = 0;
    const fetchStub = vi.fn(async (input: any) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/session')) return sessionResponse();
      modelAttempts++;
      throw new TypeError('Request with GET/HEAD method cannot have body.');
    });
    vi.stubGlobal('fetch', fetchStub);

    try {
      const client = new PerishableOpenAI({
        proxyUrl: 'http://localhost:3000',
        abusePreventionOptions: { requireUserInteraction: false },
      });

      await expect(client.listModels()).rejects.toThrow('cannot have body');
      expect(modelAttempts).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
