import { expect, test } from '@playwright/test';

test('registered input keeps its native event and Svelte binding', async ({ page }) => {
	await page.goto('/?bridge');
	await page.getByText('Agent fill').click();
	await expect(page.locator('#change')).toHaveText('Atlas,agent:Atlas');
	const input = page.getByRole('textbox', { name: 'Project' });
	await input.fill('Human');
	await input.blur();
	await expect(page.locator('#change')).toHaveText('Human,untagged:Human');
});

test('sensitive values and confirmation controls stay outside the bridge', async ({ page }) => {
	await page.goto('/?bridge');
	async function snapshot() {
		await page.getByText('Read registry').evaluate((node: HTMLElement) => node.click());
		return JSON.parse(await page.locator('#snapshot').innerText()) as {label:string}[];
	}
	expect((await snapshot()).map(row => row.label)).toEqual(['Project', 'Submit project']);
	await page.getByText('Agent press').click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	expect((await snapshot()).map(row => row.label)).toEqual(['Project', 'Submit project']);
	await dialog.getByText('Cancel').click();
	await expect(page.locator('#submitted')).toHaveText('0');
	await expect(page.locator('#result')).toContainText('User declined');
	await page.getByText('Agent press').click();
	await dialog.getByText('Allow', {exact:true}).click();
	await expect(page.locator('#submitted')).toHaveText('1');
	await page.getByText('Change field type').click();
	expect(JSON.stringify(await snapshot())).not.toContain('secret-fixture');
	await page.getByText('Change field type').click();
	expect(JSON.stringify(await snapshot())).not.toContain('secret-fixture');
});

test('an approval cannot activate a target removed while the dialog was open', async ({ page }) => {
	await page.goto('/?bridge');
	await page.getByText('Agent press').click();
	await page.getByText('Unmount target').evaluate((node: HTMLElement) => node.click());
	await page.getByRole('dialog').getByText('Allow', {exact:true}).click();
	await expect(page.locator('#submitted')).toHaveText('0');
	await expect(page.locator('#result')).toContainText('Control unavailable');
});
