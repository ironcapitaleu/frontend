/**
 * Returns `true` while the reader has text selected. A drag that selects a
 * figure to copy it also ends in a click, so a click handler that opens a view
 * checks this first.
 */
export function selectsText(): boolean {
	return window.getSelection()?.isCollapsed === false;
}
