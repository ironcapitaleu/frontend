import { type ComponentType, use } from "react";

/** The code of a page did not load, for example because a new release replaced its file. */
export class FailedPageLoad extends Error {
	constructor(cause: unknown) {
		super(
			`[FailedPageLoad] The code of the page did not load, Caused by: ${cause}`,
			{ cause },
		);
		this.name = "FailedPageLoad";
	}
}

/** A page, a tab of a page, a popup, or a part of the frame, whose code the browser loads when the visitor needs it. */
export type PageOnDemand<Props = object> = ComponentType<Props> & {
	/** Loads the code of the page, and does nothing if it is there. A failed load can run again. */
	readonly load: () => Promise<void>;
	/** Lets the next render load the code again if the last load failed. A running load goes on. */
	readonly forgetFailure: () => void;
};

const pagesOnDemand: Pick<PageOnDemand, "load" | "forgetFailure">[] = [];

/**
 * Makes a page that loads its own code. On its first render, the page suspends until the code is
 * there. So a change of page in a transition keeps the old page on the screen, and the mark can
 * travel between the two. A page with loaded code renders at once.
 *
 * The app has no `Suspense` around the pages, because on the first load a fallback shows the footer
 * under an empty page, and the footer then jumps. The company page has one around the panel of its tab,
 * because the page is as tall as the window without the panel.
 *
 * @param importPage - Imports the module that holds the page as its default export.
 * @throws FailedPageLoad during the render, if the code does not load.
 */
export function pageOnDemand<Props extends object = object>(
	importPage: () => Promise<{ default: ComponentType<Props> }>,
): PageOnDemand<Props> {
	let Loaded: ComponentType<Props> | null = null;
	let loading: Promise<void> | null = null;
	// A render needs the same promise each time, also after a failure.
	let shown: Promise<void> | null = null;

	function load(): Promise<void> {
		loading ??= importPage().then(
			(module) => {
				Loaded = module.default;
				// A render that failed before must not fail the next one.
				if (shown !== loading) shown = null;
			},
			(cause) => {
				loading = null;
				throw new FailedPageLoad(cause);
			},
		);
		return loading;
	}

	function forgetFailure(): void {
		if (Loaded === null) shown = null;
	}

	// biome-ignore lint/correctness/noComponentHookFactories: each call runs once, at the top of a module, so the component keeps its identity.
	function Page(props: Props) {
		if (Loaded === null) shown ??= load();
		// React needs this call in the render after the wait too, so it does not depend on `Loaded`.
		if (shown !== null) use(shown);
		return Loaded === null ? null : <Loaded {...props} />;
	}

	const page = Object.assign(Page, { load, forgetFailure });
	pagesOnDemand.push(page);
	return page;
}

/**
 * Loads the code of every page that {@link pageOnDemand} made, and the code that these pages add when
 * they load, such as the charts of a company.
 *
 * @throws FailedPageLoad when the code of a page does not load. The code of the other pages still loads.
 */
export async function loadEveryPage(): Promise<void> {
	const failures: unknown[] = [];
	let started = 0;
	while (started < pagesOnDemand.length) {
		const added = pagesOnDemand.slice(started);
		started = pagesOnDemand.length;
		await Promise.all(
			added.map(({ load }) => load().catch((error) => failures.push(error))),
		);
	}
	if (failures.length > 0) throw failures[0];
}

/** Lets each page whose code did not load try again on its next render. */
export function forgetFailedPages(): void {
	for (const { forgetFailure } of pagesOnDemand) forgetFailure();
}
