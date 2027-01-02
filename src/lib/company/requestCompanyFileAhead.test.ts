import { describe, expect, it } from "vitest";

import { GOLD_FILES_URL } from "./fileCompanySource";
import { requestCompanyFileAhead } from "./requestCompanyFileAhead";
import { SERVED_COMPANY_META } from "./servedCompany";

/** A page in which the host wrote `head`. */
function pageWith(head: string): Document {
	return new DOMParser().parseFromString(
		`<head>${head}</head><body></body>`,
		"text/html",
	);
}

describe("requestCompanyFileAhead", () => {
	it("should ask for the file of the company when the host named one", () => {
		const page = pageWith(
			`<meta name="${SERVED_COMPANY_META}" content="AAPL 0000320193">`,
		);

		const expectedResult = `<link rel="preload" as="fetch" crossorigin="anonymous" href="${GOLD_FILES_URL}/companies/0000320193.json">`;

		requestCompanyFileAhead(page);
		const result = page.querySelector("link")?.outerHTML;

		expect(result).toBe(expectedResult);
	});

	it("should ask for nothing when the host named no company", () => {
		const page = pageWith("");

		const expectedResult = null;

		requestCompanyFileAhead(page);
		const result = page.querySelector("link");

		expect(result).toBe(expectedResult);
	});
});
