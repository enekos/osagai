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

/** Pointer drag with capture-by-listener and a start threshold. Keyboard fallbacks belong to the consumer. */
export const drag: Action<HTMLElement, DragOptions> = (node, initial) => {
	let opts = initial;

	function onpointerdown(down: PointerEvent) {
		if (down.button !== 0) return;
		const startX = down.clientX;
		const startY = down.clientY;
		let started = false;
		let select = '';
		const start = () => {
			started = true;
			select = document.body.style.userSelect;
			document.body.style.userSelect = 'none';
			opts.onstart?.(down);
		};
		if (opts.immediate) start();
		const move = (event: PointerEvent) => {
			const dx = event.clientX - startX;
			const dy = event.clientY - startY;
			if (!started) {
				if (Math.hypot(dx, dy) < (opts.threshold ?? 3)) return;
				start();
			}
			opts.onmove({ dx, dy, x: event.clientX, y: event.clientY, event });
		};
		const up = (event: PointerEvent) => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
			if (!started) return;
			document.body.style.userSelect = select;
			opts.onend?.({ dx: event.clientX - startX, dy: event.clientY - startY });
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	}

	node.addEventListener('pointerdown', onpointerdown);
	return {
		update(next: DragOptions) {
			opts = next;
		},
		destroy() {
			node.removeEventListener('pointerdown', onpointerdown);
		}
	};
};
