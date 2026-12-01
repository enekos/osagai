<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { setAccordion } from '../../context/accordion.js';
	import { roving } from '../../actions/roving.js';

	let { multiple = false, framed = true, children }: { multiple?: boolean; framed?: boolean; children: Snippet } = $props();

	const opened = new SvelteSet<string>();

	setAccordion({
		isOpen: (id) => opened.has(id),
		toggle(id, open) {
			if (!open) {
				opened.delete(id);
				return;
			}
			if (!multiple) opened.clear();
			opened.add(id);
		},
		register(id, open) {
			if (!open || (!multiple && opened.size)) return;
			opened.add(id);
		}
	});
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="o-accordion" class:o-framed={framed} use:roving={{ selector: '.o-collapsible-head:not(:disabled)', orientation: 'vertical', within: true }}>
	{@render children()}
</div>

<style>
	.o-accordion { display: flex; flex-direction: column; min-width: 0; }
	.o-framed { border: var(--o-line) solid var(--o-border-strong); border-radius: var(--o-radius); background: var(--o-surface); overflow: hidden; }
	.o-framed > :global(.o-collapsible + .o-collapsible) { border-top: var(--o-line) solid var(--o-border-strong); }
	.o-framed > :global(.o-collapsible > .o-collapsible-head) { padding: 10px 14px; }
	.o-framed > :global(.o-collapsible > .o-collapsible-panel > .o-collapsible-body) { padding: 0 14px 14px 34px; }
	.o-framed > :global(.o-collapsible > .o-aside) { padding-right: 14px; }
</style>
