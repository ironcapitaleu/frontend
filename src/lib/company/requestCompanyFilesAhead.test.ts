import { describe, expect, it } from "vitest";

import { requestCompanyFilesAhead } from "./requestCompanyFilesAhead";
import { SERVED_COMPANY_META } from "./servedCompany";
import { COMPANY_TABS, statementPage, tabPath } from "./tabs";

const APPLE = `<meta name="${SERVED_COMPANY_META}" content="AAPL 0000320193">`;
const LAYOUTS = "/data/layouts.json";

/** A page in which the host wrote `head`. */
function pageWith(head: string): Document {
	return new DOMParser().parseFromString(
		`<head>${head}</head><body></body>`,
		"text/html",
	);
}

/** The files that the page of Apple at `path` asks for. */
function filesAt(path: string): (string | null)[] {
	const page = pageWith(APPLE);
	requestCompanyFilesAhead(page, path);
	return [...page.querySelectorAll("link")].map((link) =>
		link.getAttribute("href"),
	);
}

describe("requestCompanyFilesAhead", () => {
	it("should ask for the file of the company when the host named one", () => {
		const page = pageWith(APPLE);

		const expectedResult = `<link rel="preload" as="fetch" crossorigin="anonymous" href="/data/companies/0000320193.json">`;

		requestCompanyFilesAhead(page, "/companies/AAPL");
		const result = page.querySelector("link")?.outerHTML;

		expect(result).toBe(expectedResult);
	});

	// The early script holds its own list of addresses, so these cases come from the tabs.
	it.each([
		...(["income", "balance", "cashFlow"] as const).map((statement) =>
			tabPath("AAPL", statementPage(statement)),
		),
		"/companies/AAPL/income-statement",
		"/companies/AAPL/Cash-Flow/",
	])(
		"should ask for the rows of the statements when the address is %s",
		(path) => {
			const expectedResult = true;

			const result = filesAt(path).includes(LAYOUTS);

			expect(result).toBe(expectedResult);
		},
	);

	it("should ask for the rows of the statements only when the tab is Financials", () => {
		const expectedResult = ["financials"];

		const result = COMPANY_TABS.filter((tab) =>
			filesAt(tabPath("AAPL", tab)).includes(LAYOUTS),
		).map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should ask for nothing when the host named no company", () => {
		const page = pageWith("");

		const expectedResult = null;

		requestCompanyFilesAhead(page, "/companies/AAPL/financials");
		const result = page.querySelector("link");

		expect(result).toBe(expectedResult);
	});
});
