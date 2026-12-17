import { SvelteMap } from 'svelte/reactivity';

export interface VirtualOptions {
	/** Row height in px before a row is measured. */
	estimate: number;
	/** Extra rows rendered on each side of the viewport. Default 3. */
	overscan?: number;
}

/**
 * Windowing for a long list: which rows to render, and the spacer sizes that keep the
 * scrollbar honest. Drive `scrollTop` from the container's scroll event and `viewport`
 * from its height; render `start`…`end` and pad with `padStart`/`padEnd`.
 */
export class Virtualizer {
	scrollTop = $state(0);
	viewport = $state(0);
	readonly #count: () => number;
	readonly #estimate: number;
	readonly #overscan: number;
	readonly #measured = new SvelteMap<number, number>();

	constructor(count: () => number, options: VirtualOptions) {
		this.#count = count;
		this.#estimate = options.estimate;
		this.#overscan = options.overscan ?? 3;
	}

	readonly #offsets = $derived.by(() => {
		const n = this.#count();
		const out = new Array<number>(n + 1);
		out[0] = 0;
		for (let i = 0; i < n; i++) out[i + 1] = (out[i] ?? 0) + (this.#measured.get(i) ?? this.#estimate);
		return out;
	});

	/** Total scroll height of every row. */
	get total(): number {
		return this.#offsets.at(-1) ?? 0;
	}

	/** First index to render. */
	get start(): number {
		return Math.max(0, this.#rowAt(this.scrollTop) - this.#overscan);
	}

	/** End index (exclusive) to render. */
	get end(): number {
		return Math.min(this.#count(), this.#rowAt(this.scrollTop + this.viewport) + 1 + this.#overscan);
	}

	/** Height in px of the spacer above the rendered rows. */
	get padStart(): number {
		return this.#offsets[this.start] ?? 0;
	}

	/** Height in px of the spacer below the rendered rows. */
	get padEnd(): number {
		return this.total - (this.#offsets[this.end] ?? 0);
	}

	/** Scroll offset of a row's top edge. */
	offset(index: number): number {
		return this.#offsets[index] ?? 0;
	}

	/** Record a row's real height; the estimate covers the rest. */
	measure(index: number, px: number): void {
		if (px > 0 && this.#measured.get(index) !== px) this.#measured.set(index, px);
	}

	/** Svelte action form of `measure`: `<tr use:v.row={i}>`. */
	row = (node: HTMLElement, index: number): { update: (next: number) => void; destroy: () => void } => {
		let current = index;
		const measure = () => this.measure(current, node.getBoundingClientRect().height);
		measure();
		const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
		observer?.observe(node, { box: 'border-box' });
		return {
			update(next) {
				current = next;
				measure();
			},
			destroy() { observer?.disconnect(); }
		};
	};

	/** Last row whose top edge is at or above `y`. */
	#rowAt(y: number): number {
		const offs = this.#offsets;
		let lo = 0;
		let hi = offs.length - 2;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if ((offs[mid] ?? 0) <= y) lo = mid;
			else hi = mid - 1;
		}
		return lo;
	}
}
