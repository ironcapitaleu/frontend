// Brings the data of arkadic.dev to arkadic.com. `.github/workflows/production-data.yaml`
// runs it.
//
// `PRODUCTION_DEPLOY_HOOK_URL` holds the deploy hook of the branch `main`. Without
// it, the script does nothing. On a failure, the script exits with 1.

import { setTimeout } from "node:timers/promises";

import { log } from "../gold-files/log.mjs";
import { updateProductionData } from "./update.mjs";

try {
	const { started, date } = await updateProductionData(
		process.env.PRODUCTION_DEPLOY_HOOK_URL ?? "",
		fetch,
		setTimeout,
	);
	if (date === null) {
		log(
			"info",
			"production_data_off",
			"The daily update is off, because PRODUCTION_DEPLOY_HOOK_URL is not set",
			{},
		);
	} else {
		log(
			"info",
			"production_data_check",
			"The data of arkadic.com is not older than the data of arkadic.dev",
			{ build_started: started, as_of: date },
		);
	}
} catch (error) {
	log(
		"error",
		"production_data_failed",
		"Found no proof of current data on arkadic.com",
		{
			error: error instanceof Error ? error.message : `${error}`,
		},
	);
	process.exitCode = 1;
}
