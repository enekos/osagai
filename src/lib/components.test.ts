import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Button from './components/actions/Button.svelte';
import Checkbox from './components/forms/Checkbox.svelte';
import Choice from './components/forms/Choice.svelte';
import Input from './components/forms/Input.svelte';
import NumberInput from './components/forms/NumberInput.svelte';
import Kbd from './components/display/Kbd.svelte';
import Listbox from './components/forms/Listbox.svelte';
import Breadcrumbs from './components/navigation/Breadcrumbs.svelte';
import CodeView from './components/display/CodeView.svelte';
import Prose from './components/display/Prose.svelte';
import Combobox from './components/forms/Combobox.svelte';
import DatePicker from './components/forms/DatePicker.svelte';
import ContextMenu from './components/actions/ContextMenu.svelte';
import Menu from './components/actions/Menu.svelte';
import MenuItem from './components/actions/MenuItem.svelte';
import Select from './components/forms/Select.svelte';
import Tabs from './components/forms/Tabs.svelte';
import Overlays from './components/overlays/Overlays.svelte';
import Modal from './components/overlays/Modal.svelte';
import Drawer from './components/overlays/Drawer.svelte';
import Popover from './components/overlays/Popover.svelte';
import Collapsible from './components/layout/Collapsible.svelte';
import AccordionFixture from './accordion.test.svelte';
import SelectionBar from './components/actions/SelectionBar.svelte';
import QueryError from './components/feedback/QueryError.svelte';
import DescriptionList from './components/display/DescriptionList.svelte';
import TopProgress from './components/feedback/TopProgress.svelte';
import AvatarGroup from './components/display/AvatarGroup.svelte';
import CommandPalette from './components/overlays/CommandPalette.svelte';
import Segmented from './components/forms/Segmented.svelte';
import Slider from './components/forms/Slider.svelte';
import Rating from './components/forms/Rating.svelte';
import SplitView from './components/layout/SplitView.svelte';
import Progress from './components/display/Progress.svelte';
import Meter from './components/display/Meter.svelte';
import StackedBar from './components/display/StackedBar.svelte';
import { confirm, dialogs } from './state/dialog.svelte.js';
import { Selection } from './state/selection.svelte.js';
import { today } from './utils/dates.js';
import { toast } from './state/toast.svelte.js';
import { tooltips } from './state/tooltip.svelte.js';

Element.prototype.scrollIntoView = vi.fn();

let mounted: Record<string, unknown>[] = [];
function render(component: any, props: Record<string, unknown>) {
	const target = document.createElement('div');
	document.body.appendChild(target);
	const instance = mount(component, { target, props });
	mounted.push(instance);
	flushSync();
	return target;
}

afterEach(() => {
	for (const m of mounted) void unmount(m);
	mounted = [];
	document.body.innerHTML = '';
	toast.clear();
	tooltips.clear();
	while (dialogs.current) dialogs.dismiss();
});

describe('Button', () => {
	it('renders a link when given href and a typed button otherwise', () => {
		const a = render(Button, { href: '/x', icon: 'plus', label: 'Add' });
		expect(a.querySelector('a')?.getAttribute('href')).toBe('/x');
		expect(a.querySelector('a')?.getAttribute('aria-label')).toBe('Add');
		const b = render(Button, { icon: 'plus', label: 'Add' });
		expect(b.querySelector('button')?.getAttribute('type')).toBe('button');
	});

	it('disables itself and reports busy while loading', () => {
		const t = render(Button, { loading: true, label: 'Save', icon: 'check' });
		const btn = t.querySelector('button')!;
		expect(btn.disabled).toBe(true);
		expect(btn.getAttribute('aria-busy')).toBe('true');
	});
});

describe('Checkbox', () => {
	it('accepts an undefined checked value', () => {
		const t = render(Checkbox, { checked: undefined, label: 'Required' });
		expect(t.querySelector('input')?.checked).toBe(false);
		expect(t.textContent).toContain('Required');
	});
});

describe('Select', () => {
	it('builds options from pairs and a placeholder', () => {
		const t = render(Select, { value: 'b', options: [['a', 'A'], ['b', 'B']], placeholder: 'Pick' });
		const opts = [...t.querySelectorAll('option')].map((o) => o.textContent);
		expect(opts).toEqual(['Pick', 'A', 'B']);
		expect(t.querySelector('select')?.value).toBe('b');
	});
});

