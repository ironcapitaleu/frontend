import { describe, expect, it } from "vitest";

import { pagesByCik } from "./pagesByCik.mjs";

/** Reads one page for every company but `BAD`. */
async function readPages(cik) {
	if (cik === "BAD") {
		throw new Error("no such file");
	}
	return ["segments"];
}

const ignoreLog = () => {};

describe("pagesByCik", () => {
	it("should leave out only the company whose file fails when the other files are readable", async () => {
		const expectedResult = new Map([
			["1", ["segments"]],
			["2", ["segments"]],
		]);

		const result = await pagesByCik(["1", "BAD", "2"], readPages, ignoreLog);

		expect(result).toEqual(expectedResult);
	});

	it("should name the company in the log when its file fails", async () => {
		const logged = [];
		const log = (level, event, _message, context) =>
			logged.push({ level, event, context });

		const expectedResult = [
			{
				level: "warn",
				event: "company_file_unreadable",
				context: { cik: "BAD", error: "no such file" },
			},
		];

		await pagesByCik(["1", "BAD"], readPages, log);
		const result = logged;

		expect(result).toEqual(expectedResult);
	});

	it("should throw when every file fails", async () => {
		const expectedResult = "no company file is readable";

		const result = pagesByCik(["BAD"], readPages, ignoreLog);

		await expect(result).rejects.toThrow(expectedResult);
	});
});
