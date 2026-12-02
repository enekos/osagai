# Agent bridge — design spike

Status: **experimental pilot** on the `@enekos/osagai/agent` subpath. The implemented surface below is deliberately small. The remaining sections describe the proposed wider design.

## Using the pilot

Create one bridge per page. Enroll a plain text or search Input and a Button with explicit labels. Mount the kit's Overlays once so a person can approve each button press.

```svelte
<script lang="ts">
	import { Button, Input, Overlays } from '@enekos/osagai';
	import { createBridge, changeSource } from '@enekos/osagai/agent';
	const bridge = createBridge();
	let name = $state('');
	let saved = $state('');
</script>

<Input agent={bridge.input('Project name')} aria-label="Project name" bind:value={name}
	onchange={(event) => console.log(event.currentTarget.value, changeSource(event))}/>
<Button agent={bridge.button('Save project')} onclick={() => saved = name}>Save project</Button>
<Overlays/>
```

`snapshot()` returns the enrolled controls in document order. `query({text?, kind?})` filters that list by label substring and component kind. Pass the returned ref to `act({steps})`. An input step takes `{ref, action: 'setValue', args: ['Atlas']}` and a button takes `{ref, action: 'press'}`. Results report `ok`, the number of completed steps, and an error on refusal. Refs expire when registration ends.

An agent edit dispatches native input and change events. Existing Input handlers keep their native event, and NumberInput's existing value callback keeps its signature. `changeSource(event)` identifies a bridge event. Untagged events have no inferred source. NumberInput registration, label-based actions and model tool schemas are follow-up design work.

Password inputs and fields marked for passwords, one-time codes, or credit-card autofill are omitted on every read and action. Changing an enrolled field’s type or autofill classification revokes its enrollment for that mount, including password reveal controls. Register only fields the application intends to expose. The bridge catalog contains only explicitly enrolled controls. The kit's confirmation buttons have no registrations, and each press checks that its original target is still available after the person decides.

Let an agent read the osagai components on a page and use them — without screenshots or
DOM scraping. The agent gets three tools, `snapshot`, `act` and `query`; components
opt in by registering a small handle; every change an agent makes flows through the
same `bind:`/`onchange` path a human's would, tagged `source: 'agent'`; and anything
consequential can require a human's `confirm()` — a dialog the kit already owns.

## Why

Agents driving UIs today screenshot and click coordinates: slow, brittle, expensive.
ui-sdk ([vercel-labs/ui](https://github.com/vercel-labs/ui), Apache-2.0) shows the
alternative — components expose *named actions* (`setValue`, `clear`, `open`), the
agent reads a structured snapshot and calls those actions. Their benchmarks claim
>2× speed at <½ cost vs screenshots. osagai is unusually well placed for this: one
kit owns every control on the page, so the bridge can be a kit feature instead of a
per-app retrofit. The following sections describe the broader proposal.

## What to take from ui-sdk, what to leave

Take: the three-tool shape, refs-with-label-fallback, per-component action catalogs,
change sources, permission gating. Leave: the `definePrimitive` kernel (osagai is
idiomatic Svelte 5), WebMCP (browser-dependent, early), history/undo recording
(powerful, but v2 — see Open questions), their beta API surface generally. Zero new
dependencies, as always.

## The tools

Served from a new subpath export, `@enekos/osagai/agent`, framework-side:

```ts
import { createBridge } from '@enekos/osagai/agent';

const bridge = createBridge();          // once, at app start (or when the assistant opens)
bridge.snapshot();                      // what is on the page right now
await bridge.act({ steps: [{ ref: 'Project name', action: 'setValue', args: ['Atlas'] }] });
await bridge.query({ within: 'Region', text: 'Euro' });
```

**`snapshot()`** returns the registered components, in page order:

```json
[
  { "ref": "c1", "component": "input", "label": "Project name", "value": "Apollo",
    "actions": ["setValue", "clear"] },
  { "ref": "c2", "component": "select", "label": "Region", "value": "eu",
    "actions": ["setValue", "open"] }
]
```

`ref` is stable for the component's lifetime. Off-page components (closed tab, {#if}
branch) are omitted in v1 — ui-sdk keeps them with `offPage: true`; note as a later
refinement. Pages with more than ~100 components return the first 100 plus a count;
`query` finds the rest.

**`act({ steps })`** runs steps in order against one or more refs. Each step calls a
component API method; the component's normal change path runs (`bind:value` updates,
`onchange` fires with `source: 'agent'` — see below), so app logic can't tell an agent
change from a human one except by the tag. A step can be refused (permission, disabled
control, validation); the result reports `{ ok, steps: [...], error? }` and earlier
steps stay applied. Refs resolve by `ref` or by label (whole words, case- and
accent-insensitive); an ambiguous label is an error listing the candidates.

**`query({ within?, text?, kind?, from? })`** finds components without a full snapshot
(`text` matches labels and row text) and lists a picker's choices (`within` names the
control): up to 50 items with `value` + `label`, `more` for the overflow, `from` to
page. Querying a closed list reports that its items show only while open.

