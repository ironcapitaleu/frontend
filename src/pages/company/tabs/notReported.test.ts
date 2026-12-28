import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { noOperatingIncomeCompanyFile } from "../../../test/fixtures/company/no-operating-income-company-file";
import { operatingIncomeProof } from "./notReported";

const file = parseCompanyFile(noOperatingIncomeCompanyFile());

describe("operatingIncomeProof", () => {
	it("should name the annual report when the income statement has a row of the operating income", () => {
		const expectedResult = "0000320193-26-000026";

		const result = operatingIncomeProof(
			file,
			statementLayouts.industrial,
			"income",
		);

		expect(result).toBe(expectedResult);
	});

	it.each(["balance", "cashFlow"] as const)(
		"should be null when the card shows the %s statement",
		(statement) => {
			const expectedResult = null;

			const result = operatingIncomeProof(
				file,
				statementLayouts.industrial,
				statement,
			);

			expect(result).toBe(expectedResult);
		},
	);

	it.each(["bank", "insurer"] as const)(
		"should be null when the company is a %s, whose statement has no such row",
		(template) => {
			const expectedResult = null;

			const result = operatingIncomeProof(
				file,
				statementLayouts[template],
				"income",
			);

			expect(result).toBe(expectedResult);
		},
	);
});
