import { describe, expect, it } from "vitest";

import { withEarlyScript, withPagePreloads } from "./pagePreloads.mjs";

const PAGE = "src/pages/company/CompanyPage.tsx";

const MANIFEST = {
	"index.html": { file: "assets/index-1.js", isEntry: true },
	[PAGE]: {
		file: "assets/CompanyPage-1.js",
		imports: ["index.html", "_chart.js", "_card.js"],
	},
	"_chart.js": {
		file: "assets/chart-1.js",
		imports: ["index.html", "_card.js"],
	},
	"_card.js": { file: "assets/card-1.js" },
};

describe("withPagePreloads", () => {
	it("should link each file of the page once when the files share parts", () => {
		const expectedResult = [
			"assets/CompanyPage-1.js",
			"assets/chart-1.js",
			"assets/card-1.js",
		]
			.map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`)
			.join("");

		const result = withPagePreloads("<head></head>", MANIFEST, PAGE);

		expect(result).toBe(`<head>${expectedResult}</head>`);
	});

	it("should throw when the manifest does not name the page", () => {
		const expectedResult =
			"[MissingModuleCode] The manifest of the build does not name a module, Reason: 'src/Old.tsx'";

		const result = () => withPagePreloads("", MANIFEST, "src/Old.tsx");

		expect(result).toThrow(expectedResult);
	});
});

describe("withEarlyScript", () => {
	const EARLY = "src/companyAhead.ts";

	it("should end the body with the script when the manifest names it", () => {
		const manifest = { [EARLY]: { file: "assets/companyAhead-1.js" } };

		const expectedResult =
			'<body><div></div><script type="module" async fetchpriority="high" crossorigin src="/assets/companyAhead-1.js"></script></body>';

		const result = withEarlyScript("<body><div></div></body>", manifest, EARLY);

		expect(result).toBe(expectedResult);
	});

	it("should throw when the manifest does not name the script", () => {
		const expectedResult =
			"[MissingModuleCode] The manifest of the build does not name a module, Reason: 'src/companyAhead.ts'";

		const result = () => withEarlyScript("", MANIFEST, EARLY);

		expect(result).toThrow(expectedResult);
	});

	it("should throw when the HTML has no end of the body", () => {
		const manifest = { [EARLY]: { file: "assets/companyAhead-1.js" } };

		const expectedResult =
			"[MissingHtmlEnd] The HTML has no place for a tag, Reason: '</body>'";

		const result = () => withEarlyScript("<div></div>", manifest, EARLY);

		expect(result).toThrow(expectedResult);
	});
});
