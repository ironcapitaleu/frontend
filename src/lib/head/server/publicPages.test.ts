// @vitest-environment node

import { describe, expect, it } from "vitest";

import { PUBLIC_PAGE_TEXTS } from "../pageHead";
import { publicPages } from "./publicPages";

const APP_HTML =
	'<head><title>Arkadic</title><meta property="og:title" content="Arkadic" /></head><div id="root"></div>';

const LISTINGS = [
	{
		cik: "0000320193",
		name: "APPLE INC.",
		filedName: "Apple Inc.",
		tickers: ["AAPL"],
	},
];

function htmlOf(path: string): string {
	return (
		publicPages(APP_HTML, LISTINGS).find((page) => page.path === path)?.html ??
		""
	);
}

describe("publicPages", () => {
	it("should give each page its own title when the pages come from the sitemap", () => {
		const expectedResult = Object.entries(PUBLIC_PAGE_TEXTS)
			.map(([path, { title }]) => [path, title])
			.sort();

		const result = publicPages(APP_HTML, LISTINGS)
			.map(({ path, html }) => [path, /<title>([^<]*)/.exec(html)?.[1]])
			.sort();

		expect(result).toEqual(expectedResult);
	});

	it("should name the site only on the home page when the pages come from the sitemap", () => {
		const expectedResult = ["/"];

		const result = publicPages(APP_HTML, LISTINGS)
			.filter(({ html }) => html.includes('"@type":"WebSite"'))
			.map(({ path }) => path);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["/", "Research businesses."],
		["/about", "From the report to the figure"],
		["/companies", '<a href="/companies/AAPL"><b>AAPL</b> Apple Inc.</a>'],
		["/contact", "Get in touch"],
		["/privacy", "Who We Are"],
		["/screener", "Amounts are in the currency that each company reports in."],
		["/side-by-side", "Up to five companies, one figure, year by year."],
		["/sitemap", 'href="/screener"'],
	])("should hold the text of the page when the path is %s", (path, text) => {
		const expectedResult = text;

		const result = htmlOf(path);

		expect(result).toContain(expectedResult);
	});

	it("should link to the list of companies when the page holds the footer", () => {
		const expectedResult = 'href="/companies"';

		const result = htmlOf("/about");

		expect(result).toContain(expectedResult);
	});

	// A browser without JavaScript sends an enabled form as part of the address.
	it("should turn the controls off when the page has a form", () => {
		const expectedResult =
			/<div id="root"><fieldset disabled=""[^>]*>.*<form.*<\/fieldset><\/div>/s;

		const result = htmlOf("/contact");

		expect(result).toMatch(expectedResult);
	});

	it("should give the text the class that hides it when a page renders", () => {
		const expectedResult = '<fieldset disabled="" class="[.js_&amp;]:hidden';

		const result = htmlOf("/about");

		expect(result).toContain(expectedResult);
	});
});
