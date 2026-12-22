# @enekos/osagai

A small component kit for Svelte 5. It has no dependencies. It covers what an app UI needs every day: buttons, form fields, menus, dialogs, toasts, tables, tabs and page layout. It also has an imperative `confirm()`/`prompt()`, a `task()` helper for writes and a `query()` helper for reads, which together remove most of the `busy`/`try`/`catch`/`toast` boilerplate, a `draft()` helper that tracks unsaved changes, `shortcuts()` for keyboard shortcuts and `copy()` for the clipboard. Every visual decision is a CSS variable, and light and dark themes are built in.

*Osagai* is Basque for "component".

On npm: [@enekos/osagai](https://www.npmjs.com/package/@enekos/osagai).

```sh
pnpm add @enekos/osagai
```

```svelte
<script lang="ts">
	import { Button, Field, Input, Modal, Page, confirm, task } from '@enekos/osagai';

	let open = $state(false);
	let name = $state('');
	const save = task(() => api.post('/things', { name }), { success: 'Saved' });

	async function remove() {
		if (await confirm({ title: 'Delete it?', action: () => api.del('/things/1') })) goto('/things');
	}
</script>

<Page title="Things" description="Everything you own.">
	{#snippet actions()}
		<Button variant="primary" icon="plus" onclick={() => (open = true)}>New thing</Button>
	{/snippet}
	<Button danger icon="trash" label="Delete" onclick={remove} />
</Page>

<Modal bind:open title="New thing">
	<Field label="Name" hint="Shown to everyone."><Input bind:value={name} autofocus /></Field>
	{#snippet footer()}
		<Button onclick={() => (open = false)}>Cancel</Button>
		<Button variant="primary" loading={save.pending} onclick={() => save()}>Save</Button>
	{/snippet}
</Modal>
```

## Setup

Requires Svelte 5.20.0 or later in the 5.x series.

Import the theme once, add the base styles if you want element defaults and utilities, and mount `<Overlays />` once. Toasts and dialogs render inside `<Overlays />`.

```svelte
<!-- +layout.svelte -->
<script lang="ts">
	import '@enekos/osagai/styles/theme.css';
	import '@enekos/osagai/styles/base.css';
	import { Overlays } from '@enekos/osagai';
	let { children } = $props();
</script>

{@render children()}
<Overlays />
```

- `styles/theme.css`: required. It defines the `--o-*` tokens for light and dark. Dark mode follows the OS unless `<html data-theme="light|dark">` overrides it.
- `styles/base.css`: optional. It sets body, heading, link and code defaults, styles raw `<input>`/`<select>`/`<textarea>` like the components (at zero specificity), and adds a few utilities: `row`, `stack`, `between`, `grow`, `wrap`, `muted`, `faint`, `small`, `tiny`, `truncate`, `mono`, `mt`, `mb`, `label`, `eyebrow`, `sr-only`.

## Components

| | What it is | Notable props |
|---|---|---|
| `Button` | a button, or a link when it gets `href` | `variant` default·primary·ai·ghost, `danger`, `size` md·sm, `icon`, `iconRight`, `loading`, `pressed`, `block`, `flat`, `wrap` (lets a long label wrap onto more lines). Leave out the children and it becomes a square icon button whose `label` is its `aria-label` and tooltip. A `title` on any button is shown as a tooltip too, never as the native one. It defaults to `type="button"`. |
| `Field` | a label + a control + a hint or an error | `label` (string or snippet), `hint`, `error`, `optional`, `grow`, an `aside` snippet. It gives its control an `id` and `aria-describedby` through context, so `for=`/`id=` pairs are never needed. |
| `Input` `Textarea` | text controls | `bind:value`, `size`, `mono`, `bare` (no border or padding, inherits the font: an editable title), `bind:element`; any other attribute passes through |
| `NumberInput` | a numeric field with − / + steppers | `bind:value` (a `number` or `null` — an empty field is `null`), `min`, `max`, `step` (default 1), `size`, `steppers`, `disabled`, `onchange`, `bind:element`. It is a `spinbutton`: ArrowUp/Down step (Shift ×10), Enter or blur commits and clamps, Escape reverts. A comma counts as the decimal separator (`3,14` → `3.14`, for eu/es keyboards); hex, exponents and ambiguous text like `1,234.56` keep the last value. Bounds clamp on commit only, decimal steps round to `step` precision, and there are no native spinners or scroll hijack; with a negative `min` the full keyboard replaces the decimal one so a minus key exists. `name`, `readonly` and other attributes pass through, and your own `oninput`/`onkeydown`/`onfocus`/`onblur` still fire. |
| `Select` | a native select | `options` accepts `['a', 'b']`, `[['a', 'Label A']]` or `[{ value, label, disabled }]`, and values keep their type (`true`, `3`, `null`). Also `placeholder` (a `null` option) and `size`. Children can still be raw `<option>`s. |
| `Combobox` | a text input that filters a list of options | `bind:value`, `options` (same shapes as `Select`), `placeholder`, `empty` (the no-match text), `size`, `label`, `onchange`. Arrow keys move, Enter picks, Escape closes and keeps the old value. |
| `Listbox` | the option list behind `Combobox`, for building your own | `items`, `bind:active`, `onpick(item, index)`, an `item(item, { index, active })` snippet, an `empty` snippet, `id`. Each option's id is `` `${id}-${index}` ``, so the input that owns the keyboard can point `aria-activedescendant` at it. Options pick on mousedown, so the input keeps focus. Pass `selection` (a `Selection`) for multi-select: clicks pick/toggle/range and the list turns `aria-multiselectable`. |
| `Slider` | a value on a track | `bind:value`, `min` (0), `max` (100), `step` (1), `label` (required: its accessible name), `size`, `disabled`, `onchange`. Drag anywhere on the track (click positions at once), or use the keyboard: arrows step, PageUp/Down step ×10, Home/End go to the ends. It is a `role="slider"` with `aria-valuenow`, and steps snap without float dust. |
| `Rating` | stars, read-only or editable | `bind:value` (`number \| null`), `max` (5), `label`, `readonly`, `size`, `onchange`. Editable is a `radiogroup` on the roving action: arrows move and pick (never clear), Delete clears, and a real pointer click on the checked star clears too. Hover previews the value. `readonly` renders one labelled image. |
| `DatePicker` | a button that opens a month calendar, with a list of times if you ask for one | `bind:value` (an ISO `YYYY-MM-DD` string or `null`), `min`, `max`, `placeholder`, `size`, `label`, `locale`, `format` (`Intl.DateTimeFormatOptions` for the button text), `weekStart` (0 = Sunday, 1 = Monday, the default), `clearable`, `name` (adds a hidden input for plain forms), `labels` (`today`, `clear`, `previous`, `next`, `time`), `onchange`. With `time`, `value`, `min` and `max` are `YYYY-MM-DDTHH:MM`, as in a `datetime-local` input: picking a day keeps the panel open, picking a time closes it, and `step` (30) sets the minutes between times. Arrow keys move by day and week, Home/End to the week's ends, PageUp/PageDown by month (with Shift by year), Enter picks, Escape closes and refocuses the button. Days outside `min`/`max` are disabled and the cursor never lands on them. Dates are calendar dates, so there is no time zone to get wrong. |
| `Checkbox` `Switch` `RadioGroup` | choices | `Checkbox` and `Switch` take `bind:checked`. Supply a `label` or wrap one control in a `Field` for its label, hint and error. `Checkbox` also takes its own `hint`. `RadioGroup` takes `label`, `bind:value` and `options`. A named group submits the selected option’s string value and retains its original type in the binding. |
| `Choice` | a radio group drawn as cards | `bind:value`, `options` (same shapes as `Select`, plus `description` and `icon`), `columns`, `label`, `onchange`. Arrow keys move and pick, disabled options are skipped. |
| `Tabs` | tabs that switch what a panel shows | `bind:value`, `items` (same shapes as `options`, plus `badge`), `size`, `block`, `onchange`, `id` (each tab is `` `${id}-${index}` ``), `controls` (the panel's id, set as every tab's `aria-controls`; give the panel `role="tabpanel"` and `aria-labelledby` the active tab). Roving tabindex: arrow keys/Home/End move focus between tabs. |
| `Segmented` | a segmented control that picks a value | `bind:value`, `options` (same shapes as `Select`, plus `icon`), `label`, `size`, `block`, `disabled`, `onchange`. It is a `radiogroup`, not tabs: use it for a filter or a view mode, and `Tabs` when the choice swaps a panel. One tab stop; arrow keys move and pick, disabled options are skipped. |
| `Dropzone` | file drop + click to choose | `onfiles(files)`, `accept`, `multiple`, `busy`, `title`, `hint` |
| `Chip` | a small toggle or insert button | `selected`, `mono` |
| `Menu` `MenuItem` `MenuSeparator` | a dropdown that owns its open state | `icon`/`text`/`label` for the default trigger, or a `trigger(props)` snippet to spread on your own button. Opening focuses the first item; Arrow Up opens at the last item. Arrow keys, Home/End, type-to-jump, Escape and click-outside all work. Items take `icon`, `danger`, `checked`, `href`, `hint`, and close the menu when clicked. |
| `ContextMenu` | a menu at a point or under an element | `bind:at={{ x, y } \| element \| null}`, with `MenuItem` children. Arrow keys and type-to-jump move between items. It closes on Escape, on a click outside and on scroll. |
| `Modal` | a dialog | `bind:open`, `title`, `size` sm·md·lg·xl or `width`, `footer` and `headerActions` snippets, `dismissible`, `onclose`. It focuses its first field, traps Tab inside the dialog, restores focus on close, locks scroll, and lets Escape close only the top overlay — `Modal`, `Drawer` and `Popover` share one stack, so they nest correctly. |
| `Drawer` | a side panel | `bind:open`, `title`, `width`, `actions` snippet. Same focus handling as `Modal`: `role="dialog"`, initial focus, a Tab trap, scroll lock and focus restore on close, all through the shared overlay stack. |
| `Page` | the page frame and header | `title`/`description` (string or snippet), `back={{ href, label }}`, `eyebrow`, `actions` snippet, `width` |
| `Card` | a bordered surface | `title`, `description`, `actions` snippet, `padding` none·sm·md, `tone` soft·danger·accent |
| `Tile` | a card that is a link or a button | `title`, `icon`, `description`, `href` or `onclick`, `dashed`, `accent`, `aside` snippet, children as meta text. The title is a stretched link, so controls in `aside` stay clickable. |
| `Table` | a styled `<table>` you fill with `thead`/`tbody` | `framed`, `compact`, `sticky`, `maxHeight`, `minWidth`, `scroll`. Cell classes `num`, `mono`, `actions` and `empty`, and row class `dim`, are styled. Row selection and windowing stay yours — the `Selection` and `Virtualizer` recipes above wire them in a few lines. |
| `Breadcrumbs` | a path trail | `items` (`{ label, href? }[]`), `separator` (default `/`), `mono`, `label` (the nav's `aria-label`), a `root` snippet drawn before the first item. Every crumb except the last is a link, and the last gets `aria-current="page"`. It uses margins instead of flex `gap`, so it lays out on old Safari too. |
| `CodeView` | line-numbered code | `text` (plain, escaped for you) or `lines` (one already-escaped HTML string per line, from a highlighter), `start`, `numbers`, `wrap` (soft wrap, on by default), `anchor` (line id prefix, `L` by default, so `#L12` links and highlights a line; `''` for none). Spans with class `c`, `s` and `k` are set as comment (italic), string (softer) and keyword (bold), which still reads in greyscale. The whole file is one `{@html}` write. |
| `Prose` | typography for rendered markdown | `html` (trusted, already sanitised) or children, `serif` (a book face for long reads), `size` sm·md·lg. It styles headings, lists, quotes, tables, code blocks, images and `details`, and fades in heading `.anchor` links on hover. |
| `Popover` | a small dialog anchored to a trigger, for a filter panel or an inline form | `bind:open`, `title` (its `aria-label` and a header), `side` bottom·top, `align` start·end, `width`; the default trigger takes `text`/`icon`/`label`/`variant`/`size` like `Menu`, or pass a `trigger(props)` snippet. `children` gets `{ close }`. It focuses its first field, moves Tab on through the page (non-modal, per APG), closes on Escape (refocusing the trigger, and only when it is the top overlay) and on a click outside. |
| `Collapsible` | a disclosure: a header button that shows and hides a region | `bind:open`, `title` (string or snippet), `hint` (right-aligned meta text), `disabled`, `ontoggle`, an `aside` snippet for controls beside the header. The region animates its height and is `inert` while closed. |
| `Accordion` | a stack of `Collapsible`s | `multiple` (default: one open at a time), `framed` (default: bordered, with dividers). Up/Down/Home/End move between headers. A child's `open` sets the initial state. |
| `SelectionBar` | a floating toolbar for bulk actions on a selection | `selection` (a `Selection`: the bar shows its size and clears it), or `count` + `onclear` by hand; `noun` (`['row', 'rows']`), `hint`, `label`; children are the actions. Escape clears unless focus is in a field or an overlay, and the count is announced politely. |
| `QueryError` | a load error with a Retry button | `query` (shows `query.error`, retries with `query.reload()`), or `error` + `onretry`; `title`, `compact`. Renders nothing while there is no error, so it can sit next to the content. |
| `DescriptionList` | key/value rows (`<dl>`) | `items` (`{ term, value, hint?, mono?, key? }[]`), `layout` inline·stacked, `termWidth`, `empty` (default `—` for a null or empty value), a `value(item)` snippet for custom cells. Inline rows stack on phones. |
| `TopProgress` | a thin bar at the top of the viewport while something loads | `active`, `delay` (150ms, so a quick navigation never flashes). With SvelteKit: `<TopProgress active={!!navigating.to} />`. |
| `AvatarGroup` | overlapping avatars | `names`, `max` (4; the last slot becomes `+N` with the rest in its title), `size`, `label`. |
| `SplitView` | a main column with a side column | an `aside` snippet, `placement` end·start, `bind:asideWidth` (320px), `gap` (24px), `sticky`, `resizable` + `min` (120px). With `resizable` a divider between the panels drags (pointer) and arrow-keys (16px a step) the aside width, clamped so the main column keeps at least `min`; it is a `role="separator"` with `aria-valuenow`. One column at phone width, with the aside after the main content. |
| `CommandPalette` | a ⌘K launcher | `commands` (`{ id, title, group?, subtitle?, icon?, keywords?, keys?, href?, run? }[]`), `bind:open`, `hotkey` (`mod+k`; `null` to open it yourself), `placeholder`, `empty`, `label`, `ask` (`{ label, run(query) }` adds an "Ask" row for free text), `onselect`. Groups keep their first-seen order; typing ranks a title prefix over a word start over a substring over a keyword over a subsequence (`scoreCommand` is exported). Arrows move, Enter runs, Escape closes and restores focus. An `href` is followed with a real anchor click, so SvelteKit routes it client-side. |
| `Progress` | a progress bar or ring | `value` (`null` = indeterminate), `max`, `label` (required: its accessible name), `shape` bar·ring, `size` sm·md·lg, `tone` accent·ok·warn·danger·ink, `showValue`. |
| `Meter` | a gauge for a value in a known range | `value`, `min`, `max`, `label`, `shape`, `size`, `showValue`, `valueText`, `target` (a marker on the bar). With `low`/`high`/`optimum` it picks its tone like `<meter>`: ok in the optimum's region, warn one region away, danger two away. `tone` overrides. |
| `StackedBar` | parts of a whole on one bar | `segments` (`{ label, value, color? }[]`, colours default to `--o-c1`…), `total` (defaults to the sum, so a gap shows what is left), `label`, `legend`, `format`, `size`. Screen readers get one summary: "Leave: Taken 12, Planned 3". |
| `Badge` `Notice` `Empty` `Stat` `Skeleton` `Spinner` `Kbd` `Avatar` `Icon` | display | `tone` on Badge/Notice; `Kbd keys="mod+k"` shows ⌘K on a Mac and Ctrl+K elsewhere, and screen readers hear "Command K" / "Control K" (`spokenKeys`); `Icon` takes any name from the built-in set or from `registerIcons({ name: 'svg path' })` |

## Imperative helpers

```ts
import { confirm, prompt, toast, task } from '@enekos/osagai';

await confirm('Delete this row?');                       // true / false
await confirm({ title, message, confirmLabel, danger, typeToConfirm, action });
// action runs inside the dialog: a spinner while it runs, the error inline if it throws

await prompt({ title: 'Rename', label: 'Name', value: old, required: true }); // string / null

toast.ok('Saved'); toast.info('Queued'); toast.error(err);   // error() takes anything thrown
toast.ok('Archived', { action: { label: 'Undo', run: () => api.post(`/things/1/restore`) } });
// the button dismisses the toast, then runs; a throw or rejection becomes an error toast

const save = task(async (id: string) => api.put(id), { success: 'Saved' });
save('42');            // never throws: errors become a toast and `save.error`
save.pending;          // reactive, for <Button loading={save.pending}>
```

Requests queue up, so two `confirm()` calls show one after the other. A toast lasts 3.5s, or 6s for an error or one with an action; pass `{ ms }` to change it (`0` keeps it until dismissed). An app that draws its own toasts reads `toast.items` and calls `toast.act(id)` for the action.

### Keyboard: `shortcuts()`

Call it while the component is being set up. It listens on `window` until the component is destroyed.

```ts
import { shortcuts } from '@enekos/osagai';

shortcuts({
	'mod+k': () => (palette = !palette),
	'mod+s': () => d.dirty && save(),
	j: next,
	k: prev,
	'?': () => (help = true)
});
```

- `mod` is ⌘ on a Mac and Ctrl elsewhere. `ctrl`, `meta`, `alt` and `shift` mean exactly that key. Modifiers must match: `k` does not fire on Ctrl+K. Shift is ignored for symbols, so write `?`, not `shift+/`. Names: `esc`, `enter`, `space`, `tab`, `up`/`down`/`left`/`right`, `backspace`, `delete`.
- A key without a modifier is ignored while the focus is in a field, a contenteditable, or an open `Modal`, `Drawer`, `Menu` or listbox: those own the keyboard. A key with a modifier always fires.
- The handler gets the event and the default is prevented, unless the handler returns `false`. An event another handler already prevented is skipped.
- `enabled: () => boolean` pauses all of them. `keyboardBusy(target)` is the field-or-overlay test on its own, and `Kbd keys` formats the same strings for a help list.

### Clipboard: `copy()`

```svelte
<script>
	import { Button, copy, copied } from '@enekos/osagai';
</script>

<Button icon={copied(url) ? 'check' : 'copy'} onclick={() => copy(url, { toast: 'Link copied' })}>{copied(url) ? 'Copied' : 'Copy link'}</Button>
```

- `copy(text, { toast })` resolves to `true` or `false` and never throws. It toasts `Copied` unless `toast` is another text or `false`, and toasts the error if the browser refuses. Without the async clipboard API (an insecure origin) it copies through a hidden selection.
- `copied(text)` is reactive and true for 1.5s after that text was copied, so a row of copy buttons needs no state of its own. `copied()` is true after any copy.

### Reads: `query()`

`query()` is the read-side twin of `task()`. Call it while the component is being set up: it runs at once, reruns when anything it read changes (`ws` below), and keeps the last data while it reloads.

```svelte
<script>
	import { query, Skeleton, Empty, Notice, errorMessage } from '@enekos/osagai';
	const things = query(() => api.get(`/w/${ws}/things`).then((r) => r.items), { every: 5000 });
</script>

{#if things.error}
	<Notice tone="error">{errorMessage(things.error)}</Notice>
{:else if !things.loaded}
	<Skeleton />
{:else if things.data.length === 0}
	<Empty title="No things yet" />
{:else}
	…
{/if}
```

- `data`, `pending`, `loaded` and `error` are reactive. `loaded` turns true after the first successful load and stays true, so `pending` alone never hides what is already on screen.
- `reload()` fetches again and returns the result. Use `set(value)` when a save already returned the new object. It replaces the data, clears errors and restarts the polling interval if enabled.
- `pending` tracks only the latest load. A newer load or `set(value)` supersedes earlier reads. Their results and errors are ignored, and a superseded `reload()` resolves to `undefined`.
- `every: ms` polls, waiting for the previous response first and pausing while the tab is hidden. `enabled: () => boolean` stops the query (and the polling) while it is false.
- Errors stay inline in `error` so the page can show them where the data was. `toastErrors: true` toasts them as well.

### Unsaved changes: `draft()`

`draft()` watches a value and tells you whether it differs from the last snapshot. Nothing is set by hand.

```svelte
<script>
	import { draft } from '@enekos/osagai';
	let form = $state({ name: '', steps: [] });
	const d = draft(() => form);
	const save = task(async () => { await api.put('/things/1', form); d.commit(); }, { success: 'Saved' });
</script>

<Button variant="primary" loading={save.pending} disabled={!d.dirty} onclick={() => save()}>{d.dirty ? 'Save' : 'Saved'}</Button>
```

- `dirty` is derived by comparing a `$state.snapshot` of the value with the last committed one (`JSON.stringify` by default, or pass `equal`).
- Call `commit()` after loading the value and after each save.
- While dirty it answers `beforeunload`, so closing the tab asks first; `guard: false` turns that off. In-app navigation is the router's business, so the kit only exposes the predicate. In SvelteKit:

```ts
beforeNavigate((nav) => {
	if (!d.dirty || nav.type === 'leave' || !nav.to) return;
	nav.cancel();
	confirm({ title: 'Leave without saving?', confirmLabel: 'Leave' }).then((ok) => ok && goto(nav.to!.url));
});
```

## Tooltips

`Button` shows its `title` and an icon button's `label` as a tooltip. The same action works on anything:

```svelte
<span use:tooltip={'Filled by AI'}>…</span>
<span use:tooltip={{ text: col.description, side: 'bottom', delay: 500 }}>…</span>
```

It opens after a short hover (350ms) or on keyboard focus, flips to the side with room, closes on pointer leave, blur, pointer down and Escape, and ignores touch. While open it sets `aria-describedby` on the element, unless the text is already its `aria-label`. Tooltips render inside `<Overlays />`, like toasts, so pass an empty text to show nothing.

## Anchored panels

`Menu`, `ContextMenu`, `Popover` and `Combobox` place their panels with one action that you can use too:

```svelte
<script>
	import { anchor, Listbox, ListCursor } from '@enekos/osagai';
	let input = $state();
	const cursor = new ListCursor(() => items.length, { loop: true });
</script>

<input bind:this={input} onkeydown={(e) => cursor.keydown(e, (i) => pick(items[i]))} />
{#if open}
	<div class="pop" use:anchor={{ to: input, matchWidth: true, onoutside: close }}>
		<Listbox {items} bind:active={cursor.active} onpick={pick}>…</Listbox>
	</div>
{/if}
```

- `to` is an element, a `{ left, top, width, height }` box, or a `{ x, y }` point.
- The panel is `position: fixed`. It opens on `side` (`bottom` by default), flips when only the other side has room, clamps into the viewport with `margin` (8px), and moves with scroll and resize. `align` is `start` or `end`, `gap` is 4px, and `cover: true` lays it over the anchor rather than next to it.
- It sets `data-side` on the panel, plus `--o-anchor-room` (the height available) and `--o-anchor-width` for your CSS: `max-height: min(320px, var(--o-anchor-room))`.
- `onoutside` fires on a pointer down outside both the panel and the anchor element.
- An ancestor with `transform`, `filter` or `contain` becomes the containing block of a fixed element, so don't render an anchored panel inside one.

`placeBox(anchor, panel, viewport, options)` is the pure function behind it. `ListCursor` is the keyboard half: `active`, `index` (clamped to the current length, `-1` when empty), `move`, `to`, and `keydown(e, pick)`, which handles the arrows and Enter (plus Home/End with `homeEnd: true`) and returns whether it used the key.

## Behaviors

The interactions the components share are exported, so a custom control gets the same keyboard and pointer behavior as the kit's own.

### `use:roving` — one Tab stop per group

`Tabs`, `Segmented`, `Choice`, `Menu`, `ContextMenu` and `Accordion` all move focus with this action. Put it on the container and point `selector` at the items, including your disabled filter:

```svelte
<div role="toolbar" use:roving={{ selector: 'button:not(:disabled)', orientation: 'horizontal' }}>
```

- `orientation` is `both` (default), `horizontal` or `vertical`; movement wraps at the ends.
- `homeEnd: false` turns off Home/End. `activate: true` clicks the item after focusing it, so selection follows focus. `within: true` only moves when focus is already on an item.

### `Typeahead` + `matchTypeahead` — type-to-jump

`Menu` and `ContextMenu` jump to an item as you type its name. For your own list, feed keydowns to a `Typeahead` and match its query against your labels:

```ts
const typeahead = new Typeahead();
function onkeydown(e: KeyboardEvent) {
	const q = typeahead.key(e);            // null for shortcuts, IME input and a lone space
	if (q === null) return;
	e.preventDefault();
	const hit = matchTypeahead(labels, q, q.length === 1 ? at + 1 : Math.max(at, 0));
	if (hit >= 0) focusItem(hit);
}
```

The query resets after 500ms of pause, and a run of one letter stays a single letter, so `n` `n` cycles through the items starting with "n". Search from the current item for a growing query (it may still match) and from the next one for a fresh letter (so repeats cycle). `ListCursor` pairs with it for an activedescendant list: `cursor.to(matchTypeahead(labels, q))`.

### `use:drag` — pointer drags

The pointer half of `SplitView`'s divider. It reports from the drag start, not per event, and a press that never crosses `threshold` (3px) stays a click:

```svelte
<div use:drag={{ onmove: ({ dx, dy, x, y }) => move(dx, dy), onstart: () => (dragging = true), onend: () => (dragging = false) }} />
```

While a drag runs, text selection is suppressed and `pointermove`/`pointerup` are tracked on `window`, so the pointer may leave the element. Keyboard fallbacks belong to the consumer — see `SplitView`'s divider for the pattern.

### `Layer` — overlays that nest correctly

`Modal`, `Drawer`, `Popover` and `CommandPalette` share one layer stack. Escape reaches the top layer, the scroll lock survives nesting, and focus returns where it was. A custom overlay joins with one effect:

```ts
const layer = new Layer({ panel: () => panel, onescape: () => (open = false) });
$effect(() => {
	if (!open) return;
	return layer.show();   // stack + scroll lock + initial focus; the cleanup undoes it
});
```

```svelte
<svelte:window onkeydown={open ? (e: KeyboardEvent) => layer.keydown(e) : undefined} />
```

`layer.keydown` closes on Escape when topmost and traps Tab. Options: `scrollLock` (default true), `trap` (default true), `restoreFocus` (default true), `initialFocus(panel)` (default: `[autofocus]`, else the panel). A non-modal overlay passes `scrollLock: false, trap: false, restoreFocus: false` and still gets Escape ordering.

### `announce()` — say it to screen readers

`announce('3 rows selected')` writes to a shared polite live region. Use it for state changes that have no element of their own — a selection count, a drag result. Toasts and `SelectionBar` already announce themselves.

## Selection

`Selection` is the multi-select model with file-manager semantics: a plain click picks one, Ctrl/⌘ toggles, Shift selects the range from the last plain click (the anchor), Ctrl+Shift adds the range. It is reactive, so templates read it directly, and one instance can drive a table, a `Listbox` and a `SelectionBar` at once:

```svelte
<script lang="ts">
	import { Selection, SelectionBar, Table } from '@enekos/osagai';
	let { rows } = $props();
	const sel = new Selection(() => rows);
</script>

<Table framed>
	<tbody>
		{#each rows as row, i (row.id)}
			<tr
				aria-selected={sel.has(row)}
				class:selected={sel.has(row)}
				onclick={(e) => sel.click(row, i, e)}>
				…
			</tr>
		{/each}
	</tbody>
</Table>

<SelectionBar selection={sel} noun={['row', 'rows']}>
	<Button size="sm" onclick={() => archive(sel.values)}>Archive</Button>
</SelectionBar>
```

- `values` (the selected items, in click order), `size`, `empty`, `has(v)`, `set`, `clear`, and the interaction methods `pick`/`toggle`/`range`/`click` when you wire your own events.
- Values compare by identity, so rows need stable references (fine for `$state` arrays and query results).
- `Listbox` takes the same instance as its `selection` prop; `SelectionBar` shows `sel.size` and clears on Escape. `announce()` is there when a custom UI needs the count spoken.

## Virtual lists

`Virtualizer` windows a long list: you render `start`…`end` and two spacers, it keeps the scrollbar honest. Measured rows refine the estimate as they render.

```svelte
<script lang="ts">
	import { Virtualizer } from '@enekos/osagai';
	let { rows } = $props();
	const v = new Virtualizer(() => rows.length, { estimate: 37 });
</script>

<div class="scroller" bind:clientHeight={v.viewport} onscroll={(e) => (v.scrollTop = e.currentTarget.scrollTop)}>
	<table>
		<tbody>
			{#if v.padStart}<tr aria-hidden="true" style:height="{v.padStart}px"></tr>{/if}
			{#each rows.slice(v.start, v.end) as row, i (row.id)}
				<tr use:v.row={v.start + i}>…</tr>
			{/each}
			{#if v.padEnd}<tr aria-hidden="true" style:height="{v.padEnd}px"></tr>{/if}
		</tbody>
	</table>
</div>

<style>
	.scroller { max-height: 70vh; overflow: auto; }
</style>
```

- `estimate` is the row height before measuring; `overscan` (3) is how many extra rows render on each side.
- `use:v.row={index}` measures a rendered row (`measure(index, px)` does it by hand). Spacer rows need no measuring — keep them out of `use:v.row`.
- With `Table`, put the scroller styles on its wrapper or use your own markup as above; the class only needs the scroll event and the viewport height.

## Theming

Override any `--o-*` variable on `:root`, or on any element if you want to scope it:

```css
:root {
	--o-accent: #0f766e;
	--o-accent-2: #115e59;
	--o-radius: 6px;
	--o-shadow: none;
	--o-font: 'Inter', system-ui, sans-serif;
}
```

The tokens are: surfaces `--o-bg`, `--o-surface`, `--o-surface-2`, `--o-surface-3`; lines `--o-border`, `--o-border-strong`, `--o-line`; text `--o-text`, `--o-text-2`, `--o-text-3`, `--o-ink`; accents `--o-accent*`, `--o-mark*`, `--o-ok*`, `--o-warn*`, `--o-danger*`; shape `--o-radius`, `--o-radius-lg`, `--o-shadow*`, `--o-control-h`, `--o-control-h-sm`; motion `--o-duration-fast` (80ms), `--o-duration` (150ms), `--o-duration-slow` (250ms), `--o-ease-out` and `--o-ease-spring` (a `linear()` spring that overshoots a little); a ten-colour chart palette `--o-c1`…`--o-c10`.

When customizing a theme, pair `--o-accent` and its hover color `--o-accent-2` with `--o-accent-ink`, `--o-mark` with `--o-mark-ink`, and `--o-danger` with `--o-danger-ink`. The built-in dark theme uses dark text on lighter accent and danger fills.

## Layout of the source

```
src/lib/
  components/
    actions/    Button, Chip, Menu, MenuItem, MenuSeparator, ContextMenu, SelectionBar
    forms/      Field, Input, Textarea, Select, Combobox, Listbox, DatePicker, Checkbox, Switch, RadioGroup, Choice, Rating, Slider, Tabs, Segmented, Dropzone
    overlays/   Modal, Drawer, Popover, CommandPalette, Overlays
    layout/     Page, Card, Tile, Table, SplitView, Collapsible, Accordion
    feedback/   Notice, Empty, Spinner, Skeleton, QueryError, TopProgress
    display/    Badge, Stat, Avatar, AvatarGroup, Kbd, Icon, CodeView, Prose, DescriptionList, Progress, Meter, StackedBar
    navigation/ Breadcrumbs
  actions/      anchor, tooltip, roving, drag
  state/        toast, dialog, tooltip, task, query, draft, cursor, selection, virtual, shortcuts, clipboard (runes, .svelte.ts)
  context/      field, menu and accordion context keys
  utils/        icons, options, errors, position, focus, keys, typeahead, layer, announce
  styles/       theme.css, base.css
```

## Develop

```sh
pnpm install
pnpm test     # vitest: state logic + mounted components (jsdom)
pnpm check    # svelte-check
pnpm lint     # eslint: strict + stylistic type-checked TypeScript, Svelte rules
pnpm build    # svelte-package → dist/
pnpm test:consumer          # build and exercise the packed library with the locked Svelte version
pnpm test:consumer minimum  # repeat with the minimum supported compiler and runtime
```

MIT.
