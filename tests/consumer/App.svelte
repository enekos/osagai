<script lang="ts">
	import { Badge, Button, Checkbox, Combobox, CommandPalette, DatePicker, Drawer, Field, Input, MenuItem, Modal, NumberInput, Overlays, Popover, RadioGroup, Selection, Slider, SplitView, Switch, Virtualizer } from '@enekos/osagai';
	import '@enekos/osagai/styles/theme.css';
	import { changeSource, createBridge } from '@enekos/osagai/agent';
	const bridge = createBridge();
	let project = $state('');
	let source = $state('');
	let submitted = $state(0);
	let protectedField = $state(true);
	let registered = $state(true);
	let result = $state('');
	function nativeChange(event: Event & {currentTarget: HTMLInputElement}) {
		source = (changeSource(event) ?? 'untagged') + ':' + event.currentTarget.value;
	}
	async function press() {
		const target = bridge.query({kind: 'button'})[0];
		if (target) result = JSON.stringify(await bridge.act({ steps: [{ ref: target.ref, action: 'press' }] }));
	}
	async function fill() {
		const target = bridge.query({text:'Project',kind:'input'})[0];
		if (target) await bridge.act({steps:[{ref:target.ref, action:'setValue', args:['Atlas']}]});
	}
	let snapshot = $state('');

	const scene = location.search.slice(1);
	const rows = [{ id: 'alice' }, { id: 'bob' }];
	const selection = new Selection(() => rows);
	const v = new Virtualizer(() => 200, { estimate: 30, overscan: 0 });
	let firstHeight = $state(30);
	let amount = $state<number | null>(5);
	let lastCommit = $state<number | null>(null);
	let drawer = $state(false);
	let modal = $state(false);
	let palette = $state(false);
	let color = $state(1);
	let dateDisabled = $state(true);
	let accepted = $state(false);
	let city = $state<string | null>(null);
</script>

{#if scene === 'bridge'}
	<Input agent={bridge.input('Project')} aria-label="Project" bind:value={project} onchange={nativeChange}/>
	<Input agent={bridge.input('Private')} aria-label="Private" type={protectedField ? 'password' : 'text'} value="secret-fixture"/>
	{#if registered}<Button agent={bridge.button('Submit project')} onclick={() => submitted++}>Submit project</Button>{/if}
	<NumberInput onchange={(value: number | null) => lastCommit = value}/>
	<button onclick={fill}>Agent fill</button><button onclick={press}>Agent press</button>
	<button onclick={() => snapshot = JSON.stringify(bridge.snapshot())}>Read registry</button>
	<button onclick={() => protectedField = !protectedField}>Change field type</button>
	<button onclick={() => registered = false}>Unmount target</button>
	<pre id="snapshot">{snapshot}</pre><output id="change">{project},{source}</output>
	<output id="result">{result}</output><output id="submitted">{submitted}</output>
	<Overlays/>
{:else if scene === 'contrast'}
	<Button variant="primary">Save</Button>
	<Button variant="ai">Ask</Button>
	<Button variant="primary" danger>Delete</Button>
	<Button danger>Remove</Button>
	<Badge tone="danger">Error</Badge>
	<Badge tone="accent">Active</Badge>
	<div role="menu" style="background:var(--o-surface)"><MenuItem danger>Discard</MenuItem></div>
{:else if scene === 'selection'}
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
		<button onclick={() => palette = true}>Find command</button>
	</Modal>
	<CommandPalette bind:open={palette} commands={[{ id: 'help', title: 'Help', run: () => submitted++ }]} />
	<output>{submitted}</output>
{:else if scene === 'forms'}
	<form>
		<RadioGroup name="color" label="Color" options={[[1, 'Red'], [2, 'Blue']]} bind:value={color} />
		<DatePicker name="day" value="2026-03-14" disabled={dateDisabled} />
		<button type="button" onclick={() => dateDisabled = !dateDisabled}>Toggle date</button>
		<output>{typeof color} {color}</output>
		<Field label="Accept terms" hint="Thank you" error={accepted ? null : 'Required'}>
			<Checkbox name="accept" bind:checked={accepted} />
		</Field>
		<Field label="Send reminders" hint="Weekly"><Switch name="reminders" /></Field>
	</form>
{:else if scene === 'combobox'}
	<Combobox label="City" options={['Kyoto', 'Tokyo']} bind:value={city} />
	<output>{city ?? 'Unselected'}</output>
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
