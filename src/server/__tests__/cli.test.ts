import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

describe('perishable-proxy CLI', () => {
  it('reports the package.json version', () => {
    const root = process.cwd();
    const version = (
      JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { version: string }
    ).version;
    const output = execFileSync(
      process.execPath,
      [path.join(root, 'dist', 'server', 'cli.js'), '--version'],
      { encoding: 'utf8' }
    ).trim();
    expect(output).toBe(version);
  });
});
