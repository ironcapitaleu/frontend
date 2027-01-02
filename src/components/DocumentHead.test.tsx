import userEvent from "@testing-library/user-event";
import { Link } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CompanySource } from "../lib/company/source";
import { Ticker } from "../lib/domain/ticker";
import { alwaysFailingCompanySource } from "../test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "../test/fixtures/company/always-loaded";
import { act, render, screen, waitFor } from "../test/render";
import { DocumentHead } from "./DocumentHead";

const APPLE_TITLE =
	"Apple Inc. (AAPL) Financials: Revenue, Profit, and Free Cash Flow | Arkadic";

function renderAt(
	path: string,
	companyListSource = alwaysLoadedCompanyListSource(),
	companySource?: CompanySource,
) {
	return render(
		<>
			<DocumentHead />
			<Link to="/no-such-page">Broken link</Link>
			<Link to="/companies/MSFT">Microsoft</Link>
			<Link to="/companies/AAPL">Apple</Link>
			<Link to="/companies/AAPL/filings">Filings</Link>
		</>,
		{ initialEntries: [path], companyListSource, companySource },
	);
}

async function titleIs(title: string) {
	await waitFor(() => {
		if (document.title !== title) throw new Error(document.title);
	});
}

/** The parts of the head that `DocumentHead` writes, next to the title. */
function headParts() {
	const read = (selector: string, attribute: string) =>
		document.head.querySelector(selector)?.getAttribute(attribute) ?? null;
	return {
		description: read('meta[name="description"]', "content"),
		canonical: read('link[rel="canonical"]', "href"),
		robots: read('meta[name="robots"]', "content"),
	};
}

/** Puts the head that the host writes for Apple into the document, with `title`. */
function serveAppleHead(title = APPLE_TITLE) {
	document.title = title;
	document.head.insertAdjacentHTML(
		"beforeend",
		`<meta property="og:title" content="${title}"><link rel="canonical" href="https://arkadic.com/companies/AAPL">`,
	);
}

/** A source of company files that never answers. */
const pendingSource = { load: () => new Promise<never>(() => {}) };

/** A list of companies that never loads. */
const pendingListSource = { list: () => new Promise<never>(() => {}) };

