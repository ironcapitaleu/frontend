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

	it("should let other websites read only the font of the emails when a browser asks for a file", () => {
		const expectedResult = [
			[
				"/*",
				[
					"! Access-Control-Allow-Origin",
					"Content-Security-Policy: frame-ancestors 'none'",
				],
			],
			["/email/playfair-display.woff2", ["Access-Control-Allow-Origin: *"]],
		];

		const result = Object.entries(headerRules()).filter(([, lines]) =>
			lines.some((line) => /access-control-allow-origin/i.test(line)),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep every page out of a frame when another website embeds it", () => {
		const expectedResult = "Content-Security-Policy: frame-ancestors 'none'";

		const result = headerRules()["/*"];

		expect(result).toContain(expectedResult);
	});

	it("should keep the ID of an access request out of the referrer when the browser opens the consent page directly", () => {
		const expectedResult = ["Referrer-Policy: no-referrer"];

		const result = headerRules()["/oauth/consent"];

		expect(result).toEqual(expectedResult);
	});
});

describe("robots.txt", () => {
	it("should refuse only the names for AI training, SEO data, and page resale and name both sitemaps when a crawler reads it", () => {
		const expectedResult = [
			"User-agent: GPTBot",
			"User-agent: ClaudeBot",
			"User-agent: CCBot",
			"User-agent: meta-externalagent",
			"User-agent: Applebot-Extended",
			"User-agent: Bytespider",
			"User-agent: ElevenlabsCrawler",
			"Disallow: /",
			"User-agent: AhrefsBot",
			"User-agent: SemrushBot",
			"User-agent: MJ12bot",
			"User-agent: DotBot",
			"Disallow: /",
			"User-agent: SofyaBot",
			"Disallow: /",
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
