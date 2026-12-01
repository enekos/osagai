<script lang="ts">
	import { drag } from '../../actions/drag.js';

	let {
		value = $bindable(0),
		min = 0,
		max = 100,
		step = 1,
		label,
		size = 'md',
		disabled = false,
		onchange
	}: {
		value?: number;
		min?: number;
		max?: number;
		step?: number;
		label: string;
		size?: 'md' | 'sm';
		disabled?: boolean;
		onchange?: (value: number) => void;
	} = $props();

	let track: HTMLDivElement | undefined = $state();

	const span = $derived(max - min);
	const at = $derived(span > 0 ? Math.max(0, Math.min(1, (value - min) / span)) : 0);
	const decimals = $derived((String(step).split('.')[1] ?? '').length);

	function snap(raw: number): number {
		const stepped = Math.round((raw - min) / step) * step + min;
		return Math.max(min, Math.min(max, Number(stepped.toFixed(decimals))));
	}

	function set(raw: number) {
		if (disabled) return;
		const next = snap(raw);
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function setFromX(x: number) {
		const rect = track?.getBoundingClientRect();
		if (!rect || rect.width === 0) return;
		set(min + ((x - rect.left) / rect.width) * span);
	}

	function onkeydown(e: KeyboardEvent) {
		const big = step * 10;
		const moves: Partial<Record<string, () => number>> = {
			ArrowLeft: () => value - step,
			ArrowDown: () => value - step,
			ArrowRight: () => value + step,
			ArrowUp: () => value + step,
			PageDown: () => value - big,
			PageUp: () => value + big,
			Home: () => min,
			End: () => max
		};
		const move = moves[e.key];
		if (!move || disabled) return;
		e.preventDefault();
		set(move());
	}
</script>

<div class="o-slider o-{size}" class:o-disabled={disabled}>
	<div
		class="o-slider-track"
		bind:this={track}
		use:drag={{ immediate: true, onstart: (e) => setFromX(e.clientX), onmove: ({ x }) => setFromX(x) }}>
		<div class="o-slider-fill" style:width="{at * 100}%"></div>
		<div
			class="o-slider-thumb"
			role="slider"
			tabindex={disabled ? -1 : 0}
			aria-label={label}
			aria-valuemin={min}
			aria-valuemax={max}
			aria-valuenow={value}
			aria-disabled={disabled || undefined}
			style:left="{at * 100}%"
			{onkeydown}></div>
	</div>
</div>

<style>
	.o-slider { display: flex; align-items: center; min-height: var(--o-control-h); padding: 0 8px; }
	.o-slider-track { position: relative; width: 100%; height: 8px; background: var(--o-surface-2); border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius); cursor: pointer; touch-action: none; }
	.o-slider-fill { position: absolute; inset: 0 auto 0 0; background: var(--o-ink); border-radius: calc(var(--o-radius) - 2px) 0 0 calc(var(--o-radius) - 2px); }
	.o-slider-thumb {
		position: absolute; top: 50%; width: 18px; height: 18px; transform: translate(-50%, -50%);
		background: var(--o-surface); border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius); box-shadow: var(--o-shadow-sm); cursor: grab;
	}
	.o-slider-thumb:focus-visible { outline: 2px solid var(--o-accent); outline-offset: 2px; }
	.o-slider-thumb:active { cursor: grabbing; }
	.o-sm { min-height: var(--o-control-h-sm); }
	.o-sm .o-slider-thumb { width: 14px; height: 14px; }
	.o-disabled .o-slider-track { background: var(--o-surface-2); border-color: var(--o-border); cursor: not-allowed; }
	.o-disabled .o-slider-fill { background: var(--o-text-3); }
	.o-disabled .o-slider-thumb { cursor: not-allowed; box-shadow: none; }
</style>
