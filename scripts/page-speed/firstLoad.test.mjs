import { describe, expect, it } from "vitest";

import { firstLoadFailures, firstLoadFiles } from "./firstLoad.mjs";

const PAGE = "src/Page.tsx";
const SIGN_IN = "src/signIn.ts";
const MANIFEST = {
	"index.html": {
		file: "app.js",
		css: ["app.css"],
		imports: ["_shared.js"],
		dynamicImports: [PAGE, SIGN_IN],
		isEntry: true,
	},
	"_shared.js": { file: "shared.js" },
	[PAGE]: { file: "page.js", imports: ["index.html", "_shared.js"] },
	[SIGN_IN]: { file: "sign-in.js" },
};
const LIMITS = [
	{ page: "Home", modules: [], limitKb: 30 },
	{ page: "Page", modules: [PAGE], limitKb: 40 },
];

/** No page reaches these limits, so only the later module can break a rule. */
const HIGH_LIMITS = LIMITS.map((limit) => ({ ...limit, limitKb: 100 }));

/** Every file of these builds has 10 KB. */
const tenKb = () => 10;

describe("firstLoadFiles", () => {
	it.each([
		["the home page opens", [], ["app.js", "app.css", "shared.js"]],
		["a page opens", [PAGE], ["app.js", "app.css", "shared.js", "page.js"]],
	])("should name each file once when %s", (_case, modules, expectedResult) => {
		const result = firstLoadFiles(MANIFEST, modules);

		expect(result).toEqual(expectedResult);
	});

	it("should throw when the manifest does not name the page", () => {
		const expectedResult =
			"[MissingModuleCode] The manifest of the build does not name a module, Reason: 'src/Gone.tsx'";

		const result = () => firstLoadFiles(MANIFEST, ["src/Gone.tsx"]);

		expect(result).toThrow(expectedResult);
	});
});

describe("firstLoadFailures", () => {
	it("should find nothing when each page keeps its limit", () => {
		const expectedResult = [];

		const result = firstLoadFailures(MANIFEST, tenKb, LIMITS, [SIGN_IN]);

		expect(result).toEqual(expectedResult);
	});

	it("should name the page and its size when a page is over its limit", () => {
		const limits = [{ page: "Home", modules: [], limitKb: 29 }];

		const expectedResult = [
			"Home loads 30.0 KB before it shows. The limit is 29 KB.",
		];

		const result = firstLoadFailures(MANIFEST, tenKb, limits, [SIGN_IN]);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"its code is in the file of the app",
			{ ...MANIFEST, [SIGN_IN]: undefined },
		],
		[
			"the app imports its file",
			{
				...MANIFEST,
				"_shared.js": { file: "shared.js", imports: [SIGN_IN] },
			},
		],
	])("should name a module that loads later when %s", (_case, manifest) => {
		const expectedResult = [
			"src/signIn.ts loads with the page. Import it with `import()`, as src/lib/auth/supabaseOnDemand.ts does.",
		];

		const result = firstLoadFailures(manifest, tenKb, HIGH_LIMITS, [SIGN_IN]);

		expect(result).toEqual(expectedResult);
	});

	it("should name a module that loads later when its file only points to the page", () => {
		const sizeKb = (file) => (file === "sign-in.js" ? 0.08 : 10);

		const expectedResult = [
			"src/signIn.ts loads with the page. Import it with `import()`, as src/lib/auth/supabaseOnDemand.ts does.",
		];

		const result = firstLoadFailures(MANIFEST, sizeKb, LIMITS, [SIGN_IN]);

		expect(result).toEqual(expectedResult);
	});
});
