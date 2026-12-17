import { trapTab } from './focus.js';

export interface LayerOptions {
	/** The dialog element, once rendered. */
	panel: () => HTMLElement | undefined;
	/** Element that participates in stacking, when the panel has a positioned wrapper. */
	surface?: () => HTMLElement | null | undefined;
	/** Escape pressed while this is the topmost layer. */
	onescape: () => void;
	/** Lock body scroll while shown. Default true. */
	scrollLock?: boolean;
	/** Keep Tab inside the panel. Default true. */
	trap?: boolean;
	/** Restore focus to the previously focused element on hide. Default true. */
	restoreFocus?: boolean;
	/** Where to put focus on show; defaults to `[autofocus]` inside the panel, else the panel. */
	initialFocus?: (panel: HTMLElement) => HTMLElement | null | undefined;
}

// One stack for every overlay in the app, so Escape and scroll-lock agree on
// which layer is on top even when a Drawer and a Modal nest.
interface OpenLayer {
	panel: () => HTMLElement | undefined;
	before: HTMLElement | null;
	level: number;
}
const stack: OpenLayer[] = [];
let locks = 0;
let savedOverflow = '';

export class Layer {
	readonly #opts: LayerOptions;
	#entry: OpenLayer | undefined;

	constructor(opts: LayerOptions) {
		this.#opts = opts;
	}

	/** Whether this is the topmost layer, the one Escape belongs to. */
	get top(): boolean {
		return this.#entry !== undefined && stack.at(-1) === this.#entry;
	}

	/** Register the layer until the returned cleanup runs (one $effect run). */
	show(): () => void {
		const panel = this.#opts.panel;
		const surface = this.#opts.surface?.() ?? panel();
		const previousZ = surface?.style.zIndex ?? '';
		const base = surface ? Number.parseInt(getComputedStyle(surface).zIndex, 10) || 0 : 0;
		const parent = stack.at(-1);
		const entry = { panel, before: document.activeElement as HTMLElement | null, level: Math.max(base, parent ? parent.level + 1 : base) };
		this.#entry = entry;
		if (surface && parent) surface.style.zIndex = String(entry.level);
		const lock = this.#opts.scrollLock !== false;
		if (lock) {
			if (locks === 0) savedOverflow = document.body.style.overflow;
			locks++;
			document.body.style.overflow = 'hidden';
		}
		stack.push(entry);
		const frame = requestAnimationFrame(() => {
			const target = panel();
			if (stack.at(-1) !== entry || !target || target.contains(document.activeElement)) return;
			(this.#opts.initialFocus?.(target) ?? target.querySelector<HTMLElement>('[autofocus]') ?? target).focus();
		});
		return () => {
			const at = stack.indexOf(entry);
			if (at < 0) return;
			const wasTop = at === stack.length - 1;
			const child = stack[at + 1];
			if (child && (!child.before?.isConnected || surface?.contains(child.before))) child.before = entry.before;
			stack.splice(at, 1);
			if (this.#entry === entry) this.#entry = undefined;
			cancelAnimationFrame(frame);
			if (surface && parent) surface.style.zIndex = previousZ;
			if (lock) {
				locks--;
				if (locks === 0) document.body.style.overflow = savedOverflow;
			}
			if (wasTop && this.#opts.restoreFocus !== false) {
				const remaining = stack.at(-1)?.panel();
				const before = entry.before;
				if (before?.isConnected && (!remaining || remaining.contains(before))) before.focus();
				else remaining?.focus();
			}
		};
	}

	/** Route a keydown from a window handler: Escape closes only the topmost layer, Tab stays trapped. */
	keydown(e: KeyboardEvent): void {
		if (!this.top || e.isComposing) return;
		if (e.key === 'Escape') {
			e.stopPropagation();
			this.#opts.onescape();
			return;
		}
		const panel = this.#opts.panel();
		if (e.key === 'Tab' && this.#opts.trap !== false && panel) trapTab(e, panel);
	}
}
