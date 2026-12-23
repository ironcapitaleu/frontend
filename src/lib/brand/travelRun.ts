import {
	between,
	type Place,
	type TravelPath,
	type TravelPlaces,
	type TravelPose,
	travelDuration,
	travelPoses,
	travelShare,
} from "./travel";

const TRAVEL_EASING = "cubic-bezier(0.45, 0, 0.2, 1)";

/** How the small mark in the header leaves, and how it returns after a turn. */
const FADE: KeyframeAnimationOptions = {
	duration: 240,
	easing: "ease-out",
	fill: "both",
};

/** How one part of the small mark arrives. */
const BUILD: KeyframeAnimationOptions = {
	duration: 900,
	easing: "cubic-bezier(0.22, 0.7, 0.25, 1)",
	fill: "both",
};

/** Where each part of the small mark starts, and when, in milliseconds after the travel starts. */
const BUILD_STEPS = [
	{ part: ".apex-s2", delay: 620, transform: "scaleX(0.55)" },
	{ part: ".apex-s1", delay: 720, transform: "scaleX(0.55)" },
	{ part: ".apex-p1", delay: 840, transform: "scaleY(0.1)" },
	{ part: ".apex-p2", delay: 940, transform: "scaleY(0.1)" },
	{ part: ".apex-p3", delay: 1040, transform: "scaleY(0.1)" },
	{ part: ".apex-roof", delay: 1160, transform: "translateY(-14px)" },
];

/** A travel that runs. */
export interface Travel {
	/** Where the travel is: 0 is the home page, 1 the screener. */
	readonly progress: () => number;
	/** Stops the travel, and puts each part back where it rests. */
	readonly cancel: () => void;
	/** Stops the travel, but not the small mark in the header, and returns the motions of that mark. */
	readonly handOver: () => readonly Animation[];
}

/** What {@link startTravel} needs. */
export interface TravelStart {
	/** The page that the travel goes to. Both pages must be on the screen. */
	readonly to: TravelPath;
	/** The travel that this one turns around, or `null`. */
	readonly previous: Travel | null;
	/** Runs once when each part arrived. It does not run after `cancel`. */
	readonly onEnd: () => void;
}

/**
 * Reports whether a travel can run now: the visitor allows motion, the browser
 * can animate an element, the page is not scrolled, and no sheet, filter menu,
 * or theme menu is open. The home page fits the window, so a scrolled page
 * jumps at the end of a travel. An open sheet, filter menu, or theme menu
 * covers the travel.
 */
export function canTravelNow(): boolean {
	return (
		typeof Element.prototype.animate === "function" &&
		!window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
		window.scrollY <= 0 &&
		document.querySelector(
			'[role="dialog"][data-open], [role="menu"][data-open]',
		) === null
	);
}

/**
 * Moves the large mark and the search from one page to the other, and builds
 * or fades the small mark in the header. A travel that turns another one around
 * starts at the place that the other one reached.
 *
 * The motion starts after the browser drew the first state of both pages, so
 * the work of the new page takes no frame of the travel.
 *
 * @returns The running travel, or `null` when a part is not on the page or has
 * no width.
 */
export function startTravel({
	to,
	previous,
	onEnd,
}: TravelStart): Travel | null {
	const parts = findParts();
	if (parts === null) {
		previous?.cancel();
		return null;
	}
	// The table is far longer than the window, and only its first part shows.
	parts.screenerPage.style.height = `${window.innerHeight - parts.screenerPage.getBoundingClientRect().top}px`;
	const goal = to === "/" ? 0 : 1;
	const from = previous?.progress() ?? 1 - goal;
	const liftedPaths = pathTransforms(parts.smallMark);
	const { kept, started } = moveSmallMark(
		parts.smallMark,
		goal,
		from,
		previous,
	);

	finishBuildIn();
	const poses = travelPoses(from, goal, measurePlaces(parts));
	const timing: KeyframeAnimationOptions = {
		duration: travelDuration(from, goal, window.innerWidth < 768),
		easing: TRAVEL_EASING,
		fill: "both",
	};
	const move = (element: Element, part: keyof TravelPose) =>
		element.animate(
			poses.map((pose) => ({ ...pose[part] })),
			timing,
		);
	const mark = move(parts.mark, "mark");
	const travel = [
		mark,
		...parts.words.map((element) => move(element, "words")),
		move(parts.search, "search"),
		move(parts.title, "title"),
		move(parts.results, "results"),
		move(parts.footer, "footer"),
		// The search of the home page travels in place of the one of the screener.
		parts.screenerSearch.animate({ opacity: [0, 0] }, timing),
		// The pointer on the header lifts the small mark. The large one starts
		// from the same shape.
		...(from === 1
			? [...parts.mark.children].map((path, index) =>
					path.animate([{ transform: liftedPaths[index] }, {}], FADE),
				)
			: []),
	];
	const smallMark = [...kept, ...started];

	let stopped = false;
	for (const animation of [...travel, ...started]) animation.pause();
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			if (stopped) return;
			for (const animation of [...travel, ...smallMark]) {
				// A turn can take over motions that did not start yet. A motion that
				// ended stays as it is, because `play` starts it again.
				if (animation.playState === "paused") animation.play();
			}
		}),
	);
	Promise.all(
		[...travel, ...smallMark].map((animation) => animation.finished),
	).then(
		() => {
			if (!stopped) onEnd();
		},
		// A cancelled animation rejects, and the caller of `cancel` knows of it.
		() => {},
	);

	const stop = () => {
		stopped = true;
		for (const animation of travel) animation.cancel();
	};
	return {
		progress: () =>
			between(from, goal, mark.effect?.getComputedTiming().progress ?? 1),
		cancel: () => {
			stop();
			for (const animation of smallMark) animation.cancel();
		},
		handOver: () => {
			stop();
			return smallMark;
		},
	};
}

