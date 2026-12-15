import { expect, test, type Locator } from '@playwright/test';

async function contrast(target: Locator) {
	return target.evaluate((node) => {
		// Let the browser convert computed colors (including color-mix) to sRGB.
		const ctx = document.createElement('canvas').getContext('2d')!;
		function luminance(color: string) {
			ctx.fillStyle = color;
			ctx.fillRect(0, 0, 1, 1);
			const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (channel) => {
				const v = channel / 255;
				return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		}
		const style = getComputedStyle(node);
		const bg = luminance(style.backgroundColor);
		const fg = luminance(style.color);
		return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
	});
}

for (const theme of ['light', 'dark', 'system-dark'] as const) {
	test(`buttons, badges and menu items have at least 4.5:1 text contrast in ${theme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark', reducedMotion: 'reduce' });
		await page.goto('/?contrast');
		if (theme !== 'system-dark') await page.evaluate(mode => document.documentElement.dataset.theme = mode, theme);
		for (const name of ['Save', 'Ask', 'Delete', 'Remove']) {
			const button = page.getByRole('button', { name });
			expect.soft(await contrast(button), name).toBeGreaterThanOrEqual(4.5);
			await button.hover();
			expect.soft(await contrast(button), `${name} on hover`).toBeGreaterThanOrEqual(4.5);
		}
		for (const label of ['Error', 'Active']) {
			expect.soft(await contrast(page.getByText(label, { exact: true })), label).toBeGreaterThanOrEqual(4.5);
		}
		const discard = page.getByRole('menuitem', { name: 'Discard' });
		await discard.hover();
		expect.soft(await contrast(discard), 'Discard on hover').toBeGreaterThanOrEqual(4.5);
	});
}
