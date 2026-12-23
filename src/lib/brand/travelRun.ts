import {
	between,
	type Place,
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
	/** Where the travel is: 0 is the home page, 1 the other page. */
	readonly progress: () => number;
	/** Stops the travel, and puts each part back where it rests. */
	readonly cancel: () => void;
	/** Stops the travel, but not the small mark in the header, and returns the motions of that mark. */
	readonly handOver: () => readonly Animation[];
}

/** What {@link startTravel} needs. */
export interface TravelStart {
	/** The path that the travel goes to. Both pages must be on the screen. */
	readonly to: string;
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
 * Moves the large mark and the search between the home page and the other page
 * on the screen, and builds or fades the small mark in the header. A page
 * without the search fades as a whole, and the search fades with the words. A
 * travel that turns another one around starts at the place that the other one
 * reached.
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
	// A travel that this one turns around can have clipped the page.
	parts.page.style.maxHeight = "";
	const poses = travelPoses(from, goal, measurePlaces(parts));
	// A page can be far longer than the window, and only its first part shows.
	parts.page.style.maxHeight = `${window.innerHeight - parts.page.getBoundingClientRect().top}px`;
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
		...(parts.title === null ? [] : [move(parts.title, "title")]),
		move(parts.content, "content"),
		move(parts.footer, "footer"),
		// The search of the home page travels in place of the one of the other page.
		...(parts.pageSearch === null
			? []
			: [parts.pageSearch.animate({ opacity: [0, 0] }, timing)]),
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
 * Fades the small mark out on the way from the home page. On the way to the home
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

/** The elements that move, and the page that is not the home page. */
interface Parts {
	readonly mark: Element;
	readonly smallMark: Element;
	readonly words: readonly Element[];
	readonly search: Element;
	readonly footer: Element;
	readonly page: HTMLElement;
	readonly pageSearch: Element | null;
	readonly title: Element | null;
	/** The results of the screener, or the whole of any other page. */
	readonly content: Element;
}

const SEARCH = '[data-slot="home-search"]';

function findParts(): Parts | null {
	const find = (selector: string) => document.querySelector(selector);
	const mark = find('[data-travel="mark"]');
	const smallMark = find('[data-travel="small-mark"] svg');
	const search = find(`[data-page="/"] ${SEARCH}`);
	const footer = find('[data-travel="footer"]');
	const page = document.querySelector<HTMLElement>(
		'[data-page]:not([data-page="/"])',
	);
	if (!mark || !smallMark || !search || !footer || !page) return null;
	// The travel scales one mark to the size of the other.
	if (
		[mark, smallMark].some((part) => part.getBoundingClientRect().width === 0)
	)
		return null;
	const results = page.querySelector('[data-travel="results"]');
	return {
		mark,
		smallMark,
		words: [...document.querySelectorAll('[data-travel="words"]')],
		search,
		footer,
		page,
		pageSearch: page.querySelector(SEARCH),
		title: page.querySelector('[data-travel="title"]'),
		content: results ?? page,
	};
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

/** Reads where the parts rest. No animation of the travel and no clip can hold a part at that time. */
function measurePlaces(parts: Parts): TravelPlaces {
	const { mark, smallMark, search, pageSearch } = parts;
	return {
		mark: { home: placeOf(mark), header: placeOf(smallMark) },
		search: {
			home: placeOf(search),
			page: pageSearch === null ? null : placeOf(pageSearch),
		},
		footerDrop: measureFooterDrop(parts),
	};
}

/** Reads how far the full height of the page pushes the footer down, or `null` if that is out of view. */
function measureFooterDrop({ page, footer }: Parts): number | null {
	const stage = page.parentElement as Element;
	const drop = page.offsetHeight - stage.clientHeight;
	const top = footer.getBoundingClientRect().top + drop;
	return top < window.innerHeight ? Math.max(0, drop) : null;
}

function placeOf(element: Element): Place {
	const { left, top, width } = element.getBoundingClientRect();
	return { left, top, width };
}

function pathTransforms(mark: Element): string[] {
	return [...mark.children].map((path) => getComputedStyle(path).transform);
}
