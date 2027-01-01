import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import type { TabKey } from "@/lib/company/types";
import { annualOnlyCompanyFile } from "@/test/fixtures/company/annual-only-company-file";
import { render, screen } from "@/test/render";
import { CompanySummary } from "./CompanySummary";

describe("CompanySummary", () => {
	it.each<[TabKey]>([
		["overview"],
		["financials"],
		["segments"],
		["shareholderReturns"],
		["capitalStructure"],
		["filings"],
	])("should say that the figures are old when the tab is %s", (tab) => {
		const file = parseCompanyFile({
			...annualOnlyCompanyFile("JPY"),
			as_of: "2032-12-28",
		});
		render(<CompanySummary file={file} tab={tab} />);

		const expectedResult =
			"Old figures. The latest fiscal year that we have is FY2026, which ended on 2026-09-26.";

		const result = screen.getByText(/^Old figures\./).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show no line on old figures when the last fiscal year is current", () => {
		const file = parseCompanyFile(annualOnlyCompanyFile("JPY"));
		render(<CompanySummary file={file} tab="overview" />);

		const expectedResult = null;

		const result = screen.queryByText(/^Old figures\./);

		expect(result).toBe(expectedResult);
	});
});
