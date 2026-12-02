<script lang="ts">
	import type { Snippet } from 'svelte';
	import { drag } from '../../actions/drag.js';

	let {
		aside,
		placement = 'end',
		asideWidth = $bindable('320px'),
		gap = '24px',
		sticky = false,
		resizable = false,
		min = 120,
		children
	}: {
		aside: Snippet;
		placement?: 'start' | 'end';
		asideWidth?: string;
		gap?: string;
		sticky?: boolean;
		/** Adds a divider between the panels that drags and arrow-keys the aside wider or narrower. */
		resizable?: boolean;
		/** Smallest the aside gets, px; the main panel keeps at least as much. */
		min?: number;
		children: Snippet;
	} = $props();

	let root: HTMLDivElement | undefined = $state();

	function asidePx(): number {
		return root?.querySelector('.o-split-aside')?.getBoundingClientRect().width || parseFloat(asideWidth) || min;
	}

	function setPx(px: number) {
		const width = root?.clientWidth ?? 0;
		const main = root?.querySelector('.o-split-main')?.getBoundingClientRect();
		const asideBox = root?.querySelector('.o-split-aside')?.getBoundingClientRect();
		const gapWidth = main && asideBox ? Math.max(0, main.left - asideBox.right, asideBox.left - main.right) : 0;
		const available = width ? Math.max(0, width - gapWidth) : Infinity;
		const lower = Math.min(min, available / 2);
		asideWidth = `${Math.round(Math.max(lower, Math.min(px, available - lower)))}px`;
	}

	// ArrowRight moves the divider right: a start aside grows, an end aside shrinks.
	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		e.preventDefault();
		const step = (e.key === 'ArrowRight' ? 16 : -16) * (placement === 'end' ? -1 : 1);
		setPx(asidePx() + step);
	}

	let startWidth = 0;
	function ondrag({ dx }: { dx: number }) {
		setPx(startWidth + (placement === 'end' ? -dx : dx));
	}
</script>

<div class="o-split o-{placement}" class:o-sticky={sticky} class:o-resizable={resizable} bind:this={root} style:--o-split-aside={asideWidth} style:--o-split-gap={gap}>
	<div class="o-split-main">{@render children()}</div>
	{#if resizable}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			class="o-split-divider"
			role="separator"
			aria-orientation="vertical"
			aria-label="Resize panels"
			aria-valuenow={Math.round(parseFloat(asideWidth)) || undefined}
			tabindex="0"
			{onkeydown}
			use:drag={{ onstart: () => { startWidth = asidePx(); }, onmove: ondrag }}></div>
	{/if}
	<aside class="o-split-aside">{@render aside()}</aside>
</div>

<style>
	.o-split { display: grid; gap: var(--o-split-gap); align-items: start; min-width: 0; }
	.o-end { grid-template-columns: minmax(0, 1fr) var(--o-split-aside); }
	.o-start { grid-template-columns: var(--o-split-aside) minmax(0, 1fr); }
	.o-end.o-resizable { grid-template-columns: minmax(0, 1fr) auto var(--o-split-aside); }
	.o-start.o-resizable { grid-template-columns: var(--o-split-aside) auto minmax(0, 1fr); }
	.o-start .o-split-aside { grid-row: 1; grid-column: 1; }
	.o-start.o-resizable .o-split-divider { grid-row: 1; grid-column: 2; }
	.o-start.o-resizable .o-split-main { grid-row: 1; grid-column: 3; }
	.o-split-main, .o-split-aside { min-width: 0; }
	.o-sticky .o-split-aside { position: sticky; top: 16px; }
	.o-split-divider { width: 13px; margin-inline: -6px; cursor: col-resize; touch-action: none; position: relative; align-self: stretch; }
	.o-split-divider::after { content: ''; position: absolute; left: 5px; top: 0; bottom: 0; width: 3px; background: var(--o-border); }
	.o-split-divider:hover::after { background: var(--o-accent); }
	.o-split-divider:focus-visible { outline: none; }
	.o-split-divider:focus-visible::after { background: var(--o-accent); }
	@media (max-width: 760px) {
		.o-split, .o-end.o-resizable, .o-start.o-resizable { grid-template-columns: minmax(0, 1fr); }
		.o-start .o-split-aside, .o-start.o-resizable .o-split-divider, .o-start.o-resizable .o-split-main { grid-row: auto; grid-column: auto; }
		.o-split-divider { display: none; }
		.o-sticky .o-split-aside { position: static; }
	}
</style>
