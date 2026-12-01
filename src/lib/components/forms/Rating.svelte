<script lang="ts">
	import { roving } from '../../actions/roving.js';

	let {
		value = $bindable(null),
		max = 5,
		label = 'Rating',
		readonly = false,
		size = 'md',
		onchange
	}: {
		value?: number | null;
		max?: number;
		label?: string;
		readonly?: boolean;
		size?: 'md' | 'sm';
		onchange?: (value: number | null) => void;
	} = $props();

	let hover = $state(0);
	const current = $derived(typeof value === 'number' ? Math.round(value) : 0);
	const stars = $derived(Array.from({ length: max }, (_, i) => i + 1));
	const tabStop = $derived(current >= 1 && current <= max ? current : 1);
	const lit = $derived(hover || current);

	// Arrows and Enter pick; only a real pointer click on the checked star clears it.
	function pick(n: number, pointer: boolean) {
		const next = pointer && current === n ? null : n;
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function onkeydown(e: KeyboardEvent) {
		if ((e.key !== 'Delete' && e.key !== 'Backspace') || current === 0) return;
		e.preventDefault();
		value = null;
		onchange?.(null);
	}
</script>

{#if readonly}
	<span class="o-rating o-{size}" role="img" aria-label="{label}: {current} of {max} stars">
		{#each stars as n (n)}<span class="o-star" class:o-on={current >= n} aria-hidden="true">★</span>{/each}
	</span>
{:else}
	<span class="o-rating o-{size}" role="radiogroup" aria-label={label} tabindex="-1" onmouseleave={() => (hover = 0)} {onkeydown} use:roving={{ selector: '[role="radio"]', activate: true }}>
		{#each stars as n (n)}
			<button
				type="button"
				class="o-star"
				class:o-on={lit >= n}
				role="radio"
				aria-checked={current === n}
				aria-label="{n} star{n === 1 ? '' : 's'}"
				tabindex={n === tabStop ? 0 : -1}
				onmouseenter={() => (hover = n)}
				onclick={(e) => pick(n, e.detail > 0)}>★</button>
		{/each}
	</span>
{/if}

<style>
	.o-rating { display: inline-flex; gap: 2px; line-height: 1; }
	.o-star { padding: 0 1px; border: none; background: none; font-size: 18px; color: var(--o-border-strong); opacity: 0.5; cursor: default; }
	button.o-star { cursor: pointer; }
	button.o-star:focus-visible { outline: 2px solid var(--o-accent); outline-offset: 1px; }
	.o-on { color: var(--o-warn); opacity: 1; }
	.o-sm.o-rating .o-star { font-size: 14px; }
</style>
