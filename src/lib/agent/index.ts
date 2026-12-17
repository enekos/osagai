import { tick } from 'svelte';
import { confirm } from '../state/dialog.svelte.js';

type Target =
	| { component: 'input'; node: HTMLInputElement; label: string; eligible: () => boolean }
	| { component: 'button'; node: HTMLButtonElement; label: string };

export type SnapshotItem =
	| { ref: string; label: string; component: 'input'; value: string; actions: ['setValue'] }
	| { ref: string; label: string; component: 'button'; actions: ['press'] };

export type BridgeStep =
	| { ref: string; action: 'setValue'; args: [string] }
	| { ref: string; action: 'press' };

export type ActResult = { ok: true; completed: number } | { ok: false; completed: number; error: string };

export interface Bridge {
	input(label: string): (node: HTMLInputElement) => () => void;
	button(label: string): (node: HTMLButtonElement) => () => void;
	snapshot(): SnapshotItem[];
	query(filter: { text?: string; kind?: Target['component'] }): SnapshotItem[];
	act(request: { steps: readonly BridgeStep[] }): Promise<ActResult>;
}

const agentEvents = new WeakSet<Event>();

/** Returns `'agent'` for events dispatched by the bridge, `undefined` otherwise; native callbacks receive the tagged event. */
export function changeSource(event: Event): 'agent' | undefined {
	return agentEvents.has(event) ? 'agent' : undefined;
}

function oneString(args: unknown): args is [string] {
	return Array.isArray(args) && args.length === 1 && typeof args[0] === 'string';
}

function dispatch(node: HTMLElement, event: Event): void {
	agentEvents.add(event);
	node.dispatchEvent(event);
}

function available(target: Target): boolean {
	const { node } = target;
	if (!node.isConnected || node.matches(':disabled') || node.closest('[inert], [hidden], [aria-hidden="true"]') || !node.getClientRects().length) return false;
	if (getComputedStyle(node).visibility !== 'visible') return false;
	return target.component === 'button' || (!target.node.readOnly && target.eligible());
}

/** Creates a page-local pilot over explicitly enrolled controls. Mount `Overlays` once for the human confirmation dialog. */
export function createBridge(): Bridge {
	const targets = new Map<string, Target>();
	let next = 0;

	function register(target: Target) {
		if (!target.label.trim()) throw new Error('A bridge control requires a label');
		const ref = `c${++next}`;
		targets.set(ref, target);
		return () => { targets.delete(ref); };
	}

	function enrollInput(label: string, node: HTMLInputElement) {
		if ((node.type !== 'text' && node.type !== 'search') || /(?:password|one-time-code|cc-)/i.test(node.autocomplete)) {
			return () => undefined;
		}
		let eligible = true;
		function revoke() {
			eligible = false;
			observer.disconnect();
		}
		const observer = new MutationObserver(revoke);
		const remove = register({
			component: 'input', label, node,
			eligible: () => {
				if (observer.takeRecords().length) revoke();
				return eligible;
			}
		});
		observer.observe(node, { attributes: true, attributeFilter: ['type', 'autocomplete'] });
		return () => {
			observer.disconnect();
			remove();
		};
	}

	function snapshot(): SnapshotItem[] {
		return [...targets].filter(([, target]) => available(target))
			.sort(([, a], [, b]) => a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)
			.map(([ref, target]) => target.component === 'input'
				? { ref, label: target.label, component: 'input', value: target.node.value, actions: ['setValue'] }
				: { ref, label: target.label, component: 'button', actions: ['press'] });
	}

	async function perform(step: BridgeStep): Promise<string | undefined> {
		const target = targets.get(step.ref);
		if (!target || !available(target)) return 'Control unavailable';
		if (step.action === 'setValue' && target.component === 'input') {
			if (!oneString(step.args)) return 'Expected one text value';
			if (target.node.value === step.args[0]) return undefined;
			target.node.value = step.args[0];
			dispatch(target.node, new Event('input', { bubbles: true, composed: true }));
			dispatch(target.node, new Event('change', { bubbles: true }));
		} else if (step.action === 'press' && target.component === 'button') {
			const allowed = await confirm({ title: `Allow the agent to press “${target.label}”?`, confirmLabel: 'Allow', danger: false });
			if (!allowed) return 'User declined';
			if (targets.get(step.ref) !== target || !available(target)) return 'Control unavailable';
			dispatch(target.node, new MouseEvent('click', { bubbles: true, cancelable: true, composed: true }));
		} else {
			return 'Action unavailable';
		}
		await tick();
		return undefined;
	}

	return {
		input: (label) => (node) => enrollInput(label, node),
		button: (label) => (node) => register({ component: 'button', node, label }),
		snapshot,
		query: ({ text = '', kind }) => snapshot().filter(item => (!kind || item.component === kind) && item.label.toLowerCase().includes(text.toLowerCase())),
		async act({ steps }) {
			let completed = 0;
			for (const step of steps) {
				const error = await perform(step);
				if (error) return { ok: false, completed, error };
				completed++;
			}
			return { ok: true, completed };
		}
	};
}
