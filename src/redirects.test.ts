import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { appRoutes } from "./test/routeTable";

/** The rules of `public/_redirects`, without comments and empty lines. */
function redirectRules(): string[] {
	return readFileSync("public/_redirects", "utf8")
		.split("\n")
		.filter((line) => line !== "" && !line.startsWith("#"));
}

describe("_redirects", () => {
	it("should hold the two rules of each route when the routes come from the route table", () => {
		const paths = appRoutes()
			.map(({ path }) => path)
			// Pages serves `index.html` at the home page without a rule.
			.filter((path) => path !== "/");

		const expectedResult = [
			...paths.map((path) => `${path} / 200`),
			...paths.map((path) => `${path}/ ${path} 301`),
		].sort();

		const result = redirectRules().sort();

		expect(result).toEqual(expectedResult);
	});
});

describe("_routes.json", () => {
	it("should send the company pages to the function when Pages reads the file", () => {
		const expectedResult = ["/api/*", "/companies/*"];

		const result = JSON.parse(
			readFileSync("public/_routes.json", "utf8"),
		).include;

		expect(result).toEqual(expectedResult);
	});
});
