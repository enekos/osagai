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
		id,
		element = $bindable(),
		onchange,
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

	// undefined = not a number (an intermediate like "-" or "1.")
	const parse = (s: string): number | null | undefined => {
		const t = s.trim();
		if (t === '') return null;
		const n = Number(t);
		return Number.isFinite(n) ? n : undefined;
	};
	const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
	const digits = (n: number) => (String(n).split('.')[1]?.split('e')[0]?.length ?? 0);

	function commit() {
		const n = parse(text);
		if (n !== undefined) value = n === null ? null : clamp(n);
		text = value === null ? '' : String(value);
		if (value !== committed) {
			committed = value ?? null;
			onchange?.(committed);
		}
	}

	function stepBy(delta: number) {
		if (disabled) return;
		const from = value ?? parse(text) ?? null;
		const next = from === null ? clamp(min ?? 0) : clamp(from + delta);
		value = Number(next.toFixed(Math.max(digits(step), digits(min ?? 0))));
		text = String(value);
		committed = value;
		onchange?.(value);
		element?.focus();
	}

	const canDown = $derived(!disabled && !(value !== null && min !== undefined && value <= min));
	const canUp = $derived(!disabled && !(value !== null && max !== undefined && value >= max));

	function oninput(e: Event & { currentTarget: HTMLInputElement }) {
		const n = parse(e.currentTarget.value);
		if (n !== undefined) value = n; // unclamped: commit() clamps, so typing "-5" never fights
	}

	function onkeydown(e: KeyboardEvent) {
		const big = e.shiftKey ? 10 : 1;
		if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (canUp) stepBy(step * big);
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (canDown) stepBy(-step * big);
		} else if (e.key === 'Home' && min !== undefined) {
			e.preventDefault();
			value = min;
			text = String(min);
			committed = min;
			onchange?.(min);
		} else if (e.key === 'End' && max !== undefined) {
			e.preventDefault();
			value = max;
			text = String(max);
			committed = max;
			onchange?.(max);
		} else if (e.key === 'Enter') {
			commit();
		} else if (e.key === 'Escape') {
			text = committed === null ? '' : String(committed);
			value = committed;
		}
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
		inputmode="decimal"
		role="spinbutton"
		autocomplete="off"
		id={id ?? field?.id}
		aria-valuenow={value ?? undefined}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-describedby={field?.describedBy}
		aria-invalid={field?.invalid || undefined}
		{disabled}
		class="o-in"
		{oninput}
		{onkeydown}
		onfocus={() => (focused = true)}
		onblur={() => {
			focused = false;
			commit();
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
