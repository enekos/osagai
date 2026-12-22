<script lang="ts">
	import { flushSync } from 'svelte';
	import Button from '../actions/Button.svelte';
	import Icon from '../display/Icon.svelte';
	import { anchor } from '../../actions/anchor.js';
	import { getField } from '../../context/field.js';
	import { addDays, addMonths, clampDate, formatDate, isDate, isDateTime, monthGrid, monthTitle, timesOfDay, today, weekday, weekdayNames } from '../../utils/dates.js';

	const uid = $props.id();

	let {
		value = $bindable(null),
		min,
		max,
		placeholder = 'Pick a date',
		size = 'md',
		label,
		locale,
		format,
		time = false,
		step = 30,
		labels = {},
		weekStart = 1,
		clearable = false,
		disabled = false,
		name,
		id,
		onchange,
		class: className = ''
	}: {
		value?: string | null;
		min?: string;
		max?: string;
		placeholder?: string;
		size?: 'md' | 'sm';
		label?: string;
		locale?: string;
		format?: Intl.DateTimeFormatOptions;
		/** Pick a time as well: `value`, `min` and `max` become `YYYY-MM-DDTHH:MM`. */
		time?: boolean;
		/** Minutes between the times on offer. */
		step?: number;
		labels?: { today?: string; clear?: string; previous?: string; next?: string; time?: string };
		weekStart?: number;
		clearable?: boolean;
		disabled?: boolean;
		name?: string;
		id?: string;
		onchange?: (value: string | null) => void;
		class?: string;
	} = $props();

	const field = getField();
	const titleId = `o-dp-${uid}-title`;
	let trigger: HTMLButtonElement | undefined = $state();
	let panel: HTMLDivElement | undefined = $state();
	let open = $state(false);
	let times: HTMLDivElement | undefined = $state();
	let view = $state(today());
	let forward = $state(true);
	let moving = false;

	const words = $derived({ today: 'Today', clear: 'Clear', previous: 'Previous month', next: 'Next month', time: 'Time', ...labels });
	const valid = $derived(value && (time ? isDateTime(value) : isDate(value)) ? value : null);
	const chosen = $derived(valid?.slice(0, 10) ?? null);
	const clock = $derived(time ? (valid?.slice(11) ?? null) : null);
	const minDay = $derived(min?.slice(0, 10));
	const maxDay = $derived(max?.slice(0, 10));
	const shown = $derived(format ?? (time ? { weekday: 'short', day: 'numeric', month: 'long' } : { dateStyle: 'medium' }) as Intl.DateTimeFormatOptions);
	const now = $derived(today());
	const days = $derived(monthGrid(view, weekStart));
	const month = $derived(view.slice(0, 7));
	const heads = $derived(weekdayNames(weekStart, locale, 'narrow'));
	const fullHeads = $derived(weekdayNames(weekStart, locale, 'long'));
	const title = $derived(monthTitle(view, locale));
	const todayAllowed = $derived(clampDate(now, minDay, maxDay) === now);
	const slots = $derived(time ? slotsFor(chosen ?? view, clock) : []);
	const slotStop = $derived(clock ?? slots[0]);

	const outOfRange = (d: string) => (!!minDay && d < minDay) || (!!maxDay && d > maxDay);

	/** The times allowed on a day, with the current one kept even when it falls between steps. */
	function slotsFor(day: string, keep: string | null): string[] {
		const fits = (t: string) => clampDate(`${day}T${t}`, min, max) === `${day}T${t}`;
		const list = timesOfDay(step).filter(fits);
		if (keep && !list.includes(keep) && fits(keep)) list.push(keep);
		if (list.length === 0) list.push(clampDate(`${day}T12:00`, min, max).slice(11));
		return list.sort();
	}

	function focusView() {
		moving = true; // the day that had the focus may leave with its month
		flushSync();
		panel?.querySelector<HTMLButtonElement>(`[data-date="${view}"]`)?.focus({ preventScroll: true });
		moving = false;
	}
	function centreTime() {
		const on = times?.querySelector<HTMLElement>('[tabindex="0"]');
		if (times && on) times.scrollTop = on.offsetTop - (times.clientHeight - on.offsetHeight) / 2;
	}

	function show() {
		if (disabled || open) return;
		view = clampDate(chosen ?? now, minDay, maxDay);
		open = true;
		focusView();
		centreTime();
	}
	function close(refocus = false) {
		open = false;
		if (refocus) trigger?.focus();
	}
	function commit(next: string | null) {
		value = next;
		onchange?.(next);
	}
	function pick(d: string | null) {
		if (d && outOfRange(d)) return;
		if (!d || !time) {
			close(true);
			commit(d);
			return;
		}
		const wanted = clock ?? '12:00';
		const list = slotsFor(d, clock);
		forward = d > view;
		view = d;
		commit(`${d}T${list.includes(wanted) ? wanted : (list.find((t) => t > wanted) ?? list[list.length - 1])}`);
		focusView();
		centreTime();
	}
	function pickTime(t: string) {
		commit(`${chosen ?? view}T${t}`);
		close(true);
	}
	function go(next: string, focus = true) {
		const to = clampDate(next, minDay, maxDay);
		forward = to > view;
		view = to;
		if (focus) focusView();
	}
	function ontimekey(e: KeyboardEvent) {
		const all = [...(times?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
		const at = all.indexOf(e.target as HTMLButtonElement);
		const to: Partial<Record<string, number>> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 };
		const next = to[e.key];
		if (at < 0 || next === undefined) return;
		e.preventDefault();
		all[Math.max(0, Math.min(all.length - 1, next))]?.focus();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			e.stopPropagation();
			close(true);
			return;
		}
		if (!(e.target as HTMLElement).dataset.date) return;
		const lead = (weekday(view) - weekStart + 7) % 7;
		const moves: Partial<Record<string, () => string>> = {
			ArrowLeft: () => addDays(view, -1),
			ArrowRight: () => addDays(view, 1),
			ArrowUp: () => addDays(view, -7),
			ArrowDown: () => addDays(view, 7),
			Home: () => addDays(view, -lead),
			End: () => addDays(view, 6 - lead),
			PageUp: () => addMonths(view, e.shiftKey ? -12 : -1),
			PageDown: () => addMonths(view, e.shiftKey ? 12 : 1)
		};
		const move = moves[e.key];
		if (!move) return;
		e.preventDefault();
		go(move());
	}
	function onfocusout(e: FocusEvent) {
		if (moving) return;
		const to = e.relatedTarget as Node | null;
		if (to && (panel?.contains(to) || trigger?.contains(to))) return;
		close(); // also when focus leaves the document (relatedTarget null)
	}
