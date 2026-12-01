const RESET_MS = 500;

/** Next label starting with `query`, searching from index `from` and wrapping. -1 when nothing matches. */
export function matchTypeahead(labels: readonly string[], query: string, from = 0): number {
	const q = query.toLowerCase();
	const n = labels.length;
	for (let k = 0; k < n; k++) {
		const i = (((from + k) % n) + n) % n;
		if (labels[i]?.trim().toLowerCase().startsWith(q)) return i;
	}
	return -1;
}

/** Accumulates printable keys into a search query, resetting after a short pause. */
export class Typeahead {
	#buffer = '';
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** Feed a keydown; returns the query to match when the key is printable text, else null. */
	key(e: KeyboardEvent): string | null {
		if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return null;
		if (e.key === ' ' && this.#buffer === '') return null; // a lone space activates the focused item; it only joins a running query
		this.#buffer += e.key.toLowerCase();
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.reset(), RESET_MS);
		// A run of the same letter cycles through its matches instead of narrowing.
		const first = this.#buffer.charAt(0);
		return this.#buffer.length > 1 && this.#buffer === first.repeat(this.#buffer.length) ? first : this.#buffer;
	}

	reset(): void {
		this.#buffer = '';
		clearTimeout(this.#timer);
	}
}
