import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [svelte()],
	resolve: { conditions: ['browser'] },
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'jsdom',
		// Without an explicit include, coverage reports only files a test imported,
		// overstating it: an untested component would not appear at all.
		coverage: { include: ['src/lib/**/*.{ts,svelte}'] }
	}
});
