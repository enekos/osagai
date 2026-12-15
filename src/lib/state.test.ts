import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListCursor } from './state/cursor.svelte.js';
import { dialogs, confirm, prompt } from './state/dialog.svelte.js';
import { task } from './state/task.svelte.js';
import { query, type QueryOptions } from './state/query.svelte.js';
import { draft } from './state/draft.svelte.js';
import { reactive, withRoot } from './root.test.svelte.js';
import { flushSync } from 'svelte';
import { toast } from './state/toast.svelte.js';
import { errorMessage } from './utils/errors.js';
import { formatKeys, matchKeys, parseKeys, spokenKeys } from './utils/keys.js';
import { shortcuts } from './state/shortcuts.svelte.js';
import { copied, copy } from './state/clipboard.svelte.js';
import { iconNames, registerIcons } from './utils/icons.js';
import { toOptions } from './utils/options.js';
import { placeBox } from './utils/position.js';
import { matchTypeahead, Typeahead } from './utils/typeahead.js';
import { Selection } from './state/selection.svelte.js';
import { Virtualizer } from './state/virtual.svelte.js';
import { trapTab } from './utils/focus.js';
import { drag } from './actions/drag.js';
import { announce } from './utils/announce.js';
import { tooltips } from './state/tooltip.svelte.js';
import { addDays, addMonths, clampDate, isDate, monthGrid, weekdayNames } from './utils/dates.js';

afterEach(() => {
	toast.clear();
	tooltips.clear();
	while (dialogs.current) dialogs.dismiss();
});

describe('tooltips', () => {
	it('does not publish new state when the visible text has not changed', () => {
		const id = tooltips.show('Delete', document.createElement('button'));
		const current = tooltips.current;
		tooltips.update(id, 'Delete');
		expect(tooltips.current).toBe(current);
		tooltips.update(id, 'Remove');
		expect(tooltips.current?.text).toBe('Remove');
	});
});

describe('focus trap', () => {
	it('keeps Tab on the container when there are no focusable children', () => {
		const dialog = document.createElement('div');
		dialog.tabIndex = -1;
		document.body.appendChild(dialog);
		dialog.focus();
		const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
		trapTab(event, dialog);
		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(dialog);
		dialog.remove();
	});
});

describe('drag', () => {
	it('only tracks its own pointer and cancels an active drag on destroy', () => {
		const el = document.createElement('div');
		const onmove = vi.fn();
		const onend = vi.fn();
		const action = drag(el, { immediate: true, onmove, onend });
		el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }));
		window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2 }));
		window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2 }));
		expect(onmove).not.toHaveBeenCalled();
		expect(onend).not.toHaveBeenCalled();
		window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1 }));
		expect(onmove).toHaveBeenCalledTimes(1);
		action?.destroy?.();
		expect(document.body.style.userSelect).toBe('');
		window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1 }));
		window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
		expect(onmove).toHaveBeenCalledTimes(1);
		expect(onend).not.toHaveBeenCalled();
	});

	const setup = (opts: Parameters<typeof drag>[1]) => {
		const el = document.createElement('div');
		document.body.appendChild(el);
		drag(el, opts);
		return el;
	};

	it('starts after the threshold, reports deltas and restores selection on release', () => {
		const moves: number[] = [];
		let started = 0;
		let ended = 0;
		const el = setup({ threshold: 3, onstart: () => started++, onmove: (m) => moves.push(m.dx), onend: () => ended++ });
		el.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
		window.dispatchEvent(new PointerEvent('pointermove', { clientX: 101, clientY: 100 }));
		expect(started).toBe(0);
		window.dispatchEvent(new PointerEvent('pointermove', { clientX: 110, clientY: 100 }));
		expect(started).toBe(1);
		expect(document.body.style.userSelect).toBe('none');
		expect(moves).toEqual([10]);
		window.dispatchEvent(new PointerEvent('pointerup', { clientX: 110, clientY: 100 }));
		expect(ended).toBe(1);
		expect(document.body.style.userSelect).toBe('');
	});

	it('treats a press without movement as a click, not a drag', () => {
		let started = 0;
		let ended = 0;
		const el = setup({ onstart: () => started++, onmove: () => {}, onend: () => ended++ });
		el.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
		window.dispatchEvent(new PointerEvent('pointerup', { clientX: 100, clientY: 100 }));
		expect(started).toBe(0);
		expect(ended).toBe(0);
	});
});

