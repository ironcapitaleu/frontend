/** An error of the job that brings new data to arkadic.com. */
class ProductionDataFailure extends Error {
	/**
	 * @param {string} name
	 * @param {string} description
	 * @param {string} [reason]
	 */
	constructor(name, description, reason) {
		super(
			`[${name}] ${description}${reason === undefined ? "" : `, Reason: '${reason}'`}`,
		);
		this.name = name;
	}
}

/** The secret holds no address of a deploy hook. The message never holds the value. */
export class InvalidDeployHook extends ProductionDataFailure {
	constructor() {
		super(
			"InvalidDeployHook",
			"The secret PRODUCTION_DEPLOY_HOOK_URL holds no deploy hook of Cloudflare Pages",
		);
	}
}

/** The deploy hook did not confirm a build. The message never holds the address of the hook. */
export class FailedDeployHookCall extends ProductionDataFailure {
	/** @param {string} reason The HTTP status or the kind of failure. */
	constructor(reason) {
		super("FailedDeployHookCall", "The deploy hook confirmed no build", reason);
	}
}

/** A site did not serve the date of its data. */
export class MissingDataDate extends ProductionDataFailure {
	/**
	 * @param {string} url The address of the data file.
	 * @param {string} reason The HTTP status, the kind of failure, or what the file lacks.
	 */
	constructor(url, reason) {
		super("MissingDataDate", `Found no data date in '${url}'`, reason);
	}
}

/** The build started, but arkadic.com still serves the old data. */
export class MissingUpdate extends ProductionDataFailure {
	/**
	 * @param {string} served The date of the data that arkadic.com serves.
	 * @param {string} expected The date of the data that arkadic.dev serves.
	 */
	constructor(served, expected) {
		super(
			"MissingUpdate",
			"arkadic.com did not get the new data",
			`${served} instead of ${expected}`,
		);
	}
}
