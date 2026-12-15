import { expect, test } from '@playwright/test';

test('object selection keeps identity across toggles and ranges', async ({ page }) => {
	await page.goto('/?selection');
	const a = page.getByRole('button', { name: 'alice' });
	await a.click();
	await expect(a).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'bob' }).click({ modifiers: ['ControlOrMeta', 'Shift'] });
	await expect(page.locator('output')).toHaveText('2');
	await a.click({ modifiers: ['ControlOrMeta'] });
	await expect(a).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('output')).toHaveText('1');
});

test('numeric edits restore a parent reset and clamp the last valid input', async ({ page }) => {
	await page.goto('/?number');
	await page.getByText('Reset amount').click();
	const field = page.getByRole('spinbutton');
	await field.fill('8');
	await field.press('Escape');
	await expect(field).toHaveValue('12');
	await field.fill('42');
	await field.press('x');
	await field.blur();
	await expect(page.locator('output')).toHaveText('20,20');
});

test('Tab traverses the popover in both directions before leaving it', async ({ page }) => {
	await page.goto('/?popover');
	await page.getByText('Edit', {exact:true}).click();
	await page.keyboard.press('Tab');
	await expect(page.getByLabel('Second')).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(page.getByLabel('First')).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(page.getByText('Before')).toBeFocused();
	await page.getByText('Edit', {exact:true}).click();
	await page.keyboard.press('Tab');
	await page.keyboard.press('Tab');
	await expect(page.getByText('After')).toBeFocused();
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the last overlay owns pointer hits, focus, and focus restoration', async ({ page }) => {
	await page.goto('/?layers');
	await page.getByText('Start modal').click();
	await page.getByText('Show drawer').click();
	const drawer = page.getByRole('dialog', { name: 'Drawer' });
	await drawer.getByRole('button', { name: 'Close' }).click();
	await expect(page.getByText('Show drawer')).toBeFocused();
	await page.keyboard.press('Escape');
	await page.getByText('Start drawer').click();
	await page.getByText('Show modal').click();
	const hide = page.getByText('Hide background drawer');
	await hide.click();
	await expect(hide).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(page.getByText('Start drawer')).toBeFocused();
});

test('slider preserves a fractional origin and reaches an off-grid endpoint', async ({ page }) => {
	await page.goto('/?slider');
	const offset = page.getByRole('slider', { name: 'Offset' });
	await offset.press('ArrowRight');
	await expect(offset).toHaveAttribute('aria-valuenow','1.25');
	const end = page.getByRole('slider', { name: 'Endpoint' });
	await end.press('End');
	await expect(end).toHaveAttribute('aria-valuenow', '10');
	await end.press('ArrowLeft');
	await expect(end).toHaveAttribute('aria-valuenow', '9');
});

test('resizing respects real grid gaps and remeasures expanded rows', async ({ page }) => {
	await page.goto('/?layout');
	await page.getByText('Expand first row').click();
	await expect(page.locator('output')).toHaveText('100');
	const handle = page.getByRole('separator');
	for (let i = 0; i < 30; i++) await handle.press('ArrowLeft');
	await expect.poll(() => page.locator('.o-split-main').evaluate(el => el.getBoundingClientRect().width)).toBe(120);
});

test('named form controls submit their values and omit disabled controls', async ({ page }) => {
	await page.goto('/?forms');
	await page.getByRole('radio', { name: 'Blue' }).check();
	await expect(page.locator('output')).toHaveText('number 2');
	const entries = () => page.evaluate(() => Array.from(new FormData(document.forms[0]).entries()));
	expect(await entries()).toEqual([['color', '2']]);
	await page.getByRole('button', { name: 'Toggle date' }).click();
	expect(await entries()).toEqual([['color', '2'], ['day', '2026-03-14']]);
});

test('field labels activate toggles and convey changing hints and errors', async ({ page }) => {
	await page.goto('/?forms');
	const checkbox = page.getByRole('checkbox', { name: 'Accept terms' });
	await expect(checkbox).toHaveAccessibleDescription('Required');
	await expect(checkbox).toHaveAttribute('aria-invalid', 'true');
	await page.getByText('Accept terms', { exact: true }).click();
	await expect(checkbox).toBeChecked();
	await expect(checkbox).toHaveAccessibleDescription('Thank you');
	await expect(checkbox).not.toHaveAttribute('aria-invalid', 'true');
	const toggle = page.getByRole('switch', { name: 'Send reminders' });
	await page.getByText('Send reminders', { exact: true }).click();
	await expect(toggle).toBeChecked();
	await expect(toggle).toHaveAccessibleDescription('Weekly');
});

test('Tab and Escape belong to the palette opened from a modal', async ({ page }) => {
	await page.goto('/?layers');
	const start = page.getByRole('button', { name: 'Start modal' });
	await start.click();
	const trigger = page.getByRole('button', { name: 'Find command' });
	await trigger.click();
	const search = page.getByRole('combobox', { name: 'Command palette' });
	await expect(search).toBeFocused();
	await search.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
	await expect(search).toBeFocused();
	for (const key of ['Tab', 'Shift+Tab']) {
		await page.keyboard.press(key);
		await expect(search).toBeFocused();
	}
	await page.keyboard.press('Escape');
	await expect(search).toHaveCount(0);
	await expect(trigger).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(start).toBeFocused();
});

test('only primary clicks run palette commands', async ({ page }) => {
	await page.goto('/?layers');
	await page.getByRole('button', { name: 'Start modal' }).click();
	await page.getByRole('button', { name: 'Find command' }).click();
	const command = page.getByRole('option', { name: 'Help' });
	for (const button of ['right', 'middle'] as const) {
		await command.click({ button });
		await expect(page.locator('output')).toHaveText('0');
		await expect(page.getByRole('combobox')).toBeFocused();
	}
	await command.click();
	await expect(page.locator('output')).toHaveText('1');
});

test('only primary clicks select combobox options', async ({ page }) => {
	await page.goto('/?combobox');
	const input = page.getByRole('combobox');
	await input.click();
	const city = page.getByRole('option', { name: 'Tokyo' });
	for (const button of ['right', 'middle'] as const) {
		await city.click({ button });
		await expect(page.locator('output')).toHaveText('Unselected');
		await expect(input).toBeFocused();
	}
	await city.click();
	await expect(page.locator('output')).toHaveText('Tokyo');
});

test('Enter confirms IME text before it selects a combobox option', async ({ page }) => {
	await page.goto('/?combobox');
	const input = page.getByRole('combobox', { name: 'City' });
	await input.fill('Ky');
	const defaultAllowed = await input.evaluate(el => el.dispatchEvent(new KeyboardEvent('keydown', {
		key: 'Enter', isComposing: true, bubbles: true, cancelable: true
	})));
	expect(defaultAllowed).toBe(true);
	await expect(input).toHaveAttribute('aria-expanded', 'true');
	await expect(page.locator('output')).toHaveText('Unselected');
	await input.press('Enter');
	await expect(page.locator('output')).toHaveText('Kyoto');
});
