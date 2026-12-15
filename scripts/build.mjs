import {build} from 'vite';
import solid from '@solidjs/vite-plugin';
import {rm} from 'node:fs/promises';
const root = '.';
await rm(`${root}/dist`, {recursive: true, force: true});
// Keep peers and Shopify clients external; never bundle a second reactive runtime.
const external = id => !id.startsWith('.') && !id.startsWith('/') && !id.startsWith('\0');
const entries = {'test-helpers/index': `${root}/src/server/test-helpers/index.ts`, index: `${root}/src/server/index.ts`, 'adapters/bun/index': `${root}/src/server/adapters/bun/index.ts`};
await build({configFile: false, build: {outDir: `${root}/dist/server`, emptyOutDir: false,
  lib: {entry: entries, formats: ['es'], fileName: (_, name) => `${name}.js`},
  rolldownOptions: {external}}});
for (const ssr of [false, true]) {
  await build({configFile: false, plugins: [solid({ssr})], build: {
    ssr, outDir: `${root}/dist/solid`, emptyOutDir: false,
    lib: {entry: `${root}/src/solid/index.ts`, formats: ['es'], fileName: () => ssr ? 'server.js' : 'browser.js'},
    rolldownOptions: {external, output: {entryFileNames: ssr ? 'server.js' : 'browser.js'}}
  }});
}
