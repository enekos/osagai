let region: HTMLElement | undefined;

/** Read a short message to screen readers through a shared polite live region. */
export function announce(message: string): void {
	if (typeof document === 'undefined') return;
	if (!region?.isConnected) {
		region = document.createElement('div');
		region.setAttribute('role', 'status');
		region.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
		document.body.appendChild(region);
	}
	region.textContent = '';
	// Set on the next frame so a repeated message is read again.
	requestAnimationFrame(() => {
		if (region) region.textContent = message;
	});
}
