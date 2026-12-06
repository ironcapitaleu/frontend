import { describe, expect, it } from "vitest";

import { FailedCompanyRequest } from "../../../lib/company/errors";
import { failingOnceCompanyListSource } from "./failing-once";

describe("failingOnceCompanyListSource", () => {
	it("should reject with FailedCompanyRequest when asked for the list the first time", async () => {
		const source = failingOnceCompanyListSource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.list();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should list the six fixture companies when asked for the list a second time", async () => {
		const source = failingOnceCompanyListSource();
		await source.list().catch(() => null);

		const expectedResult = 6;

		const result = (await source.list()).length;

		expect(result).toBe(expectedResult);
	});
});
