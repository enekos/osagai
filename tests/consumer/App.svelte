<script lang="ts">
	import { Drawer, Modal, NumberInput, Popover, Selection, Slider, SplitView, Virtualizer } from '@enekos/osagai';
	import '@enekos/osagai/styles/theme.css';
	const scene = location.search.slice(1);
	const rows = [{ id: 'alice' }, { id: 'bob' }];
	const selection = new Selection(() => rows);
	const v = new Virtualizer(() => 200, { estimate: 30, overscan: 0 });
	let firstHeight = $state(30);
	let amount = $state<number | null>(5);
	let lastCommit = $state<number | null>(null);
	let drawer = $state(false);
	let modal = $state(false);
</script>

{#if scene === 'selection'}
	{#each rows as row, i (row.id)}
		<button onclick={(e) => selection.click(row, i, e)} aria-pressed={selection.has(row)}>{row.id}</button>
	{/each}
	<output>{selection.size}</output>
{:else if scene === 'number'}
	<button onclick={() => amount = 12}>Reset amount</button>
	<NumberInput bind:value={amount} max={20} onchange={(value: number | null) => lastCommit = value} />
	<output>{amount},{lastCommit}</output>
{:else if scene === 'popover'}
	<button>Before</button>
	<Popover text="Edit" title="Editor"><input aria-label="First"/><input aria-label="Second"/></Popover>
	<button>After</button>
{:else if scene === 'layers'}
	<button onclick={() => drawer = true}>Start drawer</button>
	<button onclick={() => modal = true}>Start modal</button>
	<Drawer bind:open={drawer} title="Drawer"><button onclick={() => modal = true}>Show modal</button></Drawer>
	<Modal bind:open={modal} title="Modal">
		<button onclick={() => drawer = true}>Show drawer</button>
		<button onclick={() => drawer = false}>Hide background drawer</button>
	</Modal>
{:else if scene === 'slider'}
	<Slider value={0.25} min={0.25} max={3.25} step={1} label="Offset"/>
	<Slider value={0} min={0} max={10} step={3} label="Endpoint"/>
{:else if scene === 'layout'}
	<div style="width: 800px"><SplitView resizable min={120} gap="24px">{#snippet aside()}Aside{/snippet}Main</SplitView></div>
	<button onclick={() => firstHeight = 100}>Expand first row</button>
	<div style="height:120px;overflow:auto" bind:clientHeight={v.viewport} onscroll={(e) => v.scrollTop = e.currentTarget.scrollTop}>
		<div style:height={v.padStart + 'px'}></div>
		{#each Array.from({ length: v.end - v.start }, (_, i) => v.start + i) as i (i)}
			<div use:v.row={i} style:height={(i === 0 ? firstHeight : 30) + 'px'}>{i}</div>
		{/each}
		<div style:height={v.padEnd + 'px'}></div>
	</div>
	<output>{v.offset(1)}</output>
{/if}
