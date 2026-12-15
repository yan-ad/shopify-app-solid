import {defineConfig} from 'vitest/config';
import solid from '@solidjs/vite-plugin';
export default defineConfig({plugins: [solid()], test: {server: {deps: {inline: ['@solidjs/router']}}, environment: 'jsdom', include: ['packages/*/src/solid/__tests__/components.test.tsx']}});
