import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";

import { sendNotice } from "./notice.mjs";

/**
 * Sends the notice, and then replaces the state file with the current sitemaps.
 * If the notice fails, the file stays as it is, so the next call names the same
 * pages again.
 *
 * @param {string} stateFile The file with the sitemaps of the last comparison. It can be missing.
 * @param {typeof globalThis.fetch} fetch The function that sends each request.
 * @returns {Promise<{ sent: number, compared: number }>} The number of addresses
 *   in this notice, and the number of addresses in the sitemaps.
 * @throws {FailedNoticeRequest} If `sendNotice` fails.
 */
export async function sendNoticeFromState(stateFile, fetch) {
	const previousXml = existsSync(stateFile)
		? await readFile(stateFile, "utf8")
		: "";
	const { xml, sent, compared } = await sendNotice(previousXml, fetch);
	await writeFile(stateFile, xml);
	return { sent, compared };
}
