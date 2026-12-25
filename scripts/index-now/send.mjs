// Tells Bing and the other search engines of IndexNow which pages of arkadic.com
// changed. `.github/workflows/index-now.yaml` runs it.
//
// The first argument is the file that holds the sitemaps of the last notice. The
// script replaces the file after a notice. On a failure, it exits with 1 and
// keeps the file, so the next run names the same pages again.

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";

import { log } from "../gold-files/log.mjs";
import { sendNotice } from "./notice.mjs";

const [, , stateFile] = process.argv;

try {
	const previousXml = existsSync(stateFile)
		? await readFile(stateFile, "utf8")
		: "";
	const { xml, sent, compared } = await sendNotice(previousXml, fetch);
	if (sent > 0) {
		await writeFile(stateFile, xml);
	}
	log("info", "index_now_notice", "Compared the pages with the last notice", {
		sent,
		compared,
	});
} catch (error) {
	log("error", "index_now_failed", "Failed to send the notice", {
		error: error instanceof Error ? error.message : `${error}`,
	});
	process.exitCode = 1;
}
