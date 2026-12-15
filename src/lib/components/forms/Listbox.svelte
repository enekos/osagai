<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import type { Selection } from '../../state/selection.svelte.js';

	const uid = $props.id();

	let {
		items,
		active = $bindable(0),
		selected,
		selection,
		id = `o-lb-${uid}`,
		label,
		onpick,
		item,
		empty,
		class: className = ''
	}: {
		items: readonly T[];
		active?: number;
		/** Index of the committed selection; drives aria-selected (falls back to the active highlight). */
		selected?: number;
		/** Multi-select mode: clicks pick/toggle/range through the shared model, and the list becomes aria-multiselectable. */
		selection?: Selection<T>;
		id?: string;
		label?: string;
		onpick?: (item: T, index: number) => void;
		item: Snippet<[T, { index: number; active: boolean }]>;
		empty?: Snippet;
		class?: string;
	} = $props();

	let list: HTMLUListElement | undefined = $state();

	// Clamp the highlight so it always matches the parent's aria-activedescendant,
	// even when `items` shrinks without a pointer/keyboard event.
	const hi = $derived(items.length ? Math.max(0, Math.min(active, items.length - 1)) : -1);

	$effect(() => {
		if (hi >= 0) list?.children.item(hi)?.scrollIntoView({ block: 'nearest' });
	});
</script>

<ul
	{id}
	bind:this={list}
	class="o-listbox {className}"
	role="listbox"
	aria-label={label}
	aria-multiselectable={selection ? true : undefined}
	onmousedown={(e) => e.preventDefault() /* keep focus on the combobox input, even for scrollbar drags */}>
	{#each items as it, i (i)}
		<li
			id="{id}-{i}"
			class="o-option"
			class:o-active={i === hi}
			role="option"
			aria-selected={selection ? selection.has(it) : selected === undefined ? i === hi : i === selected}
			onmousedown={(e) => {
				e.preventDefault();
				if (e.button !== 0) return;
				if (selection) selection.click(it, i, e);
				else onpick?.(it, i);
			}}
			onmouseenter={() => (active = i)}>
			{@render item(it, { index: i, active: i === hi })}
		</li>
	{:else}
		{#if empty}<li class="o-listbox-empty" role="status">{@render empty()}</li>{/if}
	{/each}
</ul>

<style>
	.o-listbox { list-style: none; margin: 0; padding: 4px; overflow: auto; max-height: min(280px, var(--o-anchor-room, 280px)); }
	.o-option { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border: 1px solid transparent; border-radius: calc(var(--o-radius) - 2px); cursor: pointer; font-size: 13px; color: var(--o-text); }
	.o-active { background: var(--o-surface-2); border-color: var(--o-border-strong); }
	.o-listbox-empty { padding: 6px 8px; font-size: 12.5px; color: var(--o-text-3); }
</style>
