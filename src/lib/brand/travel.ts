/** The two pages between which the mark and the search travel. */
export type TravelPath = "/" | "/screener";

/** A place on the page, in CSS pixels from the top left corner of the window. */
export interface Place {
	readonly left: number;
	readonly top: number;
	readonly width: number;
}

/** Where the traveling parts rest on the two pages. */
export interface TravelPlaces {
	/** The large mark on the home page, and the small mark in the header. */
	readonly mark: { readonly home: Place; readonly screener: Place };
	/** The search on each page. */
	readonly search: { readonly home: Place; readonly screener: Place };
}

/** One keyframe per moving part. Each offset counts from the place where the part rests. */
export interface TravelPose {
	/** The large mark. Its origin is its top left corner. */
	readonly mark: {
		readonly transform: string;
		readonly transformOrigin: string;
	};
	/** The name and the line under it. */
	readonly words: { readonly transform: string; readonly opacity: number };
	/** The search of the home page, which stands centered in its row. */
	readonly search: { readonly transform: string; readonly width: string };
	/** The title of the screener. */
	readonly title: { readonly transform: string; readonly opacity: number };
	/** The results of the screener. */
	readonly results: { readonly transform: string; readonly opacity: number };
	/** The footer of the site, which leaves as the results arrive. */
	readonly footer: { readonly opacity: number };
}

/** The time of a full travel, in milliseconds. */
const FULL_TIME = { phone: 1000, desktop: 1150 };

/** The shortest share of the full time that a travel takes after a turn. */
const SHORTEST_SHARE = 0.45;

/** Enough straight steps that the curve of the mark reads as a curve. */
const STEPS = 28;

/** Reports whether the mark can travel from or to `path`. */
export function isTravelPath(path: string): path is TravelPath {
	return path === "/" || path === "/screener";
}

/** Reports whether a change from one path to the other is a travel. */
export function isTravel(from: string, to: string): boolean {
	return from !== to && isTravelPath(from) && isTravelPath(to);
}

/**
 * Returns the share of the full time that a travel takes from `from` to `to`.
 * Both are progress values: 0 is the home page, 1 the screener.
 */
export function travelShare(from: number, to: number): number {
	return Math.max(SHORTEST_SHARE, Math.abs(to - from));
}

/** Returns the duration of a travel in milliseconds. A turn on the way makes it shorter. */
export function travelDuration(
	from: number,
	to: number,
	isPhone: boolean,
): number {
	return (
		(isPhone ? FULL_TIME.phone : FULL_TIME.desktop) * travelShare(from, to)
	);
}

/** Returns the pose of every part at `progress`: 0 is the home page, 1 the screener. */
export function travelPose(
	progress: number,
	{ mark, search }: TravelPlaces,
): TravelPose {
	const scale = (mark.screener.width / mark.home.width) ** progress;
	const across = progress ** 1.6;
	const up = 1 - (1 - progress) ** 1.6;
	const searchDrop = (search.screener.top - search.home.top) * progress;
	const title = easedPart(progress, 0.62, 1);
	const results = easedPart(progress, 0.4, 1);
	return {
		mark: {
			transform: `${shift(
				(mark.screener.left - mark.home.left) * across,
				(mark.screener.top - mark.home.top) * up,
			)} scale(${scale.toFixed(4)})`,
			transformOrigin: "0 0",
		},
		words: {
			transform: shift(0, searchDrop),
			opacity: 1 - easedPart(progress, 0, 0.34),
		},
		search: {
			// The search stays centered while its width changes, so its center moves.
			transform: shift(
				(centerOf(search.screener) - centerOf(search.home)) * progress,
				searchDrop,
			),
			width: `${between(search.home.width, search.screener.width, progress).toFixed(2)}px`,
		},
		title: { transform: shift(0, (1 - title) * 14), opacity: title },
		results: { transform: shift(0, (1 - results) * 36), opacity: results },
		footer: { opacity: 1 - easedPart(progress, 0, 0.6) },
	};
}

/** Returns the poses of a travel in even steps, the first and the last one included. */
export function travelPoses(
	from: number,
	to: number,
	places: TravelPlaces,
): TravelPose[] {
	return Array.from({ length: STEPS + 1 }, (_, step) =>
		travelPose(between(from, to, step / STEPS), places),
	);
}

/** Returns the value at `progress` on the way from `from` to `to`. */
export function between(from: number, to: number, progress: number): number {
	return from + (to - from) * progress;
}

/** Runs from 0 to 1 while `progress` runs from `start` to `end`, with soft ends. */
function easedPart(progress: number, start: number, end: number): number {
	const part = Math.min(1, Math.max(0, (progress - start) / (end - start)));
	return part * part * (3 - 2 * part);
}

function centerOf({ left, width }: Place): number {
	return left + width / 2;
}

function shift(x: number, y: number): string {
	return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
}
