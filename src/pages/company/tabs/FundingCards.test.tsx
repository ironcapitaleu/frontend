import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { render } from "../../../test/render";
import { FundingDonutCard } from "./FundingCards";

/** A company file of two fiscal years that holds parts of the liabilities, but no total of them. */
function fileWithoutLiabilities() {
	const file = minimalCompanyFile();
	const lines = {
		Equity: [50, 60],
		CurrentLiabilities: [40, 50],
		AccountsPayable: [10, 15],
	};
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: { ...file.financials.annual, lines },
		},
	});
}

describe("FundingDonutCard", () => {
	it("should open the parts of a side when the side has no total", async () => {
		const file = fileWithoutLiabilities();
		const { container } = render(<FundingDonutCard file={file} year={1} />);

		const expectedResult = [
			"Accounts payable",
			"Other current liabilities",
			"Equity",
		];

		await userEvent.click(
			screen.getByRole("button", { name: "Show the parts of liabilities" }),
		);
		const result = [...container.querySelectorAll('[data-part="name"]')].map(
			(name) => name.textContent,
		);

		expect(result).toEqual(expectedResult);
	});
});
