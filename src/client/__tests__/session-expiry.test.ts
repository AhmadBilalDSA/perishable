import { describe, it, expect, vi, afterEach } from 'vitest';
import { PerishableClient } from '../../../dist/client/perishable-client';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('PerishableClient session expiry', () => {
  it('honours the expiresAt returned by POST /session', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    let sessionRequests = 0;
    const fetchStub = vi.fn(async (input: any) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/session')) {
        sessionRequests++;
        return new Response(JSON.stringify({
          token: `token-${sessionRequests}`,
          sessionId: `session-${sessionRequests}`,
          expiresAt: Date.now() + 60_000,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      throw new Error(`unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchStub);

    const client = new PerishableClient({
      proxyUrl: 'http://localhost:3000',
      abusePreventionOptions: { requireUserInteraction: false },
      sessionOptions: { expiryBuffer: 10_000 },
    });

    expect(await client.createSession()).toBe('token-1');
    vi.advanceTimersByTime(45_000);
    expect(await client.createSession()).toBe('token-1');
    expect(sessionRequests).toBe(1);

    vi.advanceTimersByTime(6_000);
    expect(await client.createSession()).toBe('token-2');
    expect(sessionRequests).toBe(2);
  });
});
