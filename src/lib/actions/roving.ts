import type { Action } from 'svelte/action';

export interface RovingOptions {
	/** Items to move through, found inside the node. Include the disabled filter, e.g. `'[role="tab"]:not(:disabled)'`. */
	selector: string;
	/** Which arrow keys move. Default 'both'. */
	orientation?: 'horizontal' | 'vertical' | 'both';
	/** Home/End jump to the first/last item. Default true. */
	homeEnd?: boolean;
	/** Click the item after focusing it, so selection follows focus. Default false. */
	activate?: boolean;
	/** Only move when focus is already on an item. Default false. */
	within?: boolean;
}

const DEFAULTS = { orientation: 'both', homeEnd: true, activate: false, within: false } as const;

/** One Tab stop per group: arrow keys (and Home/End) move focus between the items matched by `selector`, wrapping at the ends. */
export const roving: Action<HTMLElement, RovingOptions> = (node, initial) => {
	let opts = { ...DEFAULTS, ...initial };

	function onkeydown(e: KeyboardEvent) {
		const horizontal = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && opts.orientation !== 'vertical';
		const vertical = (e.key === 'ArrowUp' || e.key === 'ArrowDown') && opts.orientation !== 'horizontal';
		const jump = opts.homeEnd && (e.key === 'Home' || e.key === 'End');
		if (!horizontal && !vertical && !jump) return;
		const list = [...node.querySelectorAll<HTMLElement>(opts.selector)];
		if (!list.length) return;
		// Real keydowns target the focused element; synthetic ones may not, so fall back to the event target.
		let at = list.indexOf(document.activeElement as HTMLElement);
		if (at < 0 && e.target instanceof HTMLElement) at = list.indexOf(e.target);
		if (at < 0 && opts.within) return;
		e.preventDefault();
		const fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown';
		const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : fwd ? (at + 1 + list.length) % list.length : (at - 1 + list.length) % list.length;
		list[next]?.focus();
		if (opts.activate) list[next]?.click();
	}

	node.addEventListener('keydown', onkeydown);
	return {
		update(next: RovingOptions) {
			opts = { ...DEFAULTS, ...next };
		},
		destroy() {
			node.removeEventListener('keydown', onkeydown);
		}
	};
};
