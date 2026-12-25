// Brings the data of arkadic.dev to arkadic.com. `.github/workflows/production-data.yaml`
// runs it.
//
// `PRODUCTION_DEPLOY_HOOK_URL` holds the deploy hook of the branch `main`. On a
// failure, the script exits with 1, and arkadic.com keeps its data.

import { setTimeout } from "node:timers/promises";

import { log } from "../gold-files/log.mjs";
import { updateProductionData } from "./update.mjs";

try {
	const { started, date } = await updateProductionData(
		process.env.PRODUCTION_DEPLOY_HOOK_URL ?? "",
		fetch,
		setTimeout,
	);
	log(
		"info",
		"production_data_check",
		"arkadic.com serves the data of arkadic.dev",
		{ build_started: started, as_of: date },
	);
} catch (error) {
	log("error", "production_data_failed", "arkadic.com keeps its data", {
		error: error instanceof Error ? error.message : `${error}`,
	});
	process.exitCode = 1;
}
