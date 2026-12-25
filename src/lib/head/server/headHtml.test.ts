import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { parseCompanyFile } from "../../company/parseCompanyFile";
import type { PageHead } from "../pageHead";
import { withPageHead, withSummary } from "./headHtml";
import { renderSummary } from "./renderSummary";

const HTML = "<html><head><title>Arkadic</title></head><body></body></html>";

const HEAD: PageHead = {
	title: 'AT&T "A" $& <CO> | Arkadic',
	description: "Revenue of AT&T.",
	canonical: "https://arkadic.com/companies/T",
	indexable: true,
};

describe("withPageHead", () => {
	it("should write every escaped tag when the head has all parts", () => {
		const title = "AT&amp;T &quot;A&quot; $&amp; &lt;CO&gt; | Arkadic";

		const expectedResult = [
			`<html><head><title>${title}</title>`,
			'<meta name="description" content="Revenue of AT&amp;T.">',
			'<link rel="canonical" href="https://arkadic.com/companies/T">',
			`<meta property="og:title" content="${title}">`,
			'<meta property="og:description" content="Revenue of AT&amp;T.">',
			'<meta property="og:url" content="https://arkadic.com/companies/T">',
			"</head><body></body></html>",
		].join("");

		const result = withPageHead(HTML, HEAD);

		expect(result).toBe(expectedResult);
	});

	it("should ask search engines not to list the page when the head is not indexable", () => {
		const head: PageHead = {
			title: "Company Not Found | Arkadic",
			description: null,
			canonical: null,
			indexable: false,
		};

		const expectedResult = [
			"<html><head><title>Company Not Found | Arkadic</title>",
			'<meta name="robots" content="noindex">',
			'<meta property="og:title" content="Company Not Found | Arkadic">',
			"</head><body></body></html>",
		].join("");

		const result = withPageHead(HTML, head);

		expect(result).toBe(expectedResult);
	});

	it("should find its places when the HTML is the index.html of the app", () => {
		const html = readFileSync("index.html", "utf8");

		const expectedResult = "<title>Test</title>";

		const result = withPageHead(html, { ...HEAD, title: "Test" });

		expect(result).toContain(expectedResult);
	});

	it.each([
		["title", "<head></head>", "<title>"],
		["end of the head", "<title>Arkadic</title>", "</head>"],
	])("should throw when the HTML has no %s", (_, html, marker) => {
		const expectedResult = `[MissingHtmlPlace] The HTML of the app has no place for a part of a page, Reason: '${marker}'`;

		const result = () => withPageHead(html, HEAD);

		expect(result).toThrow(expectedResult);
	});
});

describe("withSummary", () => {
	it("should find its place when the HTML is the index.html of the app", () => {
		const html = readFileSync("index.html", "utf8");

		const expectedResult = '<div id="root"><p>$& 5</p></div>';

		const result = withSummary(html, "<p>$& 5</p>");

		expect(result).toContain(expectedResult);
	});

	it("should throw when the HTML has no empty element for the app", () => {
		const expectedResult =
			"[MissingHtmlPlace] The HTML of the app has no place for a part of a page, Reason: '<div id=\"root\"></div>'";

		const result = () => withSummary("<body></body>", "<p></p>");

		expect(result).toThrow(expectedResult);
	});
});

describe("index.html", () => {
	it("should name an image that the site serves when a link preview reads the page", () => {
		const html = readFileSync("index.html", "utf8");

		const expectedResult = { width: 1200, height: 630 };

		const [, name] =
			html.match(/og:image" content="https:\/\/arkadic\.com\/([^"]+)"/) ?? [];
		const png = readFileSync(`public/${name}`);
		// A PNG holds its width and its height at these two offsets.
		const result = {
			width: png.readUInt32BE(16),
			height: png.readUInt32BE(20),
		};

		expect(result).toEqual(expectedResult);
	});
});

describe("the summary of a company page", () => {
	it("should be hidden from a visitor with JavaScript when index.html marks the document", () => {
		const html = readFileSync("index.html", "utf8");
		const summary = renderSummary(parseCompanyFile(minimalCompanyFile()));

		const expectedResult = { marked: true, hidden: true };

		const result = {
			marked: html.includes('root.classList.add("js")'),
			hidden: summary.startsWith('<main class="[.js_&amp;]:hidden '),
		};

		expect(result).toEqual(expectedResult);
	});
});
