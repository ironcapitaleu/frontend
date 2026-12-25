/**
 * Base class of the failures of the function and of the build step that write the HTML of a page. Each
 * failure formats as `[Name] Description, Reason: '<detail>'`.
 */
abstract class PageHtmlFailure extends Error {
	constructor(name: string, description: string, reason: string) {
		super(`[${name}] ${description}, Reason: '${reason}'`);
		this.name = name;
	}
}

/** The HTML of the app lacks a place that the function or the build writes to. */
export class MissingHtmlPlace extends PageHtmlFailure {
	constructor(place: string) {
		super(
			"MissingHtmlPlace",
			"The HTML of the app has no place for a part of a page",
			place,
		);
	}
}

/** A static file that the function needs did not load. */
export class FailedAssetRequest extends PageHtmlFailure {
	constructor(path: string, status: number) {
		super(
			"FailedAssetRequest",
			"A static file did not load",
			`${path} answered ${status}`,
		);
	}
}

/** The component of a public page did not render in the build. */
export class FailedPageRender extends Error {
	constructor(path: string, cause: unknown) {
		const inner = cause instanceof Error ? cause.message : `${cause}`;
		super(
			`[FailedPageRender] The page ${path} did not render without a browser, Caused by: ${inner}`,
			{ cause },
		);
		this.name = "FailedPageRender";
	}
}
