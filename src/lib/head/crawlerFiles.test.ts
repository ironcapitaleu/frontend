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

		const result = Object.fromEntries(
			Object.entries(headerRules()).filter(([, lines]) =>
				lines.some((line) => /^x-robots-tag:/i.test(line)),
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep other websites from reading any file when a browser asks for it", () => {
		const expectedResult = ["! Access-Control-Allow-Origin"];

		const result = headerRules()["/*"];

		expect(result).toEqual(expectedResult);
	});
	it("should let every origin read the font of the emails when an email app loads it", () => {
		const expectedResult = {
			lines: ["Access-Control-Allow-Origin: *"],
			afterTheRuleForEveryPath: true,
		};

		const rules = headerRules();
		const paths = Object.keys(rules);
		const font = "/email/playfair-display.woff2";
		const result = {
			lines: rules[font],
			afterTheRuleForEveryPath: paths.indexOf(font) > paths.indexOf("/*"),
		};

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
	it("should name a PNG icon of 96 by 96 px when a search engine reads it", () => {
		const html = readFileSync("index.html", "utf8");
		const [, sizes, href] =
			/<link rel="icon" type="image\/png" sizes="([^"]+)" href="([^"]+)"/.exec(
				html,
			) ?? [];

		const expectedResult = { sizes: "96x96", width: 96, height: 96 };

		// The header of a PNG holds the width at byte 16 and the height at byte 20.
		const png = readFileSync(`public${href}`);
		const result = {
			sizes,
			width: png.readUInt32BE(16),
			height: png.readUInt32BE(20),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should name the SVG icon for any size when a browser reads it", () => {
		const html = readFileSync("index.html", "utf8");

		const expectedResult = "/icon.svg";

		const result =
			/<link rel="icon" type="image\/svg\+xml" sizes="any" href="([^"]+)"/.exec(
				html,
			)?.[1];

		expect(result).toBe(expectedResult);
	});
});
