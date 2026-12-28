import { describe, expect, it } from "vitest";

import { FailedCompanyRequest } from "../../../lib/company/errors";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	failingOnceCompanyListSource,
	failingOnceValueOriginSource,
} from "./failing-once";
import { minimalCompanyFile } from "./minimal-company-file";

/** The company to ask for. The fakes answer the same for every company. */
const FILE = parseCompanyFile(minimalCompanyFile());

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

describe("failingOnceValueOriginSource", () => {
	it("should reject with FailedCompanyRequest when asked for the origins the first time", async () => {
		const source = failingOnceValueOriginSource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.origins(FILE);

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should serve the origins of the fixture when asked a second time", async () => {
		const source = failingOnceValueOriginSource();
		await source.origins(FILE).catch(() => null);

		const expectedResult = 4;

		const result = (await source.origins(FILE)).values.length;

		expect(result).toBe(expectedResult);
	});
});