describe('Tabs', () => {
	it('marks the active tab and calls onchange', () => {
		let picked = '';
		const t = render(Tabs, { value: 'one', items: [['one', 'One'], { value: 'two', label: 'Two', badge: 3 }], onchange: (v: string) => (picked = v) });
		const tabs = t.querySelectorAll('[role="tab"]');
		expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
		expect(tabs[1]!.textContent).toContain('3');
		(tabs[1] as HTMLButtonElement).click();
		flushSync();
		expect(picked).toBe('two');
		expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
	});

	it('names each tab and points it at the panel it controls', () => {
		const t = render(Tabs, { value: 'a', items: ['a', 'b'], id: 'views', controls: 'views-panel' });
		const tabs = t.querySelectorAll('[role="tab"]');
		expect(tabs[1]!.id).toBe('views-1');
		expect(tabs[1]!.getAttribute('aria-controls')).toBe('views-panel');
	});

	it('keeps an enabled tab in the tab order when the selected tab is disabled or missing', () => {
		const disabled = render(Tabs, { value: 'a', items: [{ value: 'a', label: 'A', disabled: true }, 'b'] });
		expect([...disabled.querySelectorAll<HTMLButtonElement>('[role="tab"]')].map((tab) => tab.tabIndex)).toEqual([-1, 0]);
		const missing = render(Tabs, { value: 'missing', items: ['a', 'b'] });
		expect([...missing.querySelectorAll<HTMLButtonElement>('[role="tab"]')].map((tab) => tab.tabIndex)).toEqual([0, -1]);
	});

	it('moves with the arrows and picks the focused tab, skipping disabled ones', () => {
		const t = render(Tabs, { value: 'a', items: ['a', { value: 'b', label: 'B', disabled: true }, 'c'] });
		const tabs = [...t.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
		tabs[0]!.focus();
		key(tabs[0]!, 'ArrowRight');
		expect(document.activeElement).toBe(tabs[2]);
		expect(tabs[2]!.getAttribute('aria-selected')).toBe('true');
		key(tabs[2]!, 'ArrowRight');
		expect(document.activeElement).toBe(tabs[0]);
		key(tabs[0]!, 'End');
		expect(document.activeElement).toBe(tabs[2]);
		key(tabs[2]!, 'Home');
		expect(document.activeElement).toBe(tabs[0]);
	});
});

describe('Segmented', () => {
	it('is a radiogroup: one tab stop, arrows move and pick, disabled is skipped', () => {
		let picked = '';
		const t = render(Segmented, { value: 'day', options: ['day', { value: 'week', label: 'week', disabled: true }, 'month'], label: 'Range', onchange: (v: string) => (picked = v) });
		const radios = [...t.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
		expect(t.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('Range');
		expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
		radios[0]!.focus();
		key(radios[0]!, 'ArrowRight');
		expect(picked).toBe('month');
		expect(radios[2]!.getAttribute('aria-checked')).toBe('true');
		expect(document.activeElement).toBe(radios[2]);
	});

	it('moves the tab stop to an enabled option when the selected option is disabled', () => {
		const t = render(Segmented, { value: 'a', options: [{ value: 'a', label: 'A', disabled: true }, 'b'] });
		expect([...t.querySelectorAll<HTMLButtonElement>('[role="radio"]')].map((radio) => radio.tabIndex)).toEqual([-1, 0]);
	});
});

describe('Overlays', () => {
	it('shows a confirm dialog and resolves when accepted', async () => {
		render(Overlays, {});
		const answer = confirm({ title: 'Delete it?', message: 'Gone for good.', confirmLabel: 'Delete' });
		flushSync();
		expect(document.body.textContent).toContain('Delete it?');
		const ok = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Delete')!;
		ok.click();
		expect(await answer).toBe(true);
	});

	it('shows toasts', () => {
		render(Overlays, {});
		toast.ok('Saved');
		flushSync();
		expect(document.querySelector('[role="status"]')?.textContent).toContain('Saved');
	});

	it('runs a toast action and dismisses the toast', () => {
		render(Overlays, {});
		const undo = vi.fn();
		toast.ok('Deleted', { action: { label: 'Undo', run: undo } });
		flushSync();
		const button = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Undo')!;
		button.click();
		flushSync();
		expect(undo).toHaveBeenCalledOnce();
		expect(document.body.textContent).not.toContain('Deleted');
	});
});

const menuItems = createRawSnippet(() => ({ render: () => '<div><button role="menuitem">One</button><button role="menuitem">Two</button></div>' }));
const key = (el: Element, k: string) => {
	el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
	flushSync();
};
const pointerdown = (el: Element) => {
	el.dispatchEvent(new Event('pointerdown', { bubbles: true }));
	flushSync();
};

describe('Combobox', () => {
	it('filters as you type and picks with the keyboard', () => {
		const picked: unknown[] = [];
		const t = render(Combobox, { value: null, options: [['de', 'Germany'], ['es', 'Spain'], ['fr', 'France']], label: 'Country', onchange: (v: unknown) => picked.push(v) });
		const input = t.querySelector('input')!;
		expect(input.getAttribute('role')).toBe('combobox');
		input.value = 'an';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		const labels = () => [...t.querySelectorAll('[role="option"]')].map((o) => o.textContent.trim());
		expect(labels()).toEqual(['Germany', 'France']);
		key(input, 'ArrowDown');
		expect(input.getAttribute('aria-activedescendant')).toBe(t.querySelectorAll('[role="option"]')[1]!.id);
		key(input, 'Enter');
		expect(picked).toEqual(['fr']);
		expect(t.querySelector('[role="listbox"]')).toBeNull();
		expect(input.value).toBe('France');
	});

	it('closes on Escape without changing the value, and says when nothing matches', () => {
		const t = render(Combobox, { value: 'es', options: [['es', 'Spain']], empty: 'No country' });
		const input = t.querySelector('input')!;
		expect(input.value).toBe('Spain');
		input.value = 'zz';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(t.textContent).toContain('No country');
		key(input, 'Escape');
		expect(t.querySelector('[role="listbox"]')).toBeNull();
		expect(input.value).toBe('Spain');
	});
});

describe('DatePicker', () => {
	const focused = () => (document.activeElement as HTMLElement).dataset.date;

	it('opens on the chosen month, moves with the keyboard and picks with Enter', () => {
		const picked: unknown[] = [];
		const t = render(DatePicker, { value: '2026-01-31', locale: 'en-GB', name: 'due', onchange: (v: unknown) => picked.push(v) });
		const trigger = t.querySelector('button')!;
		expect(trigger.textContent).toContain('31 Jan 2026');
		trigger.click();
		flushSync();
		expect(t.querySelector('[role="dialog"]')?.textContent).toContain('January 2026');
		expect(focused()).toBe('2026-01-31');
		key(document.activeElement!, 'ArrowRight');
		expect(focused()).toBe('2026-02-01');
		expect(t.querySelector('[role="dialog"]')?.textContent).toContain('February 2026');
		key(document.activeElement!, 'PageUp');
		expect(focused()).toBe('2026-01-01');
		(document.activeElement as HTMLButtonElement).click();
		flushSync();
		expect(picked).toEqual(['2026-01-01']);
		expect(t.querySelector('[role="dialog"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
		expect(t.querySelector<HTMLInputElement>('input[name="due"]')?.value).toBe('2026-01-01');
	});

	it('keeps the cursor inside min and max, and Escape closes without picking', () => {
		const picked: unknown[] = [];
		const t = render(DatePicker, { value: null, min: '2026-03-10', max: '2026-03-20', onchange: (v: unknown) => picked.push(v) });
		t.querySelector('button')!.click();
		flushSync();
		expect(focused()).toBe('2026-03-20');
		expect(t.querySelector<HTMLButtonElement>('[data-date="2026-03-21"]')?.disabled).toBe(true);
		key(document.activeElement!, 'ArrowDown');
		expect(focused()).toBe('2026-03-20');
		key(document.activeElement!, 'PageUp');
		expect(focused()).toBe('2026-03-10');
		key(document.activeElement!, 'Escape');
		expect(t.querySelector('[role="dialog"]')).toBeNull();
		expect(picked).toEqual([]);
	});

	it('starts the week on the given day', () => {
		const t = render(DatePicker, { value: '2026-10-27', weekStart: 0, locale: 'en-US' });
		t.querySelector('button')!.click();
		flushSync();
		const heads = [...t.querySelectorAll('th')].map((h) => h.textContent);
		expect(heads[0]).toBe('S');
		expect(t.querySelector('th')?.getAttribute('abbr')).toBe('Sunday');
		expect(t.querySelector('[data-date]')?.getAttribute('data-date')).toBe('2026-09-27');
	});

	it('picks a time too: a day keeps the panel open, a time closes it', () => {
		const picked: unknown[] = [];
		const t = render(DatePicker, { value: '2026-12-29T21:10', time: true, step: 15, locale: 'es-ES', name: 'closes', onchange: (v: unknown) => picked.push(v) });
		const trigger = t.querySelector('button')!;
		expect(trigger.textContent).toContain('21:10');
		trigger.click();
		flushSync();
		const times = () => [...t.querySelectorAll<HTMLElement>('[role="option"]')];
		expect(times()).toHaveLength(97);
		expect(times().find((o) => o.getAttribute('aria-selected') === 'true')?.textContent).toBe('21:10');
		t.querySelector<HTMLButtonElement>('[data-date="2027-01-03"]')!.click();
		flushSync();
		expect(t.querySelector('[role="dialog"]')?.textContent).toContain('enero 2027');
		expect(focused()).toBe('2027-01-03');
		const stop = t.querySelector<HTMLElement>('[role="option"][tabindex="0"]')!;
		stop.focus();
		key(stop, 'ArrowDown');
		expect((document.activeElement as HTMLElement).dataset.time).toBe('21:15');
		(document.activeElement as HTMLButtonElement).click();
		flushSync();
		expect(picked).toEqual(['2027-01-03T21:10', '2027-01-03T21:15']);
		expect(t.querySelector('[role="dialog"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
		expect(t.querySelector<HTMLInputElement>('input[name="closes"]')?.value).toBe('2027-01-03T21:15');
	});

	it('offers only the times inside min and max', () => {
		const picked: unknown[] = [];
		const t = render(DatePicker, { value: null, time: true, min: '2026-12-29T22:50', max: '2026-12-31T01:00', onchange: (v: unknown) => picked.push(v) });
		t.querySelector('button')!.click();
		flushSync();
		const day = (d: string) => {
			t.querySelector<HTMLButtonElement>(`[data-date="${d}"]`)!.click();
			flushSync();
			return [...t.querySelectorAll('[role="option"]')].map((o) => o.textContent);
		};
		expect(day('2026-12-29')).toEqual(['23:00', '23:30']);
		expect(day('2026-12-31')).toEqual(['00:00', '00:30', '01:00']);
		expect(picked).toEqual(['2026-12-29T23:00', '2026-12-31T01:00']);
	});

	it('takes its words from labels', () => {
		const t = render(DatePicker, { value: today(), clearable: true, labels: { today: 'Hoy', clear: 'Borrar', next: 'Mes siguiente' } });
		t.querySelector('button')!.click();
		flushSync();
		expect(t.querySelector('.o-dp-foot')?.textContent).toMatch(/Hoy\s*Borrar/);
		expect(t.querySelector('[aria-label="Mes siguiente"]')).not.toBeNull();
	});
});

describe('Menu', () => {
	it('opens fixed next to its trigger and closes on a pointer down outside', () => {
		const t = render(Menu, { children: menuItems });
		t.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!.click();
		flushSync();
		const panel = t.querySelector<HTMLElement>('[role="menu"]')!;
		expect(panel.style.position).toBe('fixed');
		expect(panel.dataset.side).toBe('bottom');
		pointerdown(panel.querySelector('button')!);
		expect(t.querySelector('[role="menu"]')).not.toBeNull();
		pointerdown(document.body);
		expect(t.querySelector('[role="menu"]')).toBeNull();
	});

	it('opens from the trigger keyboard, closes on Tab, and restores the trigger on Escape', () => {
		const t = render(Menu, { children: menuItems });
		const trigger = t.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
		trigger.focus();
		key(trigger, 'ArrowDown');
		expect(t.querySelector('[role="menu"]')).not.toBeNull();
		expect(document.activeElement?.textContent).toBe('One');
		key(t.querySelector('[role="menu"]')!, 'Tab');
		expect(t.querySelector('[role="menu"]')).toBeNull();
		key(trigger, 'ArrowDown');
		key(document.activeElement!, 'End');
		expect(document.activeElement?.textContent).toBe('Two');
		key(document.activeElement!, 'Escape');
		expect(t.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
		key(trigger, 'ArrowUp');
		expect(document.activeElement?.textContent).toBe('Two');
		const external = render(Menu, { open: true, children: menuItems });
		expect(external.querySelector('[role="menu"]')).not.toBeNull();
		expect(document.activeElement?.textContent).toBe('One');
	});

	it('jumps to an item by typing, cycling on a repeated letter', () => {
		vi.useFakeTimers();
		try {
			const labeled = createRawSnippet(() => ({ render: () => '<div><button role="menuitem">New file</button><button role="menuitem">New folder</button><button role="menuitem">Open</button></div>' }));
			const t = render(Menu, { children: labeled });
			key(t.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!, 'ArrowDown');
			expect(document.activeElement?.textContent).toBe('New file');
			key(document.activeElement!, 'o');
			expect(document.activeElement?.textContent).toBe('Open');
			vi.advanceTimersByTime(500);
			key(document.activeElement!, 'n');
			expect(document.activeElement?.textContent).toBe('New file');
			key(document.activeElement!, 'n');
			expect(document.activeElement?.textContent).toBe('New folder');
			vi.advanceTimersByTime(500);
			key(document.activeElement!, 'o');
			key(document.activeElement!, 'p'); // a growing query stays on a match it already reached
			expect(document.activeElement?.textContent).toBe('Open');
			key(document.activeElement!, 'Backspace'); // non-printable keys are not typeahead
			expect(document.activeElement?.textContent).toBe('Open');
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('ContextMenu', () => {
	it('anchors to an element as well as a point, and Escape closes it', () => {
		const header = document.createElement('button');
		document.body.appendChild(header);
		const t = render(ContextMenu, { at: header, children: menuItems });
		const panel = t.querySelector<HTMLElement>('[role="menu"]')!;
		expect(panel.style.position).toBe('fixed');
		expect(document.activeElement?.textContent).toBe('One');
		key(document.activeElement!, 'End');
		expect(document.activeElement?.textContent).toBe('Two');
		key(document.activeElement!, 'Home');
		expect(document.activeElement?.textContent).toBe('One');
		pointerdown(header);
		expect(t.querySelector('[role="menu"]')).not.toBeNull();
		const windowKey = vi.fn();
		window.addEventListener('keydown', windowKey);
		const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		document.dispatchEvent(escape);
		window.removeEventListener('keydown', windowKey);
		flushSync();
		expect(escape.defaultPrevented).toBe(true);
		expect(windowKey).not.toHaveBeenCalled();
		expect(t.querySelector('[role="menu"]')).toBeNull();
	});
});

describe('tooltip', () => {
	it('shows a Button label after a hover delay, describes the element and hides on Escape', () => {
		vi.useFakeTimers();
		try {
			render(Overlays, {});
			const t = render(Button, { icon: 'trash', label: 'Delete', title: 'Removes it for good' });
			const btn = t.querySelector('button')!;
			expect(btn.getAttribute('title')).toBeNull();
			btn.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
			expect(document.querySelector('[role="tooltip"]')).toBeNull();
			vi.advanceTimersByTime(400);
			flushSync();
			const tip = document.querySelector<HTMLElement>('[role="tooltip"]')!;
			expect(tip.textContent).toBe('Removes it for good');
			expect(tip.style.position).toBe('fixed');
			expect(btn.getAttribute('aria-describedby')).toBe(tip.id);
			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
			flushSync();
			expect(document.querySelector('[role="tooltip"]')).toBeNull();
			expect(btn.getAttribute('aria-describedby')).toBeNull();
		} finally {
			vi.useRealTimers();
		}
	});

	it('ignores touch and does not describe an element whose aria-label is the same text', () => {
		vi.useFakeTimers();
		try {
			render(Overlays, {});
			const t = render(Button, { icon: 'plus', label: 'Add' });
			const btn = t.querySelector('button')!;
			btn.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
			vi.advanceTimersByTime(1000);
			flushSync();
			expect(document.querySelector('[role="tooltip"]')).toBeNull();
			btn.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
			vi.advanceTimersByTime(400);
			flushSync();
			expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Add');
			expect(btn.getAttribute('aria-describedby')).toBeNull();
			btn.dispatchEvent(new PointerEvent('pointerleave'));
			flushSync();
			expect(document.querySelector('[role="tooltip"]')).toBeNull();
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('Choice', () => {
	it('is a radiogroup of cards: click picks, arrows move and pick, disabled is skipped', () => {
		const seen: string[] = [];
		const t = render(Choice, { value: 'a', options: [{ value: 'a', label: 'Ay', description: 'first', icon: 'plus' }, { value: 'b', label: 'Bee', disabled: true }, ['c', 'Sea']], onchange: (v: string) => seen.push(v) });
		const radios = t.querySelectorAll<HTMLButtonElement>('[role="radio"]');
		expect(t.querySelector('[role="radiogroup"]')).not.toBeNull();
		expect(radios).toHaveLength(3);
		expect(radios[0]!.getAttribute('aria-checked')).toBe('true');
		expect(radios[0]!.tabIndex).toBe(0);
		expect(radios[2]!.tabIndex).toBe(-1);
		expect(radios[0]!.textContent).toContain('first');
		key(radios[0]!, 'ArrowRight');
		expect(radios[2]!.getAttribute('aria-checked')).toBe('true');
		expect(document.activeElement).toBe(radios[2]);
		radios[1]!.click();
		flushSync();
		expect(radios[2]!.getAttribute('aria-checked')).toBe('true');
		radios[0]!.click();
		flushSync();
		expect(radios[0]!.getAttribute('aria-checked')).toBe('true');
		expect(seen).toEqual(['c', 'a']);
	});

	it('moves the tab stop to an enabled card when the selected card is disabled', () => {
		const t = render(Choice, { value: 'a', options: [{ value: 'a', label: 'A', disabled: true }, 'b'] });
		expect([...t.querySelectorAll<HTMLButtonElement>('[role="radio"]')].map((radio) => radio.tabIndex)).toEqual([-1, 0]);
	});
});

describe('Input', () => {
	it('takes a bare class for inline editing', () => {
		const t = render(Input, { value: 'x', bare: true });
		expect(t.querySelector('input')?.classList.contains('o-bare')).toBe(true);
	});
});

describe('NumberInput', () => {
	it('commits a bounded value after an invalid suffix', () => {
		const changed = vi.fn();
		const input = render(NumberInput, { value: 5, max: 20, onchange: changed }).querySelector('input')!;
		input.focus();
		for (const text of ['42', '42x']) {
			input.value = text;
			input.dispatchEvent(new Event('input', { bubbles: true }));
			flushSync();
		}
		input.blur();
		flushSync();
		expect(input.value).toBe('20');
		expect(changed.mock.calls).toEqual([[20]]);
	});

	it('steps with arrows, shift and buttons, clamped to min and max', () => {
		const changed: (number | null)[] = [];
		const t = render(NumberInput, { value: 9, min: 0, max: 10, onchange: (v: number | null) => changed.push(v) });
		const input = t.querySelector('input')!;
		expect(input.getAttribute('role')).toBe('spinbutton');
		expect(input.getAttribute('aria-valuenow')).toBe('9');
		const [down, up] = [...t.querySelectorAll('button')];
		key(input, 'ArrowUp');
		expect(changed).toEqual([10]);
		key(input, 'ArrowUp'); // at max: no change, no event
		expect(changed).toEqual([10]);
		expect(up!.disabled).toBe(true);
		key(input, 'ArrowDown');
		up!.click();
		flushSync();
		down!.click();
		flushSync();
		expect(changed).toEqual([10, 9, 10, 9]);
		expect(input.value).toBe('9');
		key(input, 'Home'); // caret keys stay caret keys
		key(input, 'End');
		expect(input.value).toBe('9');
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true, cancelable: true }));
		flushSync();
		expect(input.value).toBe('10');
	});

	it('steps from empty to min', () => {
		const t = render(NumberInput, { value: null, min: 2 });
		key(t.querySelector('input')!, 'ArrowUp');
		expect(t.querySelector('input')!.value).toBe('2');
	});

	it('shows typed numbers live, clamps on blur, and empty is null', () => {
		const changed: (number | null)[] = [];
		const t = render(NumberInput, { value: 5, max: 10, onchange: (v: number | null) => changed.push(v) });
		const input = t.querySelector('input')!;
		input.dispatchEvent(new Event('focus'));
		input.value = '42';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(input.getAttribute('aria-valuenow')).toBe('42');
		input.dispatchEvent(new Event('blur'));
		flushSync();
		expect(changed).toEqual([10]);
		expect(input.value).toBe('10');
		input.dispatchEvent(new Event('focus'));
		input.value = '';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('blur'));
		flushSync();
		expect(changed).toEqual([10, null]);
		expect(input.getAttribute('aria-valuenow')).toBeNull();
	});

	it('ignores junk while typing and Escape reverts to the committed value', () => {
		const changed: (number | null)[] = [];
		const t = render(NumberInput, { value: 5, onchange: (v: number | null) => changed.push(v) });
		const input = t.querySelector('input')!;
		input.dispatchEvent(new Event('focus'));
		input.value = 'ab';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(input.getAttribute('aria-valuenow')).toBe('5');
		key(input, 'Escape');
		expect(input.value).toBe('5');
		expect(changed).toEqual([]);
	});

	it('steps decimals without float dust', () => {
		const t = render(NumberInput, { value: 0.2, step: 0.1 });
		const input = t.querySelector('input')!;
		key(input, 'ArrowUp');
		expect(input.value).toBe('0.3');
	});

	it('accepts a comma as the decimal separator and rejects ambiguous input', () => {
		const t = render(NumberInput, { value: 1 });
		const input = t.querySelector('input')!;
		input.dispatchEvent(new Event('focus'));
		input.value = '3,14';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('blur'));
		flushSync();
		expect(input.value).toBe('3.14');
		input.dispatchEvent(new Event('focus'));
		input.value = '1,234.56';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('blur'));
		flushSync();
		expect(input.value).toBe('3.14');
	});

	it('rejects hex and exponent notation', () => {
		const t = render(NumberInput, { value: 2 });
		const input = t.querySelector('input')!;
		input.dispatchEvent(new Event('focus'));
		input.value = '0x10';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(input.getAttribute('aria-valuenow')).toBe('2');
		input.value = '1e5';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('blur'));
		flushSync();
		expect(input.value).toBe('2');
	});

	it('never steps past a max finer than the step', () => {
		const t = render(NumberInput, { value: 0, min: 0, max: 0.05, step: 0.1 });
		const input = t.querySelector('input')!;
		key(input, 'ArrowUp');
		expect(input.value).toBe('0.05');
	});

	it('readonly freezes the steppers and the arrows', () => {
		const t = render(NumberInput, { value: 5, readonly: true });
		const input = t.querySelector('input')!;
		key(input, 'ArrowUp');
		expect(input.value).toBe('5');
		expect([...t.querySelectorAll('button')].every((b) => b.disabled)).toBe(true);
	});

	it('offers a decimal keypad only when negatives are out of range', () => {
		// The iOS decimal keypad has no minus key: promising it must rule negatives out.
		expect(render(NumberInput, { value: 1, min: 0 }).querySelector('input')!.getAttribute('inputmode')).toBe('decimal');
		expect(render(NumberInput, { value: -1, min: -5 }).querySelector('input')!.getAttribute('inputmode')).toBe('text');
		expect(render(NumberInput, { value: 1 }).querySelector('input')!.getAttribute('inputmode')).toBe('text');
	});

	it('still calls the caller’s own input and keydown handlers', () => {
		const seen: string[] = [];
		const t = render(NumberInput, {
			value: 1,
			oninput: () => seen.push('input'),
			onkeydown: (e: KeyboardEvent) => seen.push(e.key)
		});
		const input = t.querySelector('input')!;
		input.value = '12';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		key(input, 'ArrowUp');
		expect(seen).toEqual(['input', 'ArrowUp']);
	});
});

describe('Kbd', () => {
	it('formats a key spec', () => {
		const el = render(Kbd, { keys: 'shift+enter' });
		expect(el.querySelector('[aria-hidden="true"]')?.textContent).toMatch(/^(⇧↵|Shift\+↵)$/);
		expect(el.querySelector('.o-spoken')?.textContent).toBe('Shift Enter');
	});
});

describe('Breadcrumbs', () => {
	it('links every crumb but the last, which is the current page', () => {
		const t = render(Breadcrumbs, { items: [{ label: 'repo', href: '/repo' }, { label: 'src', href: '/repo/src' }, { label: 'lib', href: '/repo/src/lib' }] });
		const links = [...t.querySelectorAll('a')].map((a) => a.getAttribute('href'));
		expect(links).toEqual(['/repo', '/repo/src']);
		expect(t.querySelector('[aria-current="page"]')?.textContent).toBe('lib');
		expect(t.querySelectorAll('.o-sep')).toHaveLength(2);
	});
});

describe('CodeView', () => {
	it('escapes plain text and numbers lines with anchors', () => {
		const t = render(CodeView, { text: 'a <b>\n\nc\n' });
		const rows = t.querySelectorAll('.o-row');
		expect(rows).toHaveLength(3);
		expect(t.querySelector('#L1 .o-src')?.innerHTML).toBe('a &lt;b&gt;');
		expect(t.querySelector('#L3 a.o-ln')?.getAttribute('href')).toBe('#L3');
	});

	it('takes pre-highlighted lines as HTML and honours start and anchor', () => {
		const t = render(CodeView, { lines: ['<span class="k">let</span> x'], start: 40, anchor: 'P' });
		expect(t.querySelector('#P40 .k')?.textContent).toBe('let');
	});

	it('drops anchors and numbers when asked', () => {
		const t = render(CodeView, { text: 'x', anchor: '', numbers: false });
		expect(t.querySelector('.o-row')?.id).toBe('');
		expect(t.querySelector('.o-ln')).toBeNull();
	});
});

describe('Prose', () => {
	it('renders trusted HTML', () => {
		const t = render(Prose, { html: '<h2>Hi</h2><p>there</p>', serif: true });
		expect(t.querySelector('.o-prose.o-serif h2')?.textContent).toBe('Hi');
	});
});

const popoverBody = createRawSnippet(() => ({ render: () => '<div><input aria-label="Name" /><button>Apply</button></div>' }));
const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe('MenuItem', () => {
	it('makes a disabled link inert and removes it from keyboard navigation', () => {
		const onclick = vi.fn();
		const t = render(MenuItem, { href: '/delete', disabled: true, onclick, children: text('Delete') });
		const link = t.querySelector<HTMLAnchorElement>('[role="menuitem"]')!;
		expect(link.getAttribute('href')).toBeNull();
		expect(link.getAttribute('aria-disabled')).toBe('true');
		expect(link.tabIndex).toBe(-1);
		link.click();
		expect(onclick).not.toHaveBeenCalled();
	});
});

describe('Popover', () => {
	it('opens a labelled dialog, focuses its first field, and Escape closes it and refocuses the trigger', () => {
		const t = render(Popover, { text: 'Filter', title: 'Filters', children: popoverBody });
		const trigger = t.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')!;
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		trigger.click();
		flushSync();
		const panel = t.querySelector<HTMLElement>('[role="dialog"]')!;
		expect(panel.style.position).toBe('fixed');
		expect(panel.getAttribute('aria-label')).toBe('Filters');
		expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(document.activeElement?.getAttribute('aria-label')).toBe('Name');
		key(panel.querySelector('input')!, 'Escape');
		expect(t.querySelector('[role="dialog"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it('closes on a pointer down outside', () => {
		const t = render(Popover, { text: 'Filter', open: true, children: popoverBody });
		pointerdown(t.querySelector('input')!);
		expect(t.querySelector('[role="dialog"]')).not.toBeNull();
		pointerdown(document.body);
		expect(t.querySelector('[role="dialog"]')).toBeNull();
	});
});

describe('Modal', () => {
	it('locks scroll while open, closes on Escape and restores focus', async () => {
		const trigger = document.createElement('button');
		document.body.appendChild(trigger);
		trigger.focus();
		const t = render(Modal, { open: true, title: 'Confirm', children: text('Are you sure?') });
		expect(document.body.style.overflow).toBe('hidden');
		await new Promise((r) => requestAnimationFrame(r));
		expect(t.querySelector('[role="dialog"]')?.contains(document.activeElement)).toBe(true);
		key(document.body, 'Escape');
		expect(t.querySelector('[role="dialog"]')).toBeNull();
		expect(document.body.style.overflow).toBe('');
		expect(document.activeElement).toBe(trigger);
	});

	it('hands Escape to the topmost layer when a Modal opens over a Drawer', () => {
		const d = render(Drawer, { open: true, title: 'Filters', children: text('Drawer body') });
		const m = render(Modal, { open: true, title: 'Confirm', children: text('Modal body') });
		expect(document.body.style.overflow).toBe('hidden');
		key(document.body, 'Escape');
		expect(m.querySelector('[role="dialog"]')).toBeNull();
		expect(d.querySelector('[role="dialog"]')).not.toBeNull();
		expect(document.body.style.overflow).toBe('hidden'); // still locked: the drawer is open
		key(document.body, 'Escape');
		expect(d.querySelector('[role="dialog"]')).toBeNull();
		expect(document.body.style.overflow).toBe('');
	});

	it('moves focus to the Drawer close button rather than outlining the whole panel', async () => {
		const t = render(Drawer, { open: true, title: 'Peek', children: text('Body') });
		await new Promise((r) => requestAnimationFrame(r));
		expect(document.activeElement).toBe(t.querySelector('.o-close'));
	});
});

describe('Collapsible', () => {
	it('toggles its region and keeps a closed one inert', () => {
		const ontoggle = vi.fn();
		const t = render(Collapsible, { title: 'Details', ontoggle, children: text('Body') });
		const head = t.querySelector<HTMLButtonElement>('button')!;
		const panel = t.querySelector<HTMLElement>('[role="region"]')!;
		expect(head.getAttribute('aria-expanded')).toBe('false');
		expect(head.getAttribute('aria-controls')).toBe(panel.id);
		expect(panel.inert).toBe(true);
		head.click();
		flushSync();
		expect(head.getAttribute('aria-expanded')).toBe('true');
		expect(panel.inert).toBe(false);
		expect(ontoggle).toHaveBeenCalledWith(true);
	});
});

describe('Accordion', () => {
	const expanded = (t: HTMLElement) => [...t.querySelectorAll('.o-collapsible-head')].map((b) => b.getAttribute('aria-expanded'));

	it('keeps one section open at a time and moves between headers with the arrows', () => {
		const t = render(AccordionFixture, {});
		expect(expanded(t)).toEqual(['true', 'false', 'false']);
		const heads = t.querySelectorAll<HTMLButtonElement>('.o-collapsible-head');
		heads[1]!.click();
		flushSync();
		expect(expanded(t)).toEqual(['false', 'true', 'false']);
		heads[1]!.focus();
		key(heads[1]!, 'ArrowDown');
		expect(document.activeElement).toBe(heads[2]);
		key(heads[2]!, 'ArrowDown');
		expect(document.activeElement).toBe(heads[0]);
	});

	it('lets several stay open with multiple', () => {
		const t = render(AccordionFixture, { multiple: true });
		t.querySelectorAll<HTMLButtonElement>('.o-collapsible-head')[2]!.click();
		flushSync();
		expect(expanded(t)).toEqual(['true', 'false', 'true']);
	});
});

describe('Slider', () => {
	it('steps with arrows, PageUp/Down and Home/End, clamped to min and max', () => {
		const changed: number[] = [];
		const t = render(Slider, { value: 50, min: 0, max: 100, step: 5, label: 'Volume', onchange: (v: number) => changed.push(v) });
		const thumb = t.querySelector<HTMLElement>('[role="slider"]')!;
		expect(thumb.getAttribute('aria-valuenow')).toBe('50');
		expect(thumb.getAttribute('aria-valuemin')).toBe('0');
		key(thumb, 'ArrowRight');
		expect(changed).toEqual([55]);
		key(thumb, 'PageUp');
		expect(changed).toEqual([55, 100]); // 10 × step, clamped
		key(thumb, 'End');
		expect(changed).toEqual([55, 100]); // already at max: no event
		key(thumb, 'Home');
		key(thumb, 'ArrowLeft');
		expect(changed).toEqual([55, 100, 0]);
		expect(thumb.getAttribute('aria-valuenow')).toBe('0');
	});

	it('snaps pointer drags to the step from the track position', () => {
		const changed: number[] = [];
		const t = render(Slider, { value: 0, min: 0, max: 100, step: 10, label: 'Volume', onchange: (v: number) => changed.push(v) });
		const track = t.querySelector<HTMLElement>('.o-slider-track')!;
		vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 200, right: 300 } as DOMRect);
		track.dispatchEvent(new PointerEvent('pointerdown', { clientX: 150, clientY: 5, bubbles: true })); // click-to-position: 25% → 30
		flushSync();
		expect(changed).toEqual([30]);
		window.dispatchEvent(new PointerEvent('pointermove', { clientX: 260, clientY: 5 }));
		flushSync();
		expect(changed).toEqual([30, 80]);
		window.dispatchEvent(new PointerEvent('pointerup', { clientX: 260, clientY: 5 }));
	});

	it('steps decimals without float dust and ignores keys when disabled', () => {
		const t = render(Slider, { value: 0.2, min: 0, max: 1, step: 0.1, label: 'Opacity' });
		const thumb = t.querySelector<HTMLElement>('[role="slider"]')!;
		key(thumb, 'ArrowRight');
		expect(thumb.getAttribute('aria-valuenow')).toBe('0.3');
		const frozen = render(Slider, { value: 5, label: 'Volume', disabled: true });
		const still = frozen.querySelector<HTMLElement>('[role="slider"]')!;
		key(still, 'ArrowRight');
		expect(still.getAttribute('aria-valuenow')).toBe('5');
		expect(still.tabIndex).toBe(-1);
	});
});

describe('Rating', () => {
	it('is a radiogroup: arrows move and pick, never clear, Delete clears', () => {
		const changed: (number | null)[] = [];
		const t = render(Rating, { value: 2, label: 'Quality', onchange: (v: number | null) => changed.push(v) });
		const stars = [...t.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
		expect(t.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('Quality');
		expect(stars.map((s) => s.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
		expect(stars[1]!.getAttribute('aria-checked')).toBe('true');
		stars[1]!.focus();
		key(stars[1]!, 'ArrowRight');
		expect(changed).toEqual([3]);
		key(stars[2]!, 'ArrowRight');
		expect(changed).toEqual([3, 4]);
		key(stars[3]!, 'ArrowLeft'); // back onto the checked star: still a pick, not a clear
		expect(changed).toEqual([3, 4, 3]);
		key(stars[2]!, 'Delete');
		expect(changed).toEqual([3, 4, 3, null]);
	});

	it('clears only on a real pointer click on the checked star', () => {
		const changed: (number | null)[] = [];
		const t = render(Rating, { value: 3, onchange: (v: number | null) => changed.push(v) });
		const stars = [...t.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
		stars[2]!.dispatchEvent(new MouseEvent('click', { bubbles: true })); // detail 0: keyboard or scripted
		flushSync();
		expect(changed).toEqual([]);
		stars[2]!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		flushSync();
		expect(changed).toEqual([null]);
		stars[4]!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		flushSync();
		expect(changed).toEqual([null, 5]);
	});

	it('previews on hover and renders a labelled image when readonly', () => {
		const t = render(Rating, { value: 2 });
		const stars = [...t.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
		stars[3]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
		flushSync();
		expect(t.querySelectorAll('.o-on')).toHaveLength(4);
		t.querySelector('[role="radiogroup"]')!.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
		flushSync();
		expect(t.querySelectorAll('.o-on')).toHaveLength(2);
		const img = render(Rating, { value: 3, readonly: true, label: 'Quality' });
		expect(img.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Quality: 3 of 5 stars');
		expect(img.querySelector('button')).toBeNull();
	});
});

describe('SplitView', () => {
	const widths = (t: HTMLElement) => t.querySelector<HTMLElement>('.o-split')!.style.getPropertyValue('--o-split-aside');

	it('has no divider unless resizable', () => {
		const t = render(SplitView, { aside: text('Aside'), children: text('Main') });
		expect(t.querySelector('[role="separator"]')).toBeNull();
	});

	it('arrow-keys the divider, clamped to min', () => {
		const t = render(SplitView, { aside: text('Aside'), children: text('Main'), resizable: true, asideWidth: '300px', placement: 'end' });
		const divider = t.querySelector<HTMLElement>('[role="separator"]')!;
		expect(divider.getAttribute('aria-valuenow')).toBe('300');
		key(divider, 'ArrowLeft'); // an end aside grows leftwards
		expect(widths(t)).toBe('316px');
		key(divider, 'ArrowRight');
		expect(widths(t)).toBe('300px');
		for (let i = 0; i < 30; i++) key(divider, 'ArrowRight');
		expect(widths(t)).toBe('120px');
	});

	it('drags the divider from the container edge', () => {
		const t = render(SplitView, { aside: text('Aside'), children: text('Main'), resizable: true, asideWidth: '300px' });
		const root = t.querySelector<HTMLElement>('.o-split')!;
		vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ right: 800, left: 0, width: 800 } as DOMRect);
		const divider = t.querySelector<HTMLElement>('[role="separator"]')!;
		divider.dispatchEvent(new PointerEvent('pointerdown', { clientX: 500, clientY: 10, bubbles: true }));
		window.dispatchEvent(new PointerEvent('pointermove', { clientX: 560, clientY: 10 }));
		flushSync();
		expect(widths(t)).toBe('240px');
		window.dispatchEvent(new PointerEvent('pointerup', { clientX: 560, clientY: 10 }));
	});
});

describe('Listbox multiple', () => {
	const mdown = (el: Element, opts: MouseEventInit = {}) => {
		el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, ...opts }));
		flushSync();
	};

	it('clicks pick, toggle and range through a shared Selection', () => {
		const items = ['alpha', 'beta', 'gamma', 'delta'];
		const selection = new Selection<string>(() => items);
		const item = createRawSnippet<[string, { index: number; active: boolean }]>((label) => ({ render: () => `<span>${label()}</span>` }));
		const t = render(Listbox, { items, selection, item });
		const opts = [...t.querySelectorAll<HTMLElement>('[role="option"]')];
		expect(t.querySelector('[role="listbox"]')?.getAttribute('aria-multiselectable')).toBe('true');
		mdown(opts[0]!, { button: 1 });
		mdown(opts[0]!, { button: 2 });
		expect(selection.values).toEqual([]);
		mdown(opts[1]!);
		expect(selection.values).toEqual(['beta']);
		mdown(opts[3]!, { shiftKey: true });
		expect(selection.values).toEqual(['beta', 'gamma', 'delta']);
		expect(opts[2]!.getAttribute('aria-selected')).toBe('true');
		expect(opts[0]!.getAttribute('aria-selected')).toBe('false');
		mdown(opts[0]!, { ctrlKey: true });
		expect(selection.values).toEqual(['beta', 'gamma', 'delta', 'alpha']);
		expect(opts[0]!.getAttribute('aria-selected')).toBe('true');
	});
});

describe('SelectionBar', () => {
	it('announces the count, hides at zero and clears on Escape', () => {
		const onclear = vi.fn();
		const t = render(SelectionBar, { count: 3, onclear, noun: ['row', 'rows'] });
		expect(t.querySelector('[role="toolbar"]')?.textContent).toContain('3 rows selected');
		expect(t.querySelector('[aria-live]')?.textContent).toBe('3 rows selected');
		key(document.body, 'Escape');
		expect(onclear).toHaveBeenCalledOnce();
		const none = render(SelectionBar, { count: 0, onclear });
		expect(none.querySelector('[role="toolbar"]')).toBeNull();
		key(document.body, 'Escape');
		expect(onclear).toHaveBeenCalledTimes(2);
	});

	it('leaves Escape alone inside a field', () => {
		const onclear = vi.fn();
		render(SelectionBar, { count: 1, onclear });
		const input = document.createElement('input');
		document.body.appendChild(input);
		key(input, 'Escape');
		expect(onclear).not.toHaveBeenCalled();
	});

	it('takes a Selection: shows its size and clears it on Escape', () => {
		const items = ['a', 'b'];
		const selection = new Selection<string>(() => items, ['a', 'b']);
		const t = render(SelectionBar, { selection, noun: ['row', 'rows'] });
		expect(t.querySelector('[role="toolbar"]')?.textContent).toContain('2 rows selected');
		key(document.body, 'Escape');
		expect(selection.size).toBe(0);
		expect(t.querySelector('[role="toolbar"]')).toBeNull();
	});
});

describe('QueryError', () => {
	it('renders nothing without an error, and the message with a working retry', async () => {
		expect(render(QueryError, {}).querySelector('[role="alert"]')).toBeNull();
		const onretry = vi.fn();
		const t = render(QueryError, { error: new Error('Timed out'), onretry });
		expect(t.querySelector('[role="alert"]')?.textContent).toContain('Timed out');
		t.querySelector('button')!.click();
		await Promise.resolve();
		expect(onretry).toHaveBeenCalledOnce();
	});
});

describe('DescriptionList', () => {
	it('pairs terms with values and shows a dash for an empty one', () => {
		const t = render(DescriptionList, { items: [{ term: 'Owner', value: 'Ane' }, { term: 'Due', value: null }] });
		expect([...t.querySelectorAll('dt')].map((d) => d.textContent)).toEqual(['Owner', 'Due']);
		expect([...t.querySelectorAll('dd')].map((d) => d.textContent.trim())).toEqual(['Ane', '—']);
	});
});

describe('TopProgress', () => {
	it('waits out the delay so a fast navigation never flashes', () => {
		vi.useFakeTimers();
		try {
			const t = render(TopProgress, { active: true, delay: 100 });
			expect(t.querySelector('.o-top-progress')).toBeNull();
			vi.advanceTimersByTime(100);
			flushSync();
			expect(t.querySelector('.o-top-progress')).not.toBeNull();
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('AvatarGroup', () => {
	it('shows up to max and folds the rest into a count', () => {
		const t = render(AvatarGroup, { names: ['Ane', 'Bea', 'Cai', 'Dan', 'Eli'], max: 3 });
		expect(t.querySelectorAll('.o-avatar')).toHaveLength(2);
		expect(t.querySelector('.o-more')?.textContent).toBe('+3');
		expect(t.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Ane, Bea, Cai, Dan, Eli');
	});
});

const commands = [
	{ id: 'new', title: 'New project', group: 'Actions', keys: 'mod+n', run: vi.fn() },
	{ id: 'settings', title: 'Settings', group: 'Go to', href: '/settings', keywords: ['preferences'] },
	{ id: 'theme', title: 'Toggle theme', group: 'Actions', run: vi.fn() }
];

describe('CommandPalette', () => {
	it('opens on its hotkey, groups commands and filters as you type', () => {
		const t = render(CommandPalette, { commands });
		expect(t.querySelector('[role="dialog"]')).toBeNull();
		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', metaKey: navigator.platform.includes('Mac'), ctrlKey: !navigator.platform.includes('Mac'), cancelable: true }));
		flushSync();
		expect(t.querySelector('[role="dialog"]')).not.toBeNull();
		expect([...t.querySelectorAll('.o-palette-group')].map((g) => g.textContent)).toEqual(['Actions', 'Go to']);
		const input = t.querySelector<HTMLInputElement>('input')!;
		input.value = 'pref';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect([...t.querySelectorAll('[role="option"]')].map((o) => o.textContent.trim())).toEqual(['Settings']);
		expect(input.getAttribute('aria-activedescendant')).toBe(t.querySelector('[role="option"]')!.id);
	});

	it('only activates a command on a primary mouse press', () => {
		const run = vi.fn();
		const t = render(CommandPalette, { open: true, commands: [{ id: 'help', title: 'Help', run }] });
		const option = t.querySelector('[role="option"]')!;
		for (const button of [1, 2, 0]) {
			option.dispatchEvent(new MouseEvent('mousedown', { button, bubbles: true, cancelable: true }));
			flushSync();
			expect(run).toHaveBeenCalledTimes(button === 0 ? 1 : 0);
		}
	});

	it('runs the active command with Enter and closes', () => {
		const run = vi.fn();
		const onselect = vi.fn();
		const t = render(CommandPalette, { open: true, onselect, commands: [{ id: 'a', title: 'Alpha', run: vi.fn() }, { id: 'b', title: 'Beta', run }] });
		const input = t.querySelector<HTMLInputElement>('input')!;
		key(input, 'ArrowDown');
		key(input, 'Enter');
		expect(run).toHaveBeenCalledOnce();
		expect(onselect).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
		expect(t.querySelector('[role="dialog"]')).toBeNull();
	});

	it('follows an href through a real anchor click', () => {
		const clicked = vi.fn((e: Event) => e.preventDefault());
		document.addEventListener('click', clicked);
		try {
			const t = render(CommandPalette, { open: true, commands: [{ id: 's', title: 'Settings', href: '/settings' }] });
			key(t.querySelector('input')!, 'Enter');
			expect((clicked.mock.calls[0]![0].target as HTMLAnchorElement).getAttribute('href')).toBe('/settings');
		} finally {
			document.removeEventListener('click', clicked);
		}
	});

	it('offers to ask with the query when given ask, and says when nothing matches otherwise', () => {
		const ask = vi.fn();
		const t = render(CommandPalette, { open: true, commands, ask: { label: 'Ask AI', run: ask } });
		const input = t.querySelector<HTMLInputElement>('input')!;
		input.value = 'zzz';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(t.querySelector('[role="option"]')?.textContent).toContain('zzz');
		key(input, 'Enter');
		expect(ask).toHaveBeenCalledWith('zzz');
		const bare = render(CommandPalette, { open: true, commands });
		const i2 = bare.querySelector<HTMLInputElement>('input')!;
		i2.value = 'zzz';
		i2.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(bare.querySelector('.o-palette-empty')?.textContent).toBe('Nothing matches.');
	});

	it('lets a long command list shrink inside the panel instead of spilling over the footer', () => {
		const many = Array.from({ length: 80 }, (_, i) => ({ id: `c${i}`, title: `Command ${i}`, run: vi.fn() }));
		const t = render(CommandPalette, { open: true, commands: many });
		const list = t.querySelector('.o-palette-list')!;
		expect(list.querySelectorAll('[role="option"]')).toHaveLength(80);
		expect(list.nextElementSibling?.classList.contains('o-palette-foot')).toBe(true);
	});
});

describe('Progress', () => {
	it('reports its value, and drops it when indeterminate', () => {
		const t = render(Progress, { value: 30, max: 60, label: 'Upload', showValue: true });
		const bar = t.querySelector('[role="progressbar"]')!;
		expect(bar.getAttribute('aria-valuenow')).toBe('30');
		expect(bar.getAttribute('aria-valuetext')).toBe('50%');
		const ind = render(Progress, { label: 'Loading', shape: 'ring' }).querySelector('[role="progressbar"]')!;
		expect(ind.hasAttribute('aria-valuenow')).toBe(false);
		expect(ind.classList.contains('o-indeterminate')).toBe(true);
	});
});

describe('Meter', () => {
	it('picks its tone like <meter> from low, high and optimum', () => {
		const tone = (value: number, optimum: number) => render(Meter, { value, low: 30, high: 70, optimum, label: 'Load' }).querySelector('[role="meter"]')!.className;
		expect(tone(50, 50)).toContain('o-ok');
		expect(tone(90, 50)).toContain('o-warn');
		expect(tone(90, 10)).toContain('o-danger');
		expect(tone(10, 10)).toContain('o-ok');
	});
});

describe('StackedBar', () => {
	it('sizes segments against the total and summarises them for a screen reader', () => {
		const t = render(StackedBar, { label: 'Leave', total: 30, segments: [{ label: 'Taken', value: 12 }, { label: 'Planned', value: 3 }] });
		const segs = [...t.querySelectorAll<HTMLElement>('.o-seg')];
		expect(segs.map((s) => s.style.width)).toEqual(['40%', '10%']);
		expect(t.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Leave: Taken 12, Planned 3');
	});
});
