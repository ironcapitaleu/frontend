// Tells Bing and the other search engines of IndexNow which pages of arkadic.com
// changed. `.github/workflows/index-now.yaml` runs it.
//
// The first argument is the file that holds the sitemaps of the last comparison. The
// script replaces the file after each comparison. On a failure, it exits with 1 and
// keeps the file, so the next run names the same pages again.

import { log } from "../gold-files/log.mjs";
import { sendNoticeFromState } from "./state.mjs";

const [, , stateFile] = process.argv;

try {
	const { sent, compared } = await sendNoticeFromState(stateFile, fetch);
	log(
		"info",
		"index_now_notice",
		"Compared the sitemaps with those of the last run",
		{
			sent,
			compared,
		},
	);
} catch (error) {
	log("error", "index_now_failed", "Failed to send the notice", {
		error: error instanceof Error ? error.message : `${error}`,
	});
	process.exitCode = 1;
}
