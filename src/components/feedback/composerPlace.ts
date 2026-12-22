import type { CSSProperties } from "react";

import type { Area } from "@/lib/feedback/markCapture";

/** The width of the composer on a wide screen, in pixels. Its three kinds fit on one line. */
export const COMPOSER_WIDTH = 390;
/** The gap between the screen edge, a mark and the composer, in pixels. */
export const GAP = 12;

/** The screen and the sizes that decide where the composer sits, in pixels. */
export interface ComposerRoom {
	/** The width of the page without its scrollbar, and the height of the window. */
	readonly screen: { readonly width: number; readonly height: number };
	/** The height of the composer with its buttons. */
	readonly composerHeight: number;
	/** The room the feedback bar takes at the bottom of the screen, its gap included. */
	readonly barRoom: number;
	/** Whether the composer docks above the bar, as on a phone. */
	readonly isDocked: boolean;
}

/**
 * Where the composer sits for a mark at `rect`. It opens under the mark, or above a mark that
 * sits low on the screen, when it fits there. A mark that leaves no room on either side, such as
 * one taller than the screen, gets the composer over the mark, above the bar. On a phone it docks
 * above the bar. The composer opens on the screen whenever the screen is taller than the
 * composer, the bar, and a gap together.
 */
export function composerPlace(rect: Area, room: ComposerRoom): CSSProperties {
	const { screen, composerHeight, barRoom } = room;
	if (room.isDocked) {
		return { left: GAP, right: GAP, bottom: barRoom };
	}
	const left = Math.min(
		Math.max(rect.right - COMPOSER_WIDTH, GAP),
		screen.width - COMPOSER_WIDTH - GAP,
	);
	const top = Math.max(rect.bottom + GAP / 2, GAP);
	const fitsBelow = top + composerHeight <= screen.height - barRoom;
	const bottom = Math.max(screen.height - rect.top + GAP / 2, barRoom);
	const fitsAbove = bottom + composerHeight <= screen.height - GAP;
	const sitsLow = rect.bottom > screen.height * 0.6;
	if (fitsBelow && !(sitsLow && fitsAbove)) {
		return { left, width: COMPOSER_WIDTH, top };
	}
	if (fitsAbove) {
		return { left, width: COMPOSER_WIDTH, bottom };
	}
	return { left, width: COMPOSER_WIDTH, bottom: barRoom };
}
