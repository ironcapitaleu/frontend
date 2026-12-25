import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { SITEMAP_MEMBERS } from "./pages/public/sitemap";
import { appRoutes } from "./test/routeTable";

/** The rules of `public/_redirects`, without comments and empty lines. */
function redirectRules(): string[] {
	return readFileSync("public/_redirects", "utf8")
		.split("\n")
		.filter((line) => line !== "" && !line.startsWith("#"));
}

describe("_redirects", () => {
	it("should hold the rules of each route when the routes come from the route table", () => {
		const paths = appRoutes()
			.map(({ path }) => path)
			.filter((path) => path !== "/");
		// The build writes a file for each public page, and a rule wins over the file.
		const publicPaths = SITEMAP_MEMBERS.map(({ path }) => path);

		const expectedResult = [
			...paths
				.filter((path) => !publicPaths.includes(path))
				.map((path) => `${path} /app 200`),
			...paths.map((path) => `${path}/ ${path} 301`),
		].sort();

		const result = redirectRules().sort();

		expect(result).toEqual(expectedResult);
	});
});

describe("_routes.json", () => {
	it("should keep the list of companies away from the function when Pages reads the file", () => {
		const expectedResult = ["/companies"];

		const result = JSON.parse(
			readFileSync("public/_routes.json", "utf8"),
		).exclude;

		expect(result).toEqual(expectedResult);
	});

	it("should send the company pages to the function when Pages reads the file", () => {
		const expectedResult = ["/api/*", "/companies/*"];

		const result = JSON.parse(
			readFileSync("public/_routes.json", "utf8"),
		).include;

		expect(result).toEqual(expectedResult);
	});
});
