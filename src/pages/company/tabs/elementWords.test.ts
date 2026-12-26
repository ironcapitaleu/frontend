import { describe, expect, it } from "vitest";

import { elementWords } from "./elementWords";

describe("elementWords", () => {
	it.each([
		["PaymentsToDevelopSoftware", "Payments to develop software"],
		[
			"NetCashProvidedByUsedInInvestingActivities",
			"Net cash provided by (used in) investing activities",
		],
	])(
		"should write %s as words when it reads the element",
		(element, expectedResult) => {
			const result = elementWords(element);

			expect(result).toBe(expectedResult);
		},
	);
});
