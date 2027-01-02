// The load test of the pages: opens each page of LOAD_LIMITS in Chromium on a simulated slow phone,
// and fails when its largest part shows too late, or the income statement of the Financials tab does.
// It sees code that is small but slow. It does not see a slow chart, because the charts draw after the
// text. It also does not see text that fades in late, because Chromium does not report that text as the
// largest part.
//
// Usage: node scripts/page-speed/loadTime.mjs, after `npm run build`. `npm run check:page-speed` does both.

import { chromium } from "playwright";

import { withAppModules } from "../appModules.mjs";
import { LOAD_LIMITS, loadFailures, median } from "./loadLimits.mjs";
import { serveBuild } from "./serveBuild.mjs";

const BUILD_DIR = "dist";
const RUNS = 5;

/** A slow 4G network. One byte is 8 bits, so this is 1.6 Mbit/s. */
const NETWORK = {
	offline: false,
	latency: 150,
	downloadThroughput: 200_000,
	uploadThroughput: 100_000,
};
const CPU_SLOWDOWN = 4;
const PHONE = { width: 412, height: 823 };

const browser = await chromium.launch({
	// Without the variable, Playwright starts the browser that it installed.
	executablePath: process.env.CHROMIUM_PATH,
	// The test measures the site, so nothing leaves the machine.
	args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"],
});
const failures = await withAppModules(
	["/src/lib/head/server/companyPage.ts"],
	async ({ answerCompanyPage }) => {
		const site = await serveBuild(BUILD_DIR, answerCompanyPage);
		const times = {};
		for (const { path, shows, limits } of LOAD_LIMITS) {
			const runs = [];
			for (let run = 0; run < RUNS; run++) {
				runs.push(await loadOnce(browser, `${site.url}${path}`, shows));
			}
			const largest = runs.map(({ largestMs }) => largestMs);
			const content = runs.map(({ contentMs }) => contentMs);
			times[path] = { largestMs: median(largest), contentMs: median(content) };
			console.log(
				`${path}: largest part ${times[path].largestMs} ms of ${limits.largestMs} ms (runs: ${largest.join(", ")})`,
			);
			if (limits.contentMs !== undefined) {
				console.log(
					`${path}: content ${times[path].contentMs} ms of ${limits.contentMs} ms (runs: ${content.join(", ")})`,
				);
			}
		}
		site.close();
		return loadFailures(times, LOAD_LIMITS);
	},
);
await browser.close();

if (failures.length > 0) {
	console.error(`Load test of the pages failed:\n${failures.join("\n")}`);
	process.exit(1);
}
console.log("Load test of the pages passed.");

/**
 * Opens `url` with an empty cache. Returns the time until the largest part of the page shows, and the
 * time until the text `shows` is there.
 */
async function loadOnce(browser, url, shows) {
	const context = await browser.newContext({ viewport: PHONE });
	const page = await context.newPage();
	const devtools = await context.newCDPSession(page);
	await devtools.send("Network.enable");
	await devtools.send("Network.emulateNetworkConditions", NETWORK);
	await devtools.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
	await page.goto(url, { waitUntil: "commit" });
	await page.getByText(shows).first().waitFor();
	const contentMs = await page.evaluate(() => performance.now());
	await page.waitForLoadState("networkidle");
	const largestMs = await page.evaluate(
		() =>
			new Promise((resolve, reject) => {
				// Without this limit, the test waits without an end on a page on which all text fades in late.
				setTimeout(
					() =>
						reject(
							new Error(
								`[MissingLargestPart] Chromium reported no largest part, Reason: '${location.pathname}'`,
							),
						),
					5000,
				);
				new PerformanceObserver((list) =>
					resolve(list.getEntries().at(-1).startTime),
				).observe({ type: "largest-contentful-paint", buffered: true });
			}),
	);
	await context.close();
	return {
		largestMs: Math.round(largestMs),
		contentMs: Math.round(contentMs),
	};
}
