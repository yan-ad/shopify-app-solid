import assert from 'node:assert/strict';
import {renderToString} from '@solidjs/web';
import {AppProvider} from '@yan-ad/solid-shopify/solid';
import {boundary, redirect, shopifyApp} from '@yan-ad/solid-shopify/server';
import '@yan-ad/solid-shopify/adapters/bun';
import {testConfig} from '@yan-ad/solid-shopify/test-helpers';
import {ApiVersion} from '@yan-ad/solid-shopify/server';
const config = testConfig({apiVersion: ApiVersion.January26});
assert.equal(shopifyApp(config).sessionStorage, config.sessionStorage);
assert.notEqual(testConfig().sessionStorage, testConfig().sessionStorage);
assert.equal(typeof shopifyApp, 'function');
assert.equal(redirect('/auth').headers.get('location'), '/auth');
const response = new Response('auth', {status: 401});
assert.equal(boundary.error(response), response);
const html = renderToString(() => AppProvider({apiKey: 'smoke', navigate() {}, children: 'Solid 2'}));
assert.match(html, /app-bridge\.js/);
assert.match(html, /Solid 2/);
console.log('✓ Published entrypoints and compiled Solid 2 SSR smoke test passed');
// Test built guards in fresh processes without requiring a Node executable.
for (const entry of ['@yan-ad/solid-shopify/server', '@yan-ad/solid-shopify/adapters/bun', '@yan-ad/solid-shopify/test-helpers']) {
  const result = Bun.spawnSync([process.execPath, '-e', `
    Object.defineProperty(process.versions, 'bun', {value: undefined});
    try {
      await import(${JSON.stringify(entry)});
      process.exit(1);
    } catch (error) {
      if (!error.message.includes('requires Bun >=1.4.5')) throw error;
    }
  `]);
  assert.equal(result.exitCode, 0, new TextDecoder().decode(result.stderr));
}
console.log('✓ Built server entrypoints enforce the Bun-only runtime');
