import {defineConfig} from 'vitest/config';
export default defineConfig({test: {environment: 'node', include: ['packages/*/src/server/**/*.test.ts']}});