describe('announce', () => {
	it('publishes to a polite live region on the next frame', async () => {
		announce('3 rows selected');
		await new Promise((r) => requestAnimationFrame(r));
		expect(document.querySelector('[role="status"]')?.textContent).toBe('3 rows selected');
	});
});

describe('virtualizer', () => {
	it('windows a uniform list with overscan and keeps the scrollbar honest', () => {
		const v = new Virtualizer(() => 100, { estimate: 30 });
		v.viewport = 300;
		expect(v.total).toBe(3000);
		expect(v.start).toBe(0);
		expect(v.end).toBe(14); // 10 rows fill 300px, +3 overscan, +1 boundary
		expect(v.padStart).toBe(0);
		expect(v.padEnd).toBe(3000 - 14 * 30);
		v.scrollTop = 600;
		expect(v.start).toBe(17); // row 20 at the top, -3 overscan
		expect(v.end).toBe(34);
		expect(v.padStart).toBe(17 * 30);
	});

	it('re-windows on measured heights', () => {
		const v = new Virtualizer(() => 100, { estimate: 30, overscan: 0 });
		v.viewport = 300;
		v.measure(0, 60);
		v.measure(1, 60);
		expect(v.total).toBe(3060);
		expect(v.offset(2)).toBe(120);
		v.scrollTop = 120; // rows 0-1 now take 120px, so row 2 is at the top
		expect(v.start).toBe(2);
		v.measure(0, 0); // a zero measurement is ignored (hidden row, jsdom)
		expect(v.offset(2)).toBe(120);
	});

	it('clamps to the edges and handles an empty list', () => {
		const v = new Virtualizer(() => 5, { estimate: 30 });
		v.viewport = 1000;
		expect(v.start).toBe(0);
		expect(v.end).toBe(5);
		expect(v.padEnd).toBe(0);
		const empty = new Virtualizer(() => 0, { estimate: 30 });
		empty.viewport = 300;
		expect(empty.total).toBe(0);
		expect(empty.start).toBe(0);
		expect(empty.end).toBe(0);
	});
});

describe('selection', () => {
	const letters = ['a', 'b', 'c', 'd', 'e'];
	const make = () => new Selection<string>(() => letters);

	it('picks one, toggles with mod and ranges with shift from the anchor', () => {
		const s = make();
		s.click('b', 1);
		expect(s.values).toEqual(['b']);
		s.click('d', 3, { shiftKey: true });
		expect(s.values).toEqual(['b', 'c', 'd']);
		s.click('a', 0, { ctrlKey: true });
		expect(s.values).toEqual(['b', 'c', 'd', 'a']);
		s.click('c', 2, { metaKey: true }); // toggles one out
		expect(s.values).toEqual(['b', 'd', 'a']);
		s.click('e', 4); // plain click replaces and moves the anchor
		expect(s.values).toEqual(['e']);
		s.click('c', 2, { shiftKey: true }); // range backwards from the new anchor
		expect(s.values).toEqual(['c', 'd', 'e']);
	});

	it('keeps the anchor across ranges so shift-click re-ranges, and mod+shift adds', () => {
		const s = make();
		s.click('b', 1);
		s.click('d', 3, { shiftKey: true });
		expect(s.values).toEqual(['b', 'c', 'd']);
		s.click('a', 0, { shiftKey: true }); // same anchor, new range
		expect(s.values).toEqual(['a', 'b']);
		s.click('d', 3, { shiftKey: true, ctrlKey: true }); // additive range
		expect(s.values).toEqual(['a', 'b', 'c', 'd']);
	});

	it('shift without an anchor picks, and clear empties everything', () => {
		const s = make();
		s.click('c', 2, { shiftKey: true });
		expect(s.values).toEqual(['c']);
		s.clear();
		expect(s.empty).toBe(true);
		expect(s.size).toBe(0);
	});
});

