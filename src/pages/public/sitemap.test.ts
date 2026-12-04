import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { SITEMAP_MEMBERS, discoverPageModules } from "./sitemap";

// The URL of every <loc> in public/sitemap.xml.
function sitemapXmlUrls(): URL[] {
	const xml = readFileSync("public/sitemap.xml", "utf8");
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
		(match) => new URL(match[1]),
	);
}

// The paths of the sitemap URLs, sorted, to compare against the registry.
function sitemapXmlPaths(): string[] {
	return sitemapXmlUrls()
		.map((url) => url.pathname)
		.sort();
}

// The distinct origins of the sitemap URLs.
function sitemapXmlOrigins(): string[] {
	return [...new Set(sitemapXmlUrls().map((url) => url.origin))];
}

describe("sitemap consistency", () => {
	it("should register every discovered page module and no phantom pages", () => {
		const expectedResult = SITEMAP_MEMBERS.map(
			(member) => member.module,
		).sort();

		const result = discoverPageModules();

		expect(result).toEqual(expectedResult);
	});

	it("should list exactly the registered page paths in the sitemap xml", () => {
		const expectedResult = SITEMAP_MEMBERS.map((member) => member.path).sort();

		const result = sitemapXmlPaths();

		expect(result).toEqual(expectedResult);
	});

	it("should name only the canonical origin in the sitemap xml", () => {
		const expectedResult = ["https://arkadic.com"];

		const result = sitemapXmlOrigins();

		expect(result).toEqual(expectedResult);
	});
});
