import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import type { PageHead } from "../pageHead";
import { withPageHead, withStructuredData, withSummary } from "./headHtml";

const HTML =
	'<html><head><title>Arkadic</title><meta property="og:title" content="Arkadic" /></head><body></body></html>';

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
			`<meta property="og:title" content="${title}">`,
			'<meta name="description" content="Revenue of AT&amp;T.">',
			'<link rel="canonical" href="https://arkadic.com/companies/T">',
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
			'<meta property="og:title" content="Company Not Found | Arkadic">',
			'<meta name="robots" content="noindex">',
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
		["title of the link preview", "<title>Arkadic</title></head>", "og:title"],
		[
			"end of the head",
			'<title>Arkadic</title><meta property="og:title" content="Arkadic" />',
			"</head>",
		],
	])("should throw when the HTML has no %s", (_, html, marker) => {
		const expectedResult = `[MissingHtmlPlace] The HTML of the app has no place for a part of a page, Reason: '${marker}'`;

		const result = () => withPageHead(html, HEAD);

		expect(result).toThrow(expectedResult);
	});
});

describe("withStructuredData", () => {
	it("should keep a name inside the script when the name has HTML", () => {
		const expectedResult =
			'<head><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Corporation","name":"$& \\u003c/script>"}]}</script></head>';

		const result = withStructuredData("<head></head>", [
			{ "@type": "Corporation", name: "$& </script>" },
		]);

		expect(result).toBe(expectedResult);
	});

	it("should throw when the HTML has no end of the head", () => {
		const expectedResult =
			"[MissingHtmlPlace] The HTML of the app has no place for a part of a page, Reason: '</head>'";

		const result = () => withStructuredData("<head>", []);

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
	/** The content of the meta tag `name` in `index.html`. */
	const contentOf = (name: string) =>
		readFileSync("index.html", "utf8").match(
			new RegExp(`="${name}" content="([^"]+)"`),
		)?.[1];

	it.each([
		["og:title", "Arkadic"],
		["og:site_name", "Arkadic"],
		["og:type", "website"],
		["twitter:card", "summary_large_image"],
	])(
		"should hold the tag %s when a link preview reads the page",
		(name, expectedResult) => {
			const result = contentOf(name);

			expect(result).toBe(expectedResult);
		},
	);

	it("should name an image of the stated size when a link preview reads the page", () => {
		const expectedResult = {
			width: Number(contentOf("og:image:width")),
			height: Number(contentOf("og:image:height")),
		};

		const name = contentOf("og:image")?.replace("https://arkadic.com/", "");
		const png = readFileSync(`public/${name}`);
		// A PNG holds its width and its height at these two offsets.
		const result = {
			width: png.readUInt32BE(16),
			height: png.readUInt32BE(20),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should hold the line that hides the summary when a browser runs its script", () => {
		const expectedResult = 'root.classList.add("js")';

		const result = readFileSync("index.html", "utf8");

		expect(result).toContain(expectedResult);
	});
});