describe('typeahead', () => {
	const press = (key: string, opts: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key, cancelable: true, ...opts });

	it('matches the next label from a position, wrapping and ignoring case', () => {
		const labels = ['New file', 'New folder', 'Open'];
		expect(matchTypeahead(labels, 'o', 0)).toBe(2);
		expect(matchTypeahead(labels, 'n', 1)).toBe(1);
		expect(matchTypeahead(labels, 'n', 2)).toBe(0);
		expect(matchTypeahead(labels, 'new f', 0)).toBe(0);
		expect(matchTypeahead(labels, 'zzz', 0)).toBe(-1);
	});

	it('accumulates printable keys and collapses a run of one letter to cycling', () => {
		const t = new Typeahead();
		expect(t.key(press('n'))).toBe('n');
		expect(t.key(press('e'))).toBe('ne');
		expect(t.key(press('w'))).toBe('new');
		t.reset();
		expect(t.key(press('n'))).toBe('n');
		expect(t.key(press('n'))).toBe('n');
	});

	it('ignores shortcuts, IME composition and a lone space, and resets after a pause', () => {
		vi.useFakeTimers();
		try {
			const t = new Typeahead();
			expect(t.key(press('k', { metaKey: true }))).toBeNull();
			expect(t.key(press(' '))).toBeNull();
			expect(t.key(press('n'))).toBe('n');
			expect(t.key(press(' '))).toBe('n '); // mid-query, space is text
			vi.advanceTimersByTime(500);
			expect(t.key(press('e'))).toBe('e');
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('toOptions', () => {
	it('accepts plain values, pairs and option objects', () => {
		expect(toOptions(['a', ['b', 'Bee'], { value: 'c', label: 'Sea', disabled: true }])).toEqual([
			{ value: 'a', label: 'a' },
			{ value: 'b', label: 'Bee' },
			{ value: 'c', label: 'Sea', disabled: true }
		]);
	});

	it('keeps non-string values', () => {
		expect(toOptions<boolean | number>([[true, 'Yes'], [false, 'No'], 3])).toEqual([
			{ value: true, label: 'Yes' },
			{ value: false, label: 'No' },
			{ value: 3, label: '3' }
		]);
	});
});

describe('errorMessage', () => {
	it('reads Error, objects with a message and strings', () => {
		expect(errorMessage(new Error('boom'))).toBe('boom');
		expect(errorMessage({ message: 'nope' })).toBe('nope');
		expect(errorMessage('plain')).toBe('plain');
		expect(errorMessage(42)).toBe('42');
	});
});

describe('toast', () => {
	it('stacks, auto-dismisses and turns errors into text', () => {
		vi.useFakeTimers();
		toast.ok('saved');
		toast.error(new Error('failed'));
		expect(toast.items.map((t) => [t.kind, t.text])).toEqual([['ok', 'saved'], ['error', 'failed']]);
		vi.advanceTimersByTime(3600);
		expect(toast.items.map((t) => t.kind)).toEqual(['error']);
		vi.advanceTimersByTime(3000);
		expect(toast.items).toEqual([]);
		vi.useRealTimers();
	});

	it('keeps actionable toasts until dismissed and forgets their timers', () => {
		vi.useFakeTimers();
		toast.ok('undoable', { action: { label: 'Undo', run: () => {} } });
		vi.advanceTimersByTime(10_000);
		expect(toast.items).toHaveLength(1);
		toast.dismiss(toast.items[0]!.id);
		vi.advanceTimersByTime(10_000);
		expect(toast.items).toEqual([]);
		vi.useRealTimers();
	});
});

describe('task', () => {
	it('tracks pending and returns the result', async () => {
		let release!: (v: number) => void;
		const t = task(() => new Promise<number>((r) => (release = r)), { success: (n) => `got ${n}` });
		const run = t();
		expect(t.pending).toBe(true);
		release(7);
		expect(await run).toBe(7);
		expect(t.pending).toBe(false);
		expect(toast.items.at(-1)?.text).toBe('got 7');
	});

	it('toasts errors and resolves undefined instead of throwing', async () => {
		const t = task(async () => {
			throw new Error('bad');
		});
		expect(await t()).toBeUndefined();
		expect(t.error).toBeInstanceOf(Error);
		expect(toast.items.at(-1)).toMatchObject({ kind: 'error', text: 'bad' });
	});

	it('stays quiet when asked to', async () => {
		const seen: unknown[] = [];
		const t = task(async () => { throw new Error('x'); }, { toastErrors: false, onerror: (e) => seen.push(e) });
		await t();
		expect(toast.items).toEqual([]);
		expect(seen).toHaveLength(1);
	});
});

describe('query', () => {
	function controlledQuery(options?: QueryOptions) {
		const reads: { resolve: (value: string) => void; reject: (error: Error) => void }[] = [];
		const r = withRoot(() => query(() => new Promise<string>((resolve, reject) => {
			reads.push({ resolve, reject });
		}), options));
		flushSync();
		return { q: r.value, reads, destroy: r.destroy };
	}

	it('loads on creation, exposes pending/loaded/data and reloads', async () => {
		let n = 0;
		const r = withRoot(() => query(async () => ++n));
		try {
			const q = r.value;
			flushSync();
			expect(q.pending).toBe(true);
			expect(q.loaded).toBe(false);
			await vi.waitFor(() => expect(q.loaded).toBe(true));
			expect(q.data).toBe(1);
			expect(q.pending).toBe(false);
			expect(await q.reload()).toBe(2);
			expect(q.data).toBe(2);
		} finally {
			r.destroy();
		}
	});

	it('keeps errors inline unless asked to toast, and keeps the last data', async () => {
		let fail = false;
		const r = withRoot(() => query(async () => { if (fail) throw new Error('nope'); return 'ok'; }));
		try {
			const q = r.value;
			flushSync();
			await vi.waitFor(() => expect(q.data).toBe('ok'));
			fail = true;
			await q.reload();
			expect((q.error as Error).message).toBe('nope');
			expect(q.data).toBe('ok');
			expect(toast.items).toEqual([]);
			q.set('saved');
			expect(q.error).toBeNull();
			expect(q.data).toBe('saved');
		} finally {
			r.destroy();
		}
	});

	it('drops a stale response when a newer load started', async () => {
		const { q, reads, destroy } = controlledQuery();
		try {
			const second = q.reload();
			reads[0]!.resolve('old');
			await Promise.resolve();
			expect(q.data).toBeUndefined();
			expect(q.pending).toBe(true);
			reads[1]!.resolve('new');
			expect(await second).toBe('new');
			expect(q.data).toBe('new');
		} finally {
			destroy();
		}
	});

	it('stops showing pending when the latest load finishes first', async () => {
		const { q, reads, destroy } = controlledQuery();
		try {
			const second = q.reload();
			reads[1]!.resolve('new');
			expect(await second).toBe('new');
			expect(q.pending).toBe(false);
			reads[0]!.resolve('old');
			await Promise.resolve();
			expect(q.data).toBe('new');
		} finally {
			destroy();
		}
	});

	it('keeps a saved value when an earlier reload resolves', async () => {
		const { q, reads, destroy } = controlledQuery();
		try {
			reads[0]!.resolve('initial');
			await Promise.resolve();
			const refresh = q.reload();
			q.set('saved');
			reads[1]!.resolve('old');
			expect(await refresh).toBeUndefined();
			expect(q.data).toBe('saved');
		} finally {
			destroy();
		}
	});

	it('set ends pending immediately and ignores a late failure without toasting', async () => {
		const { q, reads, destroy } = controlledQuery({ toastErrors: true });
		try {
			q.set('saved');
			expect(q.pending).toBe(false);
			expect(q.loaded).toBe(true);
			reads[0]!.reject(new Error('late'));
			await Promise.resolve();
			expect(q.error).toBeNull();
			expect(toast.items).toEqual([]);
		} finally {
			destroy();
		}
	});

	it('resumes polling after set supersedes a load and stays stopped while disabled', async () => {
		vi.useFakeTimers();
		const state = reactive({ enabled: true });
		const { q, reads, destroy } = controlledQuery({ every: 1000, enabled: () => state.enabled });
		try {
			q.set('saved');
			await vi.advanceTimersByTimeAsync(1000);
			expect(reads).toHaveLength(2);
			expect(q.pending).toBe(true);
			state.enabled = false;
			flushSync();
			expect(q.pending).toBe(false);
			q.set('offline');
			reads[0]!.resolve('stale');
			reads[1]!.resolve('also stale');
			await vi.advanceTimersByTimeAsync(2000);
			expect(reads).toHaveLength(2);
			expect(q.data).toBe('offline');
		} finally {
			destroy();
			vi.useRealTimers();
		}
	});

	it('polls with every and stops when destroyed', async () => {
		vi.useFakeTimers();
		let n = 0;
		const r = withRoot(() => query(async () => ++n, { every: 1000 }));
		try {
			flushSync();
			await vi.advanceTimersByTimeAsync(10);
			expect(r.value.data).toBe(1);
			await vi.advanceTimersByTimeAsync(1000);
			expect(r.value.data).toBe(2);
			r.destroy();
			await vi.advanceTimersByTimeAsync(3000);
			expect(n).toBe(2);
		} finally {
			r.destroy();
			vi.useRealTimers();
		}
	});
});

describe('draft', () => {
	it('derives dirty from a snapshot and commit clears it', () => {
		const r = withRoot(() => {
			const form = reactive({ name: 'a', tags: ['x'] });
			const d = draft(() => form, { guard: false });
			return { form, d };
		});
		try {
			const { form, d } = r.value;
			expect(d.dirty).toBe(false);
			form.tags.push('y');
			flushSync();
			expect(d.dirty).toBe(true);
			d.commit();
			flushSync();
			expect(d.dirty).toBe(false);
			expect(d.saved).toEqual({ name: 'a', tags: ['x', 'y'] });
			form.name = 'b';
			flushSync();
			expect(d.dirty).toBe(true);
		} finally {
			r.destroy();
		}
	});

	it('warns before unload only while dirty', () => {
		const r = withRoot(() => {
			const form = reactive({ name: 'a' });
			return { form, d: draft(() => form) };
		});
		try {
			const fire = () => {
				const e = new Event('beforeunload', { cancelable: true });
				window.dispatchEvent(e);
				return e.defaultPrevented;
			};
			flushSync();
			expect(fire()).toBe(false);
			r.value.form.name = 'b';
			flushSync();
			expect(fire()).toBe(true);
			r.value.d.commit();
			flushSync();
			expect(fire()).toBe(false);
		} finally {
			r.destroy();
		}
	});
});

describe('dialogs', () => {
	it('preserves FIFO when a resolved request immediately opens another', async () => {
		const first = confirm('first');
		const third = first.then(() => confirm('third'));
		const second = prompt('second');
		await dialogs.accept();
		expect(dialogs.current?.options.title).toBe('second');
		await dialogs.accept('answer');
		expect(dialogs.current?.options.title).toBe('third');
		dialogs.dismiss();
		await expect(Promise.all([first, second, third])).resolves.toEqual([true, 'answer', false]);
	});

	it('resolves confirm true on accept and false on dismiss', async () => {
		const yes = confirm('Delete it?');
		expect(dialogs.current?.options.title).toBe('Delete it?');
		await dialogs.accept();
		expect(await yes).toBe(true);
		const no = confirm({ title: 'Again?' });
		dialogs.dismiss();
		expect(await no).toBe(false);
	});

	it('queues requests one after the other', async () => {
		const a = confirm('first');
		const b = prompt({ title: 'second', value: 'x' });
		expect(dialogs.current?.options.title).toBe('first');
		await dialogs.accept();
		await a;
		await Promise.resolve();
		expect(dialogs.current?.options.title).toBe('second');
		await dialogs.accept('typed');
		expect(await b).toBe('typed');
		expect(dialogs.current).toBeNull();
	});

	it('runs the action and stays open with the error when it fails', async () => {
		let fail = true;
		const r = confirm({ title: 'Go', action: async () => { if (fail) throw new Error('server said no'); } });
		await dialogs.accept();
		expect(dialogs.current).not.toBeNull();
		expect(dialogs.error).toBe('server said no');
		fail = false;
		await dialogs.accept();
		expect(await r).toBe(true);
	});

	it('resolves prompt null on dismiss', async () => {
		const p = prompt('Name?');
		dialogs.dismiss();
		expect(await p).toBeNull();
	});
});

describe('icons', () => {
	it('registers extra icons', () => {
		registerIcons({ 'my-thing': 'M0 0h1' });
		expect(iconNames()).toContain('my-thing');
		expect(iconNames()).toContain('plus');
	});
});

describe('dates', () => {
	it('validates calendar dates', () => {
		expect(isDate('2024-02-29')).toBe(true);
		expect(isDate('2025-02-29')).toBe(false);
		expect(isDate('2025-1-01')).toBe(false);
		expect(isDate(null)).toBe(false);
	});

	it('adds days across months and months with a clamped day', () => {
		expect(addDays('2026-03-28', 3)).toBe('2026-03-31');
		expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
		expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
		expect(addMonths('2024-03-31', -1)).toBe('2024-02-29');
		expect(addMonths('2026-05-15', -12)).toBe('2025-05-15');
	});

	it('clamps into a range', () => {
		expect(clampDate('2026-01-01', '2026-02-01')).toBe('2026-02-01');
		expect(clampDate('2026-03-01', null, '2026-02-01')).toBe('2026-02-01');
		expect(clampDate('2026-01-15', '2026-01-01', '2026-02-01')).toBe('2026-01-15');
	});

	it('lays out six weeks from the configured week start', () => {
		const mon = monthGrid('2026-10-27', 1);
		expect(mon).toHaveLength(42);
		expect(mon[0]).toBe('2026-09-28');
		expect(monthGrid('2026-02-10', 0)[0]).toBe('2026-02-01');
		expect(weekdayNames(1, 'en-GB')[0]).toBe('Mon');
		expect(weekdayNames(0, 'en-GB')[6]).toBe('Sat');
	});
});

describe('placeBox', () => {
	const view = { width: 1000, height: 800 };
	const panel = { width: 200, height: 300 };

	it('opens below the anchor, start-aligned, when there is room', () => {
		expect(placeBox({ left: 100, top: 100, width: 80, height: 30 }, panel, view)).toEqual({ left: 100, top: 134, side: 'bottom', room: 658 });
	});

	it('flips above when below is too short and above fits', () => {
		const p = placeBox({ left: 100, top: 600, width: 80, height: 30 }, panel, view);
		expect(p.side).toBe('top');
		expect(p.top).toBe(600 - 4 - 300);
	});

	it('stays on the roomier side when neither fits, and reports the room to cap height', () => {
		const tall = { width: 200, height: 700 };
		const p = placeBox({ left: 100, top: 300, width: 80, height: 30 }, tall, view);
		expect(p.side).toBe('bottom');
		expect(p.room).toBe(800 - 330 - 4 - 8);
		expect(placeBox({ left: 100, top: 500, width: 80, height: 30 }, tall, view)).toMatchObject({ side: 'top', top: 8, room: 488 });
	});

	it('end-aligns to the anchor and clamps into the viewport', () => {
		expect(placeBox({ left: 700, top: 100, width: 100, height: 30 }, panel, view, { align: 'end' }).left).toBe(600);
		expect(placeBox({ left: 900, top: 100, width: 50, height: 30 }, panel, view).left).toBe(1000 - 200 - 8);
		expect(placeBox({ left: -40, top: 100, width: 50, height: 30 }, panel, view).left).toBe(8);
	});

	it('covers the anchor: top edges meet below, bottom edges meet when flipped', () => {
		expect(placeBox({ left: 100, top: 100, width: 80, height: 40 }, panel, view, { cover: true })).toMatchObject({ top: 100, side: 'bottom', room: 692 });
		expect(placeBox({ left: 100, top: 600, width: 80, height: 40 }, panel, view, { cover: true })).toMatchObject({ top: 340, side: 'top' });
	});

	it('treats a point as a zero-size anchor', () => {
		expect(placeBox({ left: 50, top: 50, width: 0, height: 0 }, panel, view, { gap: 0 })).toMatchObject({ left: 50, top: 50, side: 'bottom' });
	});
});

describe('ListCursor', () => {
	const key = (k: string) => new KeyboardEvent('keydown', { key: k, cancelable: true });

	it('clamps by default and wraps with loop', () => {
		let n = 3;
		const clamped = new ListCursor(() => n);
		clamped.move(-1);
		expect(clamped.active).toBe(0);
		clamped.move(5);
		expect(clamped.active).toBe(2);
		const looped = new ListCursor(() => n, { loop: true });
		looped.move(-1);
		expect(looped.active).toBe(2);
		looped.move(1);
		expect(looped.active).toBe(0);
		n = 0;
		expect(looped.index).toBe(-1);
	});

	it('handles arrows and Enter, and leaves Home/End to the input unless asked', () => {
		const picked: number[] = [];
		const c = new ListCursor(() => 4);
		const down = key('ArrowDown');
		expect(c.keydown(down, (i) => picked.push(i))).toBe(true);
		expect(down.defaultPrevented).toBe(true);
		c.keydown(key('Enter'), (i) => picked.push(i));
		expect(picked).toEqual([1]);
		expect(c.keydown(key('End'), () => {})).toBe(false);
		const withEnds = new ListCursor(() => 4, { homeEnd: true });
		withEnds.keydown(key('End'), () => {});
		expect(withEnds.active).toBe(3);
		expect(c.keydown(key('a'), () => {})).toBe(false);
	});

	it('keeps index inside a list that shrank', () => {
		let n = 5;
		const c = new ListCursor(() => n);
		c.to(4);
		n = 2;
		expect(c.index).toBe(1);
	});
});

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = window) => {
	const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(e);
	return e;
};

describe('keys', () => {
	it('parses modifiers and aliases', () => {
		expect(parseKeys('mod+shift+Z')).toEqual({ key: 'z', mod: true, ctrl: false, meta: false, alt: false, shift: true });
		expect(parseKeys('esc').key).toBe('escape');
		expect(parseKeys('space').key).toBe(' ');
	});

	it('reads mod as ⌘ on a Mac and Ctrl elsewhere', () => {
		const cmdK = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
		const ctrlK = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
		expect(matchKeys(cmdK, 'mod+k', true)).toBe(true);
		expect(matchKeys(ctrlK, 'mod+k', true)).toBe(false);
		expect(matchKeys(ctrlK, 'mod+k', false)).toBe(true);
		expect(matchKeys(cmdK, 'mod+k', false)).toBe(false);
	});

	it('needs the exact modifiers, except shift on a symbol', () => {
		expect(matchKeys(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }), 'k', false)).toBe(false);
		expect(matchKeys(new KeyboardEvent('keydown', { key: 'K', shiftKey: true }), 'k', false)).toBe(false);
		expect(matchKeys(new KeyboardEvent('keydown', { key: '?', shiftKey: true }), '?', false)).toBe(true);
		expect(matchKeys(new KeyboardEvent('keydown', { key: 'Z', shiftKey: true, metaKey: true }), 'mod+shift+z', true)).toBe(true);
	});

	it('falls back to the physical key when alt changes the character', () => {
		expect(matchKeys(new KeyboardEvent('keydown', { key: '˚', code: 'KeyK', altKey: true }), 'alt+k', true)).toBe(true);
	});

	it('formats for the platform', () => {
		expect(formatKeys('mod+k', true)).toBe('⌘K');
		expect(formatKeys('mod+shift+z', true)).toBe('⇧⌘Z');
		expect(formatKeys('mod+k', false)).toBe('Ctrl+K');
		expect(formatKeys('esc', false)).toBe('Esc');
		expect(formatKeys('?', false)).toBe('?');
		expect(spokenKeys('mod+k', true)).toBe('Command K');
		expect(spokenKeys('mod+shift+z', false)).toBe('Shift Control Z');
		expect(spokenKeys('esc', false)).toBe('Escape');
	});
});

describe('shortcuts', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('runs the matching handler and prevents the default', () => {
		const next = vi.fn();
		const root = withRoot(() => shortcuts({ j: next }));
		flushSync();
		const e = press('j');
		expect(next).toHaveBeenCalledOnce();
		expect(e.defaultPrevented).toBe(true);
		root.destroy();
		press('j');
		expect(next).toHaveBeenCalledOnce();
	});

	it('lets a handler decline by returning false', () => {
		const root = withRoot(() => shortcuts({ j: () => false }));
		flushSync();
		expect(press('j').defaultPrevented).toBe(false);
		root.destroy();
	});

	it('keeps plain keys out of fields and dialogs, but not modified ones', () => {
		const plain = vi.fn();
		const save = vi.fn();
		const root = withRoot(() => shortcuts({ j: plain, 'ctrl+s': save }));
		flushSync();
		document.body.innerHTML = '<input id="f" /><div role="dialog"><button id="b">x</button></div><div contenteditable="true" id="c"></div>';
		for (const id of ['f', 'b', 'c']) press('j', {}, document.getElementById(id)!);
		expect(plain).not.toHaveBeenCalled();
		press('s', { ctrlKey: true }, document.getElementById('f')!);
		expect(save).toHaveBeenCalledOnce();
		root.destroy();
	});

	it('skips events another handler already took, and pauses while disabled', () => {
		const run = vi.fn();
		const on = reactive({ value: true });
		const root = withRoot(() => shortcuts({ j: run }, { enabled: () => on.value }));
		flushSync();
		const taken = new KeyboardEvent('keydown', { key: 'j', cancelable: true });
		taken.preventDefault();
		window.dispatchEvent(taken);
		expect(run).not.toHaveBeenCalled();
		on.value = false;
		flushSync();
		press('j');
		expect(run).not.toHaveBeenCalled();
		on.value = true;
		flushSync();
		press('j');
		expect(run).toHaveBeenCalledOnce();
		root.destroy();
	});
});

