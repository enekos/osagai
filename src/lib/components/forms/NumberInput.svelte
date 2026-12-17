<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Icon from '../display/Icon.svelte';
	import { getField } from '../../context/field.js';

	let {
		value = $bindable(null),
		min,
		max,
		step = 1,
		size = 'md',
		steppers = true,
		disabled = false,
		readonly = false,
		id,
		element = $bindable(),
		onchange,
		oninput: userInput,
		onkeydown: userKeydown,
		onfocus: userFocus,
		onblur: userBlur,
		class: className = '',
		...rest
	}: Omit<HTMLInputAttributes, 'size' | 'value' | 'type' | 'onchange'> & {
		value?: number | null;
		min?: number;
		max?: number;
		step?: number;
		size?: 'md' | 'sm';
		steppers?: boolean;
		disabled?: boolean;
		element?: HTMLInputElement;
		onchange?: (value: number | null) => void;
	} = $props();

	const field = getField();
	let text = $state(value === null ? '' : String(value));
	let focused = $state(false);
	let committed: number | null = value ?? null;

	// While focused the typist owns the text; otherwise it mirrors the value.
	$effect(() => {
		if (!focused) text = value === null ? '' : String(value);
	});

	const DECIMAL = /^-?(\d+\.?\d*|\.\d+)$/;

	// Strict decimal only: Number() would also take "0x10" and "1e5". A lone comma
	// is the decimal separator (eu/es keyboards, the iOS decimal keypad); next to
	// a dot or another comma it is ambiguous. Returns null for empty input and
	// undefined for intermediate input such as "-" or "1.".
	const parse = (s: string): number | null | undefined => {
		let t = s.trim();
		if (t === '') return null;
		if (t.includes(',')) {
			if (t.includes('.') || t.indexOf(',') !== t.lastIndexOf(',')) return undefined;
			t = t.replace(',', '.');
		}
		if (!DECIMAL.test(t)) return undefined;
		const n = Number(t);
		return Number.isFinite(n) ? n : undefined;
	};
	const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
	const digits = (n: number) => (String(n).split('.')[1]?.split('e')[0]?.length ?? 0);
	const precision = $derived(Math.max(digits(step), digits(min ?? 0), digits(max ?? 0)));
	const frozen = $derived(disabled || readonly);

	function commit() {
		const n = parse(text);
		const lastValid = n === undefined ? value : n;
		value = lastValid === null ? null : clamp(lastValid);
		text = value === null ? '' : String(value);
		if (value !== committed) {
			committed = value ?? null;
			onchange?.(committed);
		}
	}

	function stepBy(delta: number) {
		if (frozen) return;
		const from = value ?? parse(text) ?? null;
		const raw = from === null ? (min ?? 0) : from + delta;
		value = clamp(Number(raw.toFixed(precision))); // round first, then clamp: rounding must never push past a bound
		text = String(value);
		if (value !== committed) {
			committed = value;
			onchange?.(value);
		}
		element?.focus();
	}

	const canDown = $derived(!frozen && !(value !== null && min !== undefined && value <= min));
	const canUp = $derived(!frozen && !(value !== null && max !== undefined && value >= max));

	function oninput(e: Event & { currentTarget: HTMLInputElement }) {
		const n = parse(e.currentTarget.value);
		if (n !== undefined) value = n; // unclamped while typing; commit() clamps on blur or Enter
		userInput?.(e);
	}

	function onkeydown(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		const big = e.shiftKey ? 10 : 1;
		if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (canUp) stepBy(step * big);
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (canDown) stepBy(-step * big);
		} else if (e.key === 'Enter') {
			commit();
		} else if (e.key === 'Escape') {
			value = committed;
			text = committed === null ? '' : String(committed);
		}
		userKeydown?.(e);
	}
</script>

<div class="o-num o-{size} {className}" class:o-invalid={field?.invalid} class:o-off={disabled}>
	{#if steppers}
		<button type="button" class="o-step" tabindex="-1" aria-hidden="true" disabled={!canDown} onmousedown={(e) => e.preventDefault()} onclick={() => stepBy(-step)}><Icon name="minus" size={13} /></button>
	{/if}
	<input
		bind:this={element}
		bind:value={text}
		{...rest}
		type="text"
		inputmode={min !== undefined && min >= 0 ? 'decimal' : 'text'}
		role="spinbutton"
		autocomplete="off"
		id={id ?? field?.id}
		aria-valuenow={value ?? undefined}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-describedby={field?.describedBy}
		aria-invalid={field?.invalid || undefined}
		{disabled}
		{readonly}
		class="o-in"
		{oninput}
		{onkeydown}
		onfocus={(e) => {
			committed = value;
			focused = true;
			userFocus?.(e);
		}}
		onblur={(e) => {
			focused = false;
			commit();
			userBlur?.(e);
		}} />
	{#if steppers}
		<button type="button" class="o-step" tabindex="-1" aria-hidden="true" disabled={!canUp} onmousedown={(e) => e.preventDefault()} onclick={() => stepBy(step)}><Icon name="plus" size={13} /></button>
	{/if}
</div>

<style>
	.o-num {
		display: flex; width: 100%; border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius);
		background: var(--o-surface); min-height: var(--o-control-h);
	}
	.o-num:focus-within { border-color: var(--o-accent); box-shadow: inset 0 0 0 1px var(--o-accent); }
	.o-invalid { border-color: var(--o-danger); }
	.o-off { background: var(--o-surface-2); border-color: var(--o-border); }
	.o-in {
		flex: 1; min-width: 0; border: 0; background: none; color: var(--o-text); font: inherit;
		font-variant-numeric: tabular-nums; padding: 7px 10px; outline: none;
	}
	.o-in::placeholder { color: var(--o-text-3); }
	.o-in:disabled { color: var(--o-text-3); }
	.o-step {
		display: grid; place-items: center; border: 0; background: transparent; color: var(--o-text-2);
		padding-inline: 8px; cursor: pointer;
	}
	.o-step:first-child { border-right: var(--o-line) solid var(--o-border); border-radius: var(--o-radius) 0 0 var(--o-radius); }
	.o-step:last-child { border-left: var(--o-line) solid var(--o-border); border-radius: 0 var(--o-radius) var(--o-radius) 0; }
	.o-step:hover:not(:disabled) { color: var(--o-text); background: var(--o-surface-2); }
	.o-step:disabled { opacity: 0.4; cursor: default; }
	.o-step:focus-visible { outline: none; color: var(--o-text); box-shadow: inset 0 0 0 1px var(--o-accent); }
	.o-sm { min-height: var(--o-control-h-sm); }
	.o-sm .o-in { padding: 4px 8px; font-size: 13px; }
</style>
