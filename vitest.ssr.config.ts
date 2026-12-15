import {defineConfig} from 'vitest/config';
import solid from '@solidjs/vite-plugin';
export default defineConfig({plugins: [solid({ssr: true})], test: {server: {deps: {inline: ['@solidjs/router']}}, environment: 'node', include: ['src/solid/__tests__/ssr.test.tsx']}});
