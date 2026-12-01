import { trapTab } from './focus.js';

export interface LayerOptions {
	/** The dialog element, once rendered. */
	panel: () => HTMLElement | undefined;
	/** Escape pressed while this is the topmost layer. */
	onescape: () => void;
	/** Lock body scroll while shown. Default true. */
	scrollLock?: boolean;
	/** Keep Tab inside the panel. Default true. */
	trap?: boolean;
	/** Restore focus to the previously focused element on hide. Default true. */
	restoreFocus?: boolean;
	/** Where to put focus on show; defaults to [autofocus] inside the panel, else the panel. */
	initialFocus?: (panel: HTMLElement) => HTMLElement | null | undefined;
}

// One stack for every overlay in the app, so Escape and scroll-lock agree on
// which layer is on top even when a Drawer and a Modal nest.
const stack: symbol[] = [];
let locks = 0;
let savedOverflow = '';

export class Layer {
	readonly #opts: LayerOptions;
	#id: symbol | undefined;
	#before: HTMLElement | null = null;

	constructor(opts: LayerOptions) {
		this.#opts = opts;
	}

	/** This layer is the one Escape belongs to. */
	get top(): boolean {
		return this.#id !== undefined && stack.at(-1) === this.#id;
	}

	/** Register the layer until the returned cleanup runs (one $effect run). */
	show(): () => void {
		const id = Symbol('layer');
		this.#id = id;
		this.#before = document.activeElement as HTMLElement | null;
		const lock = this.#opts.scrollLock !== false;
		if (lock) {
			if (locks === 0) savedOverflow = document.body.style.overflow;
			locks++;
			document.body.style.overflow = 'hidden';
		}
		stack.push(id);
		requestAnimationFrame(() => {
			const panel = this.#opts.panel();
			if (!panel || panel.contains(document.activeElement)) return;
			(this.#opts.initialFocus?.(panel) ?? panel.querySelector<HTMLElement>('[autofocus]') ?? panel).focus();
		});
		return () => {
			if (this.#id === id) this.#id = undefined;
			const at = stack.indexOf(id);
			if (at >= 0) stack.splice(at, 1);
			if (lock) {
				locks--;
				if (locks === 0) document.body.style.overflow = savedOverflow;
			}
			if (this.#opts.restoreFocus !== false) this.#before?.focus();
		};
	}

	/** Route a keydown from a window handler: Escape closes only the topmost layer, Tab stays trapped. */
	keydown(e: KeyboardEvent): void {
		if (!this.top) return;
		if (e.key === 'Escape') {
			e.stopPropagation();
			this.#opts.onescape();
			return;
		}
		const panel = this.#opts.panel();
		if (e.key === 'Tab' && this.#opts.trap !== false && panel) trapTab(e, panel);
	}
}
