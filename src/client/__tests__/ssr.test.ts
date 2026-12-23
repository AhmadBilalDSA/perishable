import { describe, it, expect } from 'vitest';
import { PerishableClient } from '../../../dist/client/perishable-client';

describe('PerishableClient in Node', () => {
  it('constructs without a document global', () => {
    expect(typeof document).toBe('undefined');
    expect(() => new PerishableClient({ proxyUrl: 'http://localhost:3000' })).not.toThrow();
  });
});
