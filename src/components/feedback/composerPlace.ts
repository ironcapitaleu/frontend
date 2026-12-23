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
 * sits low on the screen, when it fits there. A mark that is too tall for both, such as a chart,
 * gets the composer beside it: on its right, or on its left when only that side has room. Only a
 * mark that leaves no room on any side gets the composer over it, at the end of the screen with
 * more free room. On a phone it docks above the bar. The composer opens on the screen whenever
 * the screen is taller than the composer, the bar, and a gap together.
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
	const beside = leftBeside(rect, screen.width);
	if (beside !== null) {
		const lowestTop = screen.height - barRoom - composerHeight;
		return {
			left: beside,
			width: COMPOSER_WIDTH,
			top: Math.max(Math.min(rect.top, lowestTop), GAP),
		};
	}
	const roomAbove = Math.max(rect.top - GAP, 0);
	const roomBelow = Math.max(screen.height - barRoom - rect.bottom, 0);
	return roomAbove > roomBelow
		? { left, width: COMPOSER_WIDTH, top: GAP }
		: { left, width: COMPOSER_WIDTH, bottom: barRoom };
}

/**
 * The left edge of a composer beside the mark, or `null` when neither side has room for it. A mark
 * that a wide table scrolled past the side of the screen counts as ending at that side, so the
 * composer stays on the screen.
 */
function leftBeside(rect: Area, screenWidth: number): number | null {
	const onTheRight = Math.max(rect.right, 0) + GAP;
	if (onTheRight + COMPOSER_WIDTH <= screenWidth - GAP) {
		return onTheRight;
	}
	const onTheLeft = Math.min(rect.left, screenWidth) - GAP - COMPOSER_WIDTH;
	return onTheLeft >= GAP ? onTheLeft : null;
}
