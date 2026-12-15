import {describe, expect, it} from 'vitest';
import {assertBunRuntime} from './runtime';

describe('Bun-only server runtime', () => {
  it('rejects Node and missing runtimes', () => {
    expect(() => assertBunRuntime(undefined)).toThrow('requires Bun');
    expect(() => assertBunRuntime({versions: {}})).toThrow('not node');
  });
  it('rejects older Bun versions', () => {
    for (const bun of ['0.9.0', '1.3.9', '1.4.4', 'invalid']) {
      expect(() => assertBunRuntime({versions: {bun}})).toThrow('Upgrade');
    }
  });
  it('accepts the supported minimum and newer Bun versions', () => {
    for (const bun of ['1.4.5', '1.4.6', '1.5.0', '2.0.0']) {
      expect(() => assertBunRuntime({versions: {bun}})).not.toThrow();
    }
  });

});