describe('toast actions', () => {
	it('keeps an action, runs it once and toasts a failure', async () => {
		const run = vi.fn().mockRejectedValue(new Error('undo failed'));
		const id = toast.info('Archived', { action: { label: 'Undo', run } });
		expect(toast.items.at(-1)?.action?.label).toBe('Undo');
		toast.act(id);
		toast.act(id);
		expect(run).toHaveBeenCalledOnce();
		await Promise.resolve();
		await Promise.resolve();
		expect(toast.items.map((t) => [t.kind, t.text])).toEqual([['error', 'undo failed']]);
	});

	it('still takes a duration as a number', () => {
		vi.useFakeTimers();
		toast.push('info', 'brief', 100);
		vi.advanceTimersByTime(150);
		expect(toast.items).toEqual([]);
		vi.useRealTimers();
	});
});

describe('copy', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
	});

	it('writes the text, toasts and reports it as copied for a moment', async () => {
		vi.useFakeTimers();
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });
		expect(await copy('abc', { toast: 'Link copied' })).toBe(true);
		expect(writeText).toHaveBeenCalledWith('abc');
		expect(toast.items.at(-1)?.text).toBe('Link copied');
		expect(copied('abc')).toBe(true);
		expect(copied('xyz')).toBe(false);
		expect(copied()).toBe(true);
		vi.advanceTimersByTime(1600);
		expect(copied('abc')).toBe(false);
	});

	it('falls back to a selection copy, and toasts when both fail', async () => {
		vi.stubGlobal('navigator', {});
		const exec = vi.fn().mockReturnValue(true);
		document.execCommand = exec;
		expect(await copy('fallback', { toast: false })).toBe(true);
		expect(exec).toHaveBeenCalledWith('copy');
		expect(toast.items).toEqual([]);
		exec.mockReturnValue(false);
		expect(await copy('nope')).toBe(false);
		expect(toast.items.at(-1)?.kind).toBe('error');
	});
});
