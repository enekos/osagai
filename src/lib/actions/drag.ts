import type { Action } from 'svelte/action';

export interface DragDelta {
	/** Pixels from the drag start. */
	dx: number;
	dy: number;
	/** Pointer position on the page. */
	x: number;
	y: number;
	event: PointerEvent;
}

export interface DragOptions {
	/** Pixels of movement before the drag starts, so a click stays a click. Default 3. */
	threshold?: number;
	/** Start on pointerdown with no threshold: `onstart` fires at once and every move counts (click-to-position controls). */
	immediate?: boolean;
	onstart?: (event: PointerEvent) => void;
	onmove: (delta: DragDelta) => void;
	onend?: (delta: { dx: number; dy: number }) => void;
}

let selectionLocks = 0;
let previousSelection = '';

/** Pointer drag with capture-by-listener and a start threshold. Keyboard fallbacks belong to the consumer. */
export const drag: Action<HTMLElement, DragOptions> = (node, initial) => {
	let opts = initial;
	let cancel: (() => void) | undefined;

	function onpointerdown(down: PointerEvent) {
		if (down.button !== 0 || cancel) return;
		const startX = down.clientX;
		const startY = down.clientY;
		let started = false;
		const start = () => {
			started = true;
			if (selectionLocks++ === 0) previousSelection = document.body.style.userSelect;
			document.body.style.userSelect = 'none';
			opts.onstart?.(down);
		};
		const move = (event: PointerEvent) => {
			if (event.pointerId !== down.pointerId) return;
			const dx = event.clientX - startX;
			const dy = event.clientY - startY;
			if (!started) {
				if (Math.hypot(dx, dy) < (opts.threshold ?? 3)) return;
				start();
			}
			if (cancel) opts.onmove({ dx, dy, x: event.clientX, y: event.clientY, event });
		};
		const cleanup = () => {
			cancel = undefined;
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
			if (started && --selectionLocks === 0) document.body.style.userSelect = previousSelection;
		};
		const up = (event: PointerEvent) => {
			if (event.pointerId !== down.pointerId) return;
			cleanup();
			if (!started) return;
			opts.onend?.({ dx: event.clientX - startX, dy: event.clientY - startY });
		};
		cancel = cleanup;
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
		if (opts.immediate) start();
	}

	node.addEventListener('pointerdown', onpointerdown);
	return {
		update(next: DragOptions) {
			opts = next;
		},
		destroy() {
			node.removeEventListener('pointerdown', onpointerdown);
			cancel?.();
		}
	};
};