describe("DocumentHead", () => {
	afterEach(() => {
		document.head.replaceChildren();
	});

	it("should name the company in the title when the address is a company page", async () => {
		renderAt("/companies/AAPL");

		const expectedResult = APPLE_TITLE;

		await titleIs(expectedResult);
		const result = document.title;

		expect(result).toBe(expectedResult);
	});

	it("should not load the list of companies when the host wrote the head", async () => {
		serveAppleHead();
		const list = vi.fn(alwaysLoadedCompanyListSource().list);
		renderAt("/companies/AAPL", { list });

		const expectedResult = 0;

		await act(async () => {});
		const result = list.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should name the company in the title when the visitor opens its page from another page and its file still loads", async () => {
		renderAt("/about", alwaysLoadedCompanyListSource(), pendingSource);

		const expectedResult = "MICROSOFT CORP";

		await userEvent.click(screen.getByRole("link", { name: "Microsoft" }));
		await act(async () => {});
		const result = document.title;

		expect(result).toContain(expectedResult);
	});

	it("should name the company in the title when the visitor returns to the first address and its file loads again", async () => {
		const { load } = alwaysLoadedCompanySource();
		const answersOnce = {
			load: vi
				.fn<CompanySource["load"]>(() => new Promise<never>(() => {}))
				.mockImplementationOnce(load),
		};
		renderAt("/companies/AAPL", alwaysLoadedCompanyListSource(), answersOnce);
		await titleIs(APPLE_TITLE);
		await userEvent.click(screen.getByRole("link", { name: "Microsoft" }));

		const expectedResult = "Apple Inc.";

		await userEvent.click(screen.getByRole("link", { name: "Apple" }));
		await act(async () => {});
		const result = document.title;

		expect(result).toContain(expectedResult);
	});

	it("should still name the company when the visitor leaves the first tab and the list of companies has not loaded", async () => {
		serveAppleHead();
		renderAt("/companies/AAPL", pendingListSource);
		await act(async () => {});

		const expectedResult = "Apple Inc. (AAPL) SEC Filings";

		await userEvent.click(screen.getByRole("link", { name: "Filings" }));
		const result = document.title;

		expect(result).toContain(expectedResult);
	});

	it("should name the company from the list when its file does not hold the symbol", async () => {
		const { load } = alwaysLoadedCompanySource();
		renderAt("/companies/MSFT", undefined, {
			load: () => load(Ticker.parse("AAPL")),
		});

		const expectedResult = "MICROSOFT CORP";

		await act(async () => {});
		const result = document.title;

		expect(result).toContain(expectedResult);
	});

	it("should not load the list of companies when the visitor changes the tab", async () => {
		serveAppleHead();
		const list = vi.fn(alwaysLoadedCompanyListSource().list);
		renderAt("/companies/AAPL", { list });
		await act(async () => {});

		const expectedResult = 0;

		await userEvent.click(screen.getByRole("link", { name: "Filings" }));
		const result = list.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should write the description and the canonical link when the page has them", () => {
		renderAt("/contact");

		const expectedResult = {
			description: "Arkadic is based in Zürich, Switzerland.",
			canonical: "https://arkadic.com/contact",
			robots: null,
		};

		const result = headParts();

		expect(result).toEqual(expectedResult);
	});

	it("should keep nothing of the company when the visitor opens an unknown address", async () => {
		renderAt("/companies/AAPL");
		await titleIs(APPLE_TITLE);
		const user = userEvent.setup();

		const expectedResult = {
			description: null,
			canonical: null,
			robots: "noindex",
		};

		await user.click(screen.getByRole("link", { name: "Broken link" }));
		const result = headParts();

		expect(result).toEqual(expectedResult);
	});

	it("should load no company file when the tab is unknown", async () => {
		const load = vi.fn<CompanySource["load"]>();
		renderAt("/companies/AAPL/nope", undefined, { load });

		const expectedResult = 0;

		await titleIs("Page Not Found | Arkadic");
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the head of the host when the list of companies has not loaded", () => {
		serveAppleHead();
		renderAt("/companies/AAPL", pendingListSource);

		const expectedResult = {
			title: APPLE_TITLE,
			canonical: "https://arkadic.com/companies/AAPL",
		};

		const result = {
			title: document.title,
			canonical: headParts().canonical,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should keep the head of the host when the name of the company has spaces in a row", () => {
		serveAppleHead("Apple     Inc. (AAPL) | Arkadic");
		renderAt("/companies/AAPL", pendingListSource);

		const expectedResult = "https://arkadic.com/companies/AAPL";

		const result = headParts().canonical;

		expect(result).toBe(expectedResult);
	});

	it("should name the tab in general words when the company file fails", async () => {
		renderAt("/companies/AAPL", undefined, alwaysFailingCompanySource());

		const expectedResult =
			"Apple Inc. (AAPL) Financials and SEC Filings | Arkadic";

		await titleIs(expectedResult);
		const result = document.title;

		expect(result).toBe(expectedResult);
	});

	it("should keep the head of the host when the company file fails", async () => {
		serveAppleHead();
		renderAt("/companies/AAPL", undefined, alwaysFailingCompanySource());

		const expectedResult = APPLE_TITLE;

		await act(async () => {});
		const result = document.title;

		expect(result).toBe(expectedResult);
	});

	it("should write its own head when the host left the title of app.html", () => {
		serveAppleHead("Arkadic");
		renderAt("/companies/AAPL", pendingListSource);

		const expectedResult = "AAPL | Arkadic";

		const result = document.title;

		expect(result).toBe(expectedResult);
	});

	it("should replace the head of the host when the visitor opens another company before the list and the file load", async () => {
		serveAppleHead();
		renderAt("/companies/AAPL", pendingListSource, pendingSource);
		const user = userEvent.setup();

		const expectedResult = "MSFT | Arkadic";

		await user.click(screen.getByRole("link", { name: "Microsoft" }));
		const result = document.title;

		expect(result).toBe(expectedResult);
	});

	it("should not load the list of companies when the address is not a company page", () => {
		const list = vi.fn(alwaysLoadedCompanyListSource().list);
		renderAt("/about", { list });

		const expectedResult = 0;

		const result = list.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
