import * as React from "react";

/** The opacity of a faded series: its marks and its legend swatch (DESIGN.md §3 "Focus"). */
export const FADED_OPACITY = 0.25;

/** The opacity of the other parts while the pointer reads one part, such as a bar or a slice. */
export const FADED_PART_OPACITY = 0.4;

/** The class that fades a group of marks, such as the layer of a line. It equals {@link FADED_OPACITY}. */
export const FADED_CLASS = "opacity-25";

/** The classes that fade a mark or a swatch in 150 ms, or at once with reduced motion. */
export const FADE_TRANSITION =
	"transition-opacity duration-150 motion-reduce:transition-none";

/** The width of a line, in px (DESIGN.md §3 "Marks"). */
export const LINE_WIDTH = 2;

/** The classes that draw a lifted line 3 px wide (DESIGN.md §3 "Focus"). */
export const LIFTED_LINE_CLASS = "[&_.recharts-line-curve]:[stroke-width:3px]";

/** The classes that change the width of a line in 150 ms, or at once with reduced motion. */
export const LINE_LIFT_TRANSITION =
	"[&_.recharts-line-curve]:transition-[stroke-width] [&_.recharts-line-curve]:duration-150 motion-reduce:[&_.recharts-line-curve]:transition-none";

/** The width of the halo under a lifted line, in px. */
export const HALO_WIDTH = 10;

/** The opacity of the stroke of a halo, in the color of its line. */
export const HALO_OPACITY = 0.2;

/** The class that marks the halo of a line. */
export const HALO = "line-halo";

/** The classes of the halo of a line. The halo takes no pointer events, so the pointer reaches the chart below it. */
export const HALO_CLASS = `${HALO} pointer-events-none`;

/** The focus of a chart, and the actions of its legend and its marks. */
export interface SeriesFocus {
	/** The keys of the focused series, in the order of the chart. Empty when no focus holds. */
	readonly focus: readonly string[];
	/**
	 * The keys that the focus names, in the order of the chart. Their toggles
	 * show as pressed. Unlike `focus`, it keeps them when they name every series.
	 */
	readonly named: readonly string[];
	/** The key of the series that a hover or keyboard focus previews, or `null`. */
	readonly preview: string | null;
	/** Adds the series to the focus or takes it out. */
	readonly toggle: (key: string) => void;
	/** Clears the focus and ends the preview, so every series shows at full color. */
	readonly clear: () => void;
	/** Starts the preview of a series, or ends it with `null`. A preview never changes the focus. */
	readonly setPreview: (key: string | null) => void;
	/** Returns `true` when the series fades. */
	readonly isFaded: (key: string) => boolean;
	/** Returns `true` when the line of the series lifts: it is wider and takes a halo. */
	readonly isLifted: (key: string) => boolean;
}

/** Props for {@link SeriesFocusProvider}. */
export interface SeriesFocusProviderProps {
	/** The keys of every series of the charts inside, in their order. */
	keys: readonly string[];
	/** The focused keys. Leave it out and the provider keeps the focus itself. */
	focus?: readonly string[];
	/** Called with the new focus when the reader changes it. */
	onFocusChange?: (focus: string[]) => void;
	children?: React.ReactNode;
}

const SeriesFocusContext = React.createContext<SeriesFocus | null>(null);

/**
 * Returns the focus after a click on the entry of `key`. The click adds the
 * series to the focus or takes it out. A focus that then holds no series, or
 * every series of `keys`, clears itself. The focus keeps the order of `keys`.
 */
export function toggleFocus(
	focus: readonly string[],
	key: string,
	keys: readonly string[],
): string[] {
	const next = focus.includes(key)
		? focus.filter((one) => one !== key)
		: [...focus, key];
	const known = keys.filter((one) => next.includes(one));
	return known.length === keys.length ? [] : known;
}

/**
 * Returns the keys of the series that fade. The series of the focus and the
 * previewed series keep full color, and every other series fades. A focus
 * that names no series of `keys`, or every one, fades nothing, and a preview
 * then keeps its series alone at full color.
 */
