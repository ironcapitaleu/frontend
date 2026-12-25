/**
 * Base class of the failures of the gold files step. Each failure formats as
 * `[Name] Description, Reason: '<detail>'`.
 */
export class GoldFilesFailure extends Error {
	/**
	 * @param {string} name The bracketed name of the failure.
	 * @param {string} description What failed.
	 * @param {string} reason The detail of the failure.
	 */
	constructor(name, description, reason) {
		super(`[${name}] ${description}, Reason: '${reason}'`);
		this.name = name;
	}
}

/** The download of the pointer or of the archive failed. */
export class FailedDownload extends GoldFilesFailure {
	/**
	 * @param {string} url The URL of the download.
	 * @param {string} reason The HTTP status or the network error.
	 */
	constructor(url, reason) {
		super("FailedDownload", `Failed to download '${url}'`, reason);
	}
}

/** The pointer `latest.json` lacks a field or holds a field of the wrong form. */
export class InvalidPointer extends GoldFilesFailure {
	/** @param {string} reason The field and what is wrong with it. */
	constructor(reason) {
		super("InvalidPointer", "The pointer latest.json is not valid", reason);
	}
}

/** The pointer or a file names a schema version that the frontend does not read. */
export class UnexpectedSchemaVersion extends GoldFilesFailure {
	/** @param {string} reason The kind or path, and its schema version. */
	constructor(reason) {
		super(
			"UnexpectedSchemaVersion",
			"The gold files have a schema version the frontend does not read",
			reason,
		);
	}
}

/** The SHA-256 of the downloaded archive differs from the SHA-256 of the pointer. */
export class UnexpectedArchiveDigest extends GoldFilesFailure {
	/**
	 * @param {string} expected The SHA-256 of the pointer.
	 * @param {string} actual The SHA-256 of the downloaded bytes.
	 */
	constructor(expected, actual) {
		super(
			"UnexpectedArchiveDigest",
			"The archive does not match the pointer",
			`Expected SHA-256 ${expected}, got ${actual}`,
		);
	}
}

/** The archive is not a gzip-compressed tar of the files the site serves. */
export class InvalidArchive extends GoldFilesFailure {
	/** @param {string} reason The entry and what is wrong with it. */
	constructor(reason) {
		super("InvalidArchive", "The archive is not valid", reason);
	}
}

/** A deployment would hold more files than Cloudflare Pages accepts. */
export class ExcessiveFileCount extends GoldFilesFailure {
	/**
	 * @param {string} what What holds the files, such as `the release`.
	 * @param {number} count The number of files.
	 * @param {number} limit The most files Pages accepts in one deployment.
	 */
	constructor(what, count, limit) {
		super(
			"ExcessiveFileCount",
			"The deployment holds more files than Cloudflare Pages accepts",
			`${what} holds ${count} files, the limit is ${limit}`,
		);
	}
}

/**
 * The sitemap of the company pages holds no address or too many, or its data
 * does not say which companies are active.
 */
export class InvalidCompanySitemap extends GoldFilesFailure {
	/** @param {string} reason The number of addresses and the limits, or the missing column. */
	constructor(reason) {
		super(
			"InvalidCompanySitemap",
			"The sitemap of the company pages is not valid",
			reason,
		);
	}
}

/** The build output has no `404.html`, so Pages answers every unknown address with 200. */
export class MissingNotFoundPage extends GoldFilesFailure {
	/** @param {string} path The path of the missing file. */
	constructor(path) {
		super(
			"MissingNotFoundPage",
			"An unknown address needs a page with the status 404",
			`${path} does not exist`,
		);
	}
}