/**
 * Fades the small mark out on the way to the screener. On the way to the home
 * page it builds the mark from the steps to the roof. If a turn finds the mark
 * still in view, it fades it back.
 */
function moveSmallMark(
	smallMark: Element,
	goal: number,
	from: number,
	previous: Travel | null,
): { kept: readonly Animation[]; started: readonly Animation[] } {
	const opacity = Number(getComputedStyle(smallMark).opacity);
	const running = previous?.handOver() ?? [];
	const isInView = previous !== null && opacity > 0;
	if (goal === 1 || isInView) {
		const fade = smallMark.animate(
			{ opacity: [opacity, goal === 1 ? 0 : 1] },
			FADE,
		);
		return { kept: running, started: [fade] };
	}
	for (const animation of running) animation.cancel();
	const share = travelShare(from, goal);
	return {
		kept: [],
		started: BUILD_STEPS.flatMap(({ part, delay, transform }) =>
			[...smallMark.querySelectorAll(part)].map((path) =>
				path.animate([{ opacity: 0, transform }, {}], {
					...BUILD,
					delay: delay * share,
				}),
			),
		),
	};
}

/** The elements that move, and the page that holds the table. */
interface Parts {
	readonly mark: Element;
	readonly smallMark: Element;
	readonly words: readonly Element[];
	readonly search: Element;
	readonly screenerSearch: Element;
	readonly screenerPage: HTMLElement;
	readonly title: Element;
	readonly results: Element;
	readonly footer: Element;
}

function findParts(): Parts | null {
	const find = (name: string) =>
		document.querySelector(`[data-travel="${name}"]`);
	const search = '[data-slot="home-search"]';
	const parts = {
		mark: find("mark"),
		smallMark: find("small-mark")?.querySelector("svg") ?? null,
		words: [...document.querySelectorAll('[data-travel="words"]')],
		search: document.querySelector(`[data-page="/"] ${search}`),
		screenerSearch: document.querySelector(`[data-page="/screener"] ${search}`),
		screenerPage: document.querySelector<HTMLElement>(
			'[data-page="/screener"]',
		),
		title: find("title"),
		results: find("results"),
		footer: find("footer"),
	};
	// The test leaves no `null` in the parts, which the compiler cannot see.
	if (Object.values(parts).includes(null)) return null;
	const complete = parts as Parts;
	// The travel scales one mark to the size of the other.
	return [complete.mark, complete.smallMark].some(
		(mark) => mark.getBoundingClientRect().width === 0,
	)
		? null
		: complete;
}

/** Ends the build-in of the home page, which holds the search away from its place. */
function finishBuildIn(): void {
	const home = document.querySelector('[data-page="/"]');
	for (const animation of home?.getAnimations({ subtree: true }) ?? []) {
		// The ring of a focused search never ends, and `finish` throws on it.
		if (
			animation instanceof CSSAnimation &&
			animation.animationName.startsWith("apex-")
		) {
			animation.finish();
		}
	}
}

/** Reads where the parts rest. No animation of the travel can hold a part at that time. */
function measurePlaces(parts: Parts): TravelPlaces {
	return {
		mark: { home: placeOf(parts.mark), screener: placeOf(parts.smallMark) },
		search: {
			home: placeOf(parts.search),
			screener: placeOf(parts.screenerSearch),
		},
	};
}

function placeOf(element: Element): Place {
	const { left, top, width } = element.getBoundingClientRect();
	return { left, top, width };
}

function pathTransforms(mark: Element): string[] {
	return [...mark.children].map((path) => getComputedStyle(path).transform);
}