export function fadedKeys(
	keys: readonly string[],
	focus: readonly string[],
	preview: string | null,
): Set<string> {
	const known = keys.filter((key) => focus.includes(key));
	const kept = new Set(known.length === keys.length ? [] : known);
	if (preview !== null && keys.includes(preview)) kept.add(preview);
	if (kept.size === 0) return new Set();
	return new Set(keys.filter((key) => !kept.has(key)));
}

/**
 * Returns the keys of the series whose lines lift: the series of the focus
 * and the previewed series. A chart with fewer than two series lifts none,
 * because a click on its line changes no focus.
 */
export function liftedKeys(
	keys: readonly string[],
	focus: readonly string[],
	preview: string | null,
): Set<string> {
	if (keys.length < 2) return new Set();
	const known = keys.filter((key) => focus.includes(key));
	const lifted = new Set(known.length === keys.length ? [] : known);
	if (preview !== null && keys.includes(preview)) lifted.add(preview);
	return lifted;
}

/**
 * Returns `true` when the device has a fine pointer that hovers, such as a
 * mouse. A hover previews the focus there, and a touch never does.
 */
export function previewsOnHover(): boolean {
	return (
		typeof window !== "undefined" &&
		typeof window.matchMedia === "function" &&
		window.matchMedia("(hover: hover) and (pointer: fine)").matches
	);
}

/**
 * Holds the focus of the series of the charts inside, such as a chart card
 * and its "Data" table (DESIGN.md §3 "Focus"). It keeps the focus
 * itself, or follows `focus` and `onFocusChange` when the page holds it, such
 * as in a URL. Inside another provider and without `focus` and
 * `onFocusChange`, it passes the outer focus through, so one provider can
 * hold the focus of several cards.
 */
export function SeriesFocusProvider({
	keys,
	focus,
	onFocusChange,
	children,
}: SeriesFocusProviderProps) {
	const outer = React.useContext(SeriesFocusContext);
	const own = useOwnFocus(keys, focus, onFocusChange);
	const value =
		outer !== null && focus === undefined && onFocusChange === undefined
			? outer
			: own;
	return (
		<SeriesFocusContext.Provider value={value}>
			{children}
		</SeriesFocusContext.Provider>
	);
}

/**
 * Returns the focus of the nearest {@link SeriesFocusProvider}, or a focus
 * that the caller keeps itself when no provider holds one.
 */
export function useSeriesFocus(keys: readonly string[]): SeriesFocus {
	const shared = React.useContext(SeriesFocusContext);
	const own = useOwnFocus(keys, undefined, undefined);
	return shared ?? own;
}

function useOwnFocus(
	keys: readonly string[],
	controlled: readonly string[] | undefined,
	onFocusChange: ((focus: string[]) => void) | undefined,
): SeriesFocus {
	const [kept, setKept] = React.useState<readonly string[]>([]);
	const [preview, setPreview] = React.useState<string | null>(null);
	const focus = controlled ?? kept;
	const faded = fadedKeys(keys, focus, preview);
	const lifted = liftedKeys(keys, focus, preview);
	const change = (next: string[]) => {
		setKept(next);
		onFocusChange?.(next);
	};
	const known = keys.filter((key) => focus.includes(key));
	return {
		focus: known.length === keys.length ? [] : known,
		named: known,
		preview,
		toggle: (key) => change(toggleFocus(focus, key, keys)),
		clear: () => {
			change([]);
			setPreview(null);
		},
		setPreview,
		isFaded: (key) => faded.has(key),
		isLifted: (key) => lifted.has(key),
	};
}

/** The lines of a chart as a press of the mouse draws them. */
export interface LinePress {
	/** Returns `true` when the line of the series draws lifted: it lifts, and no press holds it down. */
	readonly isLifted: (key: string) => boolean;
	/** Starts the press of a line, or ends it with `null`. */
	readonly press: (key: string | null) => void;
}

/**
 * Holds the line that the mouse presses (DESIGN.md §3 "Focus"). A pressed
 * line draws as a resting line does, 2 px wide and with no halo, until the
 * press ends. The click that ends the press then focuses the line, and the
 * line lifts again.
 */
export function useLinePress(focus: SeriesFocus): LinePress {
	const [pressed, press] = React.useState<string | null>(null);
	return {
		isLifted: (key) => focus.isLifted(key) && key !== pressed,
		press,
	};
}
