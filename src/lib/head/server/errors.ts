/**
 * Base class of the failures of the function of the company pages. Each failure formats as
 * `[Name] Description, Reason: '<detail>'`.
 */
abstract class CompanyPageFailure extends Error {
	constructor(name: string, description: string, reason: string) {
		super(`[${name}] ${description}, Reason: '${reason}'`);
		this.name = name;
	}
}

/** The HTML of the app lacks a place that the function writes to. */
export class MissingHeadMarker extends CompanyPageFailure {
	constructor(marker: string) {
		super(
			"MissingHeadMarker",
			"The HTML of the app has no place for the head of a page",
			marker,
		);
	}
}

/** A static file that the function needs did not load. */
export class FailedAssetRequest extends CompanyPageFailure {
	constructor(path: string, status: number) {
		super(
			"FailedAssetRequest",
			"A static file did not load",
			`${path} answered ${status}`,
		);
	}
}
