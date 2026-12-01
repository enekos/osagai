<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setMenu } from '../../context/menu.js';
	import { anchor } from '../../actions/anchor.js';
	import { roving } from '../../actions/roving.js';
	import { matchTypeahead, Typeahead } from '../../utils/typeahead.js';

	const MENU_ITEM = '[role^="menuitem"]:not([disabled]):not([aria-disabled="true"])';

	let { at = $bindable(null), children }: { at?: { x: number; y: number } | HTMLElement | null; children: Snippet } = $props();

	let panel: HTMLDivElement | undefined = $state();
	const typeahead = new Typeahead();
	setMenu(() => close(true));

	function close(refocus = false) {
		const target = at;
		at = null;
		if (refocus && target instanceof HTMLElement) target.focus();
	}

	$effect(() => {
		if (!at) return;
		typeahead.reset();
		panel?.querySelector<HTMLElement>(MENU_ITEM)?.focus({ preventScroll: true });
		const key = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault();
				e.stopPropagation(); // don't let one Escape also clear selections or close underlying modals
				close(true);
			}
		};
		const scrolled = (e: Event) => {
			if (!panel?.contains(e.target as Node)) close();
		};
		document.addEventListener('keydown', key);
		window.addEventListener('scroll', scrolled, true);
		return () => {
			document.removeEventListener('keydown', key);
			window.removeEventListener('scroll', scrolled, true);
		};
	});

	function onkeydown(e: KeyboardEvent) {
		const q = typeahead.key(e);
		if (q === null) return;
		e.preventDefault();
		const list = panel ? [...panel.querySelectorAll<HTMLElement>(MENU_ITEM)] : [];
		const from = list.indexOf(document.activeElement as HTMLElement);
		// A growing query may stay on the current item; a fresh letter cycles past it.
		const hit = matchTypeahead(list.map((el) => el.textContent), q, q.length === 1 ? from + 1 : Math.max(from, 0));
		if (hit >= 0) list[hit]?.focus();
	}
</script>

{#if at}
	<div class="o-context" bind:this={panel} role="menu" tabindex="-1" {onkeydown} use:roving={{ selector: MENU_ITEM, orientation: 'vertical' }} use:anchor={{ to: at, gap: at instanceof HTMLElement ? 4 : 0, onoutside: () => close() }}>
		{@render children()}
	</div>
{/if}

<style>
	.o-context { z-index: 60; min-width: 200px; max-height: min(420px, var(--o-anchor-room, 70vh)); overflow: auto; background: var(--o-surface); color: var(--o-text); border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius); box-shadow: var(--o-shadow-lg); padding: 4px; outline: none; }
</style>