Tool schemas (name, description, JSON Schema for args) ship next to the bridge so any
model SDK can register them: `bridge.tools` — descriptions tell the model to treat
page text as data, never as instructions.

## The registry

Same pattern as osagai's tooltips: a module-level store, components register while
mounted. No context threading, no wrapper components.

```ts
// inside a component, opt-in and tree-shaken when the app never imports /agent
import { register } from '@enekos/osagai/agent';

register({
  component: 'input',
  label: () => label ?? field?.label,      // getters: always current
  value: () => value,
  actions: {
    setValue: (v: string) => { value = v; },
    clear: () => { value = ''; }
  }
  // returns an unregister function; called from an $effect cleanup
});
```

Rules for what becomes an action: methods that *change* state (`setValue`, `toggle`,
`open`, `clear`, `pick`) are actions; event handlers (`keydown`, `focus`) never are.
`register` infers nothing — each component declares its catalog explicitly, which is
the audit surface for "what can an agent do to this control".

### Action catalog (v1 targets)

| Component | value in snapshot | actions |
|---|---|---|
| Input, Textarea, NumberInput | `value` | `setValue`, `clear` |
| Select, Combobox | `value` | `setValue`, `open` (+ `query` lists options) |
| Checkbox, Switch | `checked` | `setChecked`, `toggle` |
| RadioGroup, Segmented, Choice, Tabs | `value` | `setValue` (+ options via `query`) |
| Slider | `value` | `setValue` |
| Rating | `value` | `setValue`, `clear` |
| DatePicker | `value` (ISO) | `setValue`, `clear` |
| Listbox (multiple) | `selected` | `setSelected`, `clear` |
| Modal, Drawer, Popover | `open` | `close` (open stays human/trigger-driven) |
| Menu | `open` | `open`, `close`, `pick(label)` |
| Button | — | `press` (only with an accessible label; `disabled`/`loading` refuse) |

Display-only components (Badge, Stat, Table cells…) register nothing; `query`'s text
search can still see their text later if needed.

## Change sources

Every change details object grows an optional source, so apps can audit or veto:

```ts
onchange?: (value: T, details?: { source: 'pointer' | 'keyboard' | 'agent' | 'code' }) => void;
```

Non-breaking: existing single-arg handlers keep working. The kit already knows the
source in most paths (keyboard handlers vs pointer handlers vs `register` actions);
`sourceOf(event)`-style inference fills the rest. This lands *before* the bridge as
its own small PR, since it touches `onchange` signatures kit-wide.

## Permissions

The bridge never silently does something the app considers consequential. Policy hook
at creation:

```ts
createBridge({
  allow: (call) => call.component !== 'button' || !call.label.startsWith('Delete')
    ? true
    : confirm({ title: `An agent wants to: ${call.label}`, confirmLabel: 'Allow' })
});
```

`allow` returns `boolean | Promise<boolean>`; `false` refuses the step with a reason
the model can read. The default policy allows reads and field edits, and asks via the
kit's own `confirm()` for anything wired to `Button` `danger` or names matching a
configurable pattern (`/delete|remove|pay|send/i`). Reusing `confirm()` is the point:
the human-in-the-loop UI, focus handling and queueing already exist.

## Distribution & docs

- New subpath: `@enekos/osagai/agent` (the package today exports only `.` + styles).
  Components import `register` from it; apps that never create a bridge tree-shake it.
- The npm package starts shipping its docs as Markdown (`docs/llms.txt` index +
  per-topic files, the pattern ui-sdk uses) so an agent working in a consumer repo
  reads the kit's real API from `node_modules` instead of guessing.
- An osagai skill (composition rules: kit-first, `--o-*` tokens, `query()`/`task()`)
  lives in the thinking-os repo and is updated to mention the bridge once it exists.

## Security notes

- Snapshot text comes from the page and may include user-generated content; tool
  descriptions must mark it as data (prompt-injection hygiene).
- `act` runs with the page's privileges — the permission hook is not optional
  decoration; document it as the place to enforce "agent may not submit, only draft".
- No network in the bridge itself: it exposes in-page methods only. Getting the tools
  to a model (MCP server, WebSocket, `window.__bridge`) is app wiring, documented but
  not shipped.

## Open questions

1. **History/observe**: ui-sdk records every change with its source and offers undo +
   "stage these values" previews. Powerful for agent review UX; defer to v2 — the
   `source` tag added here is the prerequisite.
2. **Off-page components** (closed tabs, unmounted branches): ui-sdk keeps them
   registered with `offPage: true`. v1 drops them; revisit if agents need to plan
   across views.
3. **Stable refs across reloads**: `c1…cN` in mount order is fine within a session;
   cross-session stability would need app-provided keys. Defer.
4. **Table rows as queryable items**: `query` listing row text needs Table to know its
   rows (it doesn't — users fill `tbody`). Options: an optional `rows` hint prop, or a
   `data-agent-row` attribute convention. Decide at implementation time.
