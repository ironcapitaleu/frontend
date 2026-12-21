import { describe, expect, it } from "vitest";

import { feedbackContext, type PageFacts } from "./pageContext";
import { MAX_ENTRY_LENGTH } from "./report";

const FACTS: PageFacts = {
	url: "https://arkadic.dev/companies/AAPL",
	title: "Apple Inc. | Arkadic",
	startUrl: "https://arkadic.dev/companies/AAPL",
	host: "arkadic.dev",
	theme: "dark",
	windowWidth: 1440,
	windowHeight: 900,
	language: "en-US",
	browser: "Mozilla/5.0",
	time: new Date("2026-12-21T14:30:00Z"),
};

describe("feedbackContext", () => {
	it("should list every fact with its label when it reads the page", () => {
		const expectedResult = {
			Page: "https://arkadic.dev/companies/AAPL",
			Title: "Apple Inc. | Arkadic",
			Environment: "development",
			Theme: "dark",
			Window: "1440 × 900",
			Language: "en-US",
			Browser: "Mozilla/5.0",
			Time: "2026-12-21T14:30:00.000Z",
		};

		const result = feedbackContext(FACTS);

		expect(result).toEqual(expectedResult);
	});

	it("should name production when the host is the production site", () => {
		const expectedResult = "production";

		const result = feedbackContext({
			...FACTS,
			host: "arkadic.com",
		}).Environment;

		expect(result).toBe(expectedResult);
	});

	it("should cut a value to the limit of the function when the value is longer", () => {
		const expectedResult = MAX_ENTRY_LENGTH;

		const result = feedbackContext({ ...FACTS, browser: "x".repeat(900) })
			.Browser?.length;

		expect(result).toBe(expectedResult);
	});

	it("should name the first page when the visitor began the draft on another page", () => {
		const expectedResult = "https://arkadic.dev/screener";

		const result = feedbackContext({
			...FACTS,
			startUrl: "https://arkadic.dev/screener",
		})["Started on"];

		expect(result).toBe(expectedResult);
	});
});
