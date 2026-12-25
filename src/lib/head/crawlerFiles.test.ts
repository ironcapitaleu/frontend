import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/** The rules of `public/_headers`: each URL pattern with its header lines. */
function headerRules(): Record<string, string[]> {
	const rules: Record<string, string[]> = {};
	let pattern = "";
	for (const line of readFileSync("public/_headers", "utf8").split("\n")) {
		if (line.trim() === "" || line.startsWith("#")) continue;
		if (/^\s/.test(line)) {
			rules[pattern].push(line.trim());
		} else {
			pattern = line.trim();
			rules[pattern] ??= [];
		}
	}
	return rules;
}

/** The lines of `public/robots.txt` without comments and empty lines. */
function robotsLines(): string[] {
	return readFileSync("public/robots.txt", "utf8")
		.split("\n")
		.filter((line) => line !== "" && !line.startsWith("#"));
}

describe("_headers", () => {
	it("should hide only the development site and the deployments on pages.dev when a search engine reads the header", () => {
		const noindex = ["X-Robots-Tag: noindex"];

		const expectedResult = {
			"https://arkadic.dev/*": noindex,
			"https://:project.pages.dev/*": noindex,
			"https://:version.:project.pages.dev/*": noindex,
		};

		const result = headerRules();

		expect(result).toEqual(expectedResult);
	});
});

describe("robots.txt", () => {
	it("should allow every crawler and name both sitemaps when a crawler reads it", () => {
		const expectedResult = [
			"User-agent: *",
			"Allow: /",
			"Sitemap: https://arkadic.com/sitemap.xml",
			"Sitemap: https://arkadic.com/sitemap-companies.xml",
		];

		const result = robotsLines();

		expect(result).toEqual(expectedResult);
	});
});

describe("index.html", () => {
	// Google does not read an SVG icon, and it asks for more than 48 by 48 px.
	it("should name a PNG icon of 192 by 192 px when a search engine reads it", () => {
		const html = readFileSync("index.html", "utf8");
		const href = /<link rel="icon" type="image\/png" [^>]*href="([^"]+)"/.exec(
			html,
		)?.[1];

		const expectedResult = { width: 192, height: 192 };

		// The header of a PNG holds the width at byte 16 and the height at byte 20.
		const png = readFileSync(`public${href}`);
		const result = {
			width: png.readUInt32BE(16),
			height: png.readUInt32BE(20),
		};

		expect(result).toEqual(expectedResult);
	});
});
