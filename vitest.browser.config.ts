import {defineConfig} from 'vitest/config';
import solid from '@solidjs/vite-plugin';
export default defineConfig({plugins: [solid()], test: {server: {deps: {inline: ['@solidjs/router']}}, environment: 'happy-dom', environmentOptions: {happyDOM: {settings: {disableJavaScriptFileLoading: true, disableJavaScriptEvaluation: true, handleDisabledFileLoadingAsSuccess: true}}}, include: ['src/solid/__tests__/components.test.tsx']}});
