import { defineConfig } from '@playwright/test';
const port = Number(process.env.OSAGAI_TEST_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
	testMatch: '*.spec.ts',
	use: { baseURL, channel: process.env.OSAGAI_BROWSER_CHANNEL },
	webServer: { command: `vite preview --host 127.0.0.1 --port ${port} --strictPort`, url: baseURL }
});
