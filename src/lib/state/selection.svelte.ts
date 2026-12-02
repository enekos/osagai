export interface SelectionMods {
	shiftKey?: boolean;
	metaKey?: boolean;
	ctrlKey?: boolean;
}

/**
 * A multi-selection with file-manager semantics: plain click picks one, mod toggles,
 * shift selects the range from the anchor, mod+shift adds the range.
 * Values compare by identity, so rows need stable references.
 */
export class Selection<T> {
	values = $state.raw<T[]>([]);
	readonly #items: () => readonly T[];
	#anchor: number | undefined;

	constructor(items: () => readonly T[], initial: T[] = []) {
		this.#items = items;
		this.values = [...initial];
	}

	get size(): number {
		return this.values.length;
	}

	get empty(): boolean {
		return this.values.length === 0;
	}

	has(value: T): boolean {
		return this.values.includes(value);
	}

	set(values: T[]): void {
		this.values = [...values];
	}

	clear(): void {
		this.values = [];
		this.#anchor = undefined;
	}

	/** Select exactly this one. */
	pick(value: T, index: number): void {
		this.values = [value];
		this.#anchor = index;
	}

	/** Add this one, or remove it when already selected. */
	toggle(value: T, index: number): void {
		this.values = this.has(value) ? this.values.filter((v) => v !== value) : [...this.values, value];
		this.#anchor = index;
	}

	/** Select the span from the anchor to `to`, replacing the selection (or adding to it). The anchor stays put. */
	range(to: number, additive = false): void {
		const items = this.#items();
		if (!items.length) return;
		const anchor = Math.max(0, Math.min(this.#anchor ?? to, items.length - 1));
		const end = Math.max(0, Math.min(to, items.length - 1));
		const span = items.slice(Math.min(anchor, end), Math.max(anchor, end) + 1);
		this.values = additive ? [...this.values, ...span.filter((v) => !this.has(v))] : [...span];
	}

	/** The whole interaction in one call: plain picks, mod toggles, shift ranges, mod+shift adds the range. */
	click(value: T, index: number, mods: SelectionMods = {}): void {
		const mod = mods.metaKey === true || mods.ctrlKey === true;
		if (mods.shiftKey && this.#anchor !== undefined) {
			this.range(index, mod);
			return;
		}
		if (mod) this.toggle(value, index);
		else this.pick(value, index);
	}
}
