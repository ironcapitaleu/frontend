import { describe, expect, it } from "vitest";

import { FailedCompanyRequest } from "../../../lib/company/errors";
import { failingOnceCompanySource } from "./failing-once";

describe("failingOnceCompanySource", () => {
	it("should reject with FailedCompanyRequest when asked for the list the first time", async () => {
		const source = failingOnceCompanySource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.listCompanies();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should list the six fixture companies when asked for the list a second time", async () => {
		const source = failingOnceCompanySource();
		await source.listCompanies().catch(() => null);

		const expectedResult = 6;

		const result = (await source.listCompanies()).length;

		expect(result).toBe(expectedResult);
	});
});