</script>

<span class="o-dp {className}">
	<!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
	<button
		bind:this={trigger}
		type="button"
		id={id ?? field?.id}
		class="o-control o-dp-trigger o-{size}"
		class:o-dp-empty={!chosen}
		{disabled}
		aria-label={label}
		aria-describedby={field?.describedBy}
		aria-invalid={field?.invalid || undefined}
		data-invalid={field?.invalid || undefined}
		aria-haspopup="dialog"
		aria-expanded={open}
		onclick={() => (open ? close() : show())}
		onkeydown={(e) => {
			if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
				e.preventDefault();
				show();
			}
		}}>
		<span class="o-dp-icon" aria-hidden="true"><Icon name="calendar" size={16} /></span>
		<span class="o-dp-text">{chosen ? formatDate(chosen, shown, locale) : placeholder}</span>
		{#if clock}<span class="o-dp-clock">{clock}</span>{/if}
	</button>
	{#if name}<input type="hidden" {name} value={valid ?? ''} {disabled} />{/if}
	{#if open}
		<div
			bind:this={panel}
			class="o-dp-pop"
			class:o-dp-timed={time}
			role="dialog"
			aria-modal="false"
			aria-labelledby={titleId}
			tabindex="-1"
			{onkeydown}
			{onfocusout}
			use:anchor={{ to: trigger, align: 'start', onoutside: () => close() }}>
			<div class="o-dp-cal">
				<div class="o-dp-head">
					<span class="o-dp-title" id={titleId} aria-live="polite"><strong>{title.month}</strong> {title.year}</span>
					<Button variant="ghost" size="sm" icon="chevron-left" label={words.previous} disabled={!!minDay && addMonths(view, -1).slice(0, 7) < minDay.slice(0, 7)} onclick={() => go(addMonths(view, -1), false)} />
					<Button variant="ghost" size="sm" icon="chevron" label={words.next} disabled={!!maxDay && addMonths(view, 1).slice(0, 7) > maxDay.slice(0, 7)} onclick={() => go(addMonths(view, 1), false)} />
				</div>
				<table class="o-dp-grid" role="grid" aria-labelledby={titleId}>
					<thead>
						<tr>
							{#each heads as h, i (i)}<th scope="col" abbr={fullHeads[i]}>{h}</th>{/each}
						</tr>
					</thead>
					{#key month}
						<tbody class:o-dp-back={!forward}>
							{#each { length: 6 } as _, row (row)}
								<tr>
									{#each days.slice(row * 7, row * 7 + 7) as d (d)}
										<td role="gridcell">
											<button
												type="button"
												class="o-dp-day"
												class:o-dp-other={d.slice(0, 7) !== month}
												class:o-dp-today={d === now}
												class:o-dp-chosen={d === chosen}
												data-date={d}
												tabindex={d === view ? 0 : -1}
												disabled={outOfRange(d)}
												aria-label={formatDate(d, { dateStyle: 'full' }, locale)}
												aria-pressed={d === chosen}
												aria-current={d === now ? 'date' : undefined}
												onclick={() => pick(d)}>{+d.slice(8)}</button>
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					{/key}
				</table>
			</div>
			{#if time}
				<div class="o-dp-side">
					<div bind:this={times} class="o-dp-times" role="listbox" aria-label={words.time} tabindex="-1" onkeydown={ontimekey}>
						{#each slots as t (t)}
							<button type="button" role="option" class="o-dp-time" class:o-dp-chosen={t === clock} aria-selected={t === clock} tabindex={t === slotStop ? 0 : -1} data-time={t} onclick={() => pickTime(t)}>{t}</button>
						{/each}
					</div>
				</div>
			{/if}
			{#if (todayAllowed && !time) || (clearable && chosen)}
				<div class="o-dp-foot">
					{#if todayAllowed && !time}<Button variant="ghost" size="sm" onclick={() => pick(now)}>{words.today}</Button>{/if}
					{#if clearable && chosen}<Button variant="ghost" size="sm" onclick={() => pick(null)}>{words.clear}</Button>{/if}
				</div>
			{/if}
		</div>
	{/if}
</span>

<style>
	.o-dp { position: relative; display: block; min-width: 0; }
	.o-control {
		display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px; text-align: left; cursor: pointer;
		border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius);
		background: var(--o-surface); color: var(--o-text); outline: none; min-height: var(--o-control-h); font: inherit;
	}
	.o-control:focus-visible, .o-control[aria-expanded="true"] { border-color: var(--o-accent); box-shadow: inset 0 0 0 1px var(--o-accent); }
	.o-control:disabled { background: var(--o-surface-2); border-color: var(--o-border); cursor: default; }
	.o-control[data-invalid="true"] { border-color: var(--o-danger); }
	.o-sm { min-height: var(--o-control-h-sm); padding: 4px 8px; font-size: 13px; }
	.o-dp-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.o-dp-text::first-letter, .o-dp-title::first-letter { text-transform: uppercase; }
	.o-dp-empty .o-dp-text { color: var(--o-text-3); }
	.o-dp-icon { display: inline-flex; color: var(--o-text-3); }
	.o-control[aria-expanded="true"] .o-dp-icon { color: var(--o-accent); }
	.o-dp-clock { padding-left: 10px; border-left: 1px solid var(--o-border); font-variant-numeric: tabular-nums; }
	.o-dp-pop {
		z-index: 70; box-sizing: border-box; width: min(300px, calc(100vw - 16px)); padding: 12px; background: var(--o-surface); color: var(--o-text);
		border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius-lg); box-shadow: var(--o-shadow-lg); outline: none;
		animation: o-dp-in var(--o-duration) var(--o-ease-out);
	}
	.o-dp-timed { display: flex; flex-wrap: wrap; width: min(384px, calc(100vw - 16px)); }
	.o-dp-cal { flex: 1; min-width: 0; }
	.o-dp-head { display: flex; align-items: center; gap: 2px; margin-bottom: 8px; }
	.o-dp-title { display: block; flex: 1; padding-left: 9px; font-size: 15px; color: var(--o-text-3); }
	.o-dp-title strong { font-weight: 600; color: var(--o-text); }
	.o-dp-grid { width: 100%; table-layout: fixed; border-collapse: collapse; }
	.o-dp-grid th { height: 24px; padding: 0; font-size: 11.5px; font-weight: 500; color: var(--o-text-3); text-align: center; text-transform: uppercase; }
	.o-dp-grid tbody { animation: o-dp-next var(--o-duration-slow) var(--o-ease-out); }
	.o-dp-grid tbody.o-dp-back { animation-name: o-dp-prev; }
	.o-dp-grid td { padding: 1px; }
	.o-dp-day, .o-dp-time {
		position: relative; display: block; width: 100%; height: 36px; padding: 0; border: 0; border-radius: var(--o-radius);
		background: transparent; color: var(--o-text); font: inherit; font-size: 14px; font-variant-numeric: tabular-nums; cursor: pointer; outline: none;
		transition: background var(--o-duration-fast), color var(--o-duration-fast);
	}
	.o-dp-day:hover:not(:disabled), .o-dp-time:hover { background: var(--o-accent-soft); color: var(--o-accent-2); }
	.o-dp-day:focus-visible, .o-dp-time:focus-visible { box-shadow: inset 0 0 0 2px var(--o-accent); }
	.o-dp-other { color: var(--o-text-3); }
	.o-dp-today { font-weight: 600; color: var(--o-accent); }
	.o-dp-today::after { content: ''; position: absolute; bottom: 5px; left: calc(50% - 2px); width: 4px; height: 4px; border-radius: 50%; background: currentColor; }
	.o-dp-chosen, .o-dp-chosen:hover:not(:disabled) { background: var(--o-accent); color: var(--o-accent-ink); font-weight: 600; }
	.o-dp-chosen:focus-visible { box-shadow: inset 0 0 0 2px var(--o-accent), inset 0 0 0 3px var(--o-accent-ink); }
	.o-dp-day:disabled { color: var(--o-text-3); opacity: 0.4; cursor: default; }
	/* The list takes its height from the calendar beside it */
	.o-dp-side { position: relative; flex: none; width: 76px; margin: -12px -12px -12px 12px; border-left: 1px solid var(--o-border); }
	.o-dp-times { position: absolute; inset: 0; padding: 8px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; outline: none; }
	.o-dp-times::-webkit-scrollbar { display: none; }
	.o-dp-times { mask-image: linear-gradient(transparent, #000 28px calc(100% - 28px), transparent); }
	.o-dp-foot { display: flex; flex-basis: 100%; justify-content: space-between; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--o-border); }
	.o-dp-timed .o-dp-foot { margin-top: 20px; }
	@keyframes o-dp-in { from { opacity: 0; translate: 0 -4px; } }
	@keyframes o-dp-next { from { opacity: 0; translate: 10px 0; } }
	@keyframes o-dp-prev { from { opacity: 0; translate: -10px 0; } }
</style>
