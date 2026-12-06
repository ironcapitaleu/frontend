import { describe, expect, it } from "vitest";

import {
	DEFAULT_SIDE_BY_SIDE_VIEW,
	type MainTickerLookup,
	mainTickerLookup,
	parseSideBySideQuery,
	type SideBySideView,
	writeSideBySideQuery,
} from "./url";

/** Main tickers by every ticker of a company, as `companies.json` lists them. */
const MAIN_TICKERS: Readonly<Record<string, string>> = {
	AAPL: "AAPL",
	AMZN: "AMZN",
	GOOG: "GOOGL",
	GOOGL: "GOOGL",
	META: "META",
	MSFT: "MSFT",
	NVDA: "NVDA",
	TSLA: "TSLA",
};

const lookup: MainTickerLookup = (ticker) =>
	MAIN_TICKERS[ticker.toUpperCase()] ?? null;

/** Parses `query` and writes it back, as the page does before it replaces the URL. */
function clean(query: string): string {
	return writeSideBySideQuery(parseSideBySideQuery(query, lookup));
}

describe("parseSideBySideQuery", () => {
	it("should return the default view when the query string is empty", () => {
		const expectedResult = DEFAULT_SIDE_BY_SIDE_VIEW;

		const result = parseSideBySideQuery("", lookup);

		expect(result).toEqual(expectedResult);
	});

	it("should hold each company in its slot when an entry is empty", () => {
		const expectedResult: SideBySideView = {
			...DEFAULT_SIDE_BY_SIDE_VIEW,
			companies: [
				{ ticker: "AAPL", known: true },
				null,
				{ ticker: "NVDA", known: true },
			],
			metric: "free-cash-flow",
		};

		const result = parseSideBySideQuery(
			"?companies=AAPL,,NVDA&metric=free-cash-flow",
			lookup,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep an unknown ticker in its slot when no company has it", () => {
		const expectedResult = [
			{ ticker: "AAPL", known: true },
			{ ticker: "ZZZZ", known: false },
			{ ticker: "NVDA", known: true },
		];

		const result = parseSideBySideQuery(
			"companies=AAPL,zzzz,NVDA",
			lookup,
		).companies;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the log scale when the metric is operating margin", () => {
		const expectedResult = "log";

		const result = parseSideBySideQuery(
			"metric=operating-margin&scale=log",
			lookup,
		).scale;

		expect(result).toBe(expectedResult);
	});

	it("should resolve a ticker when the entry has spaces around it", () => {
		const expectedResult = "companies=AAPL,MSFT";

		const result = clean("companies=%20aapl%20,+msft");

		expect(result).toBe(expectedResult);
	});

	it("should write the main ticker in upper case when the lookup returns lower case", () => {
		const lowerCaseLookup: MainTickerLookup = (ticker) =>
			lookup(ticker)?.toLowerCase() ?? null;
		const expectedResult = "companies=GOOGL";

		const result = writeSideBySideQuery(
			parseSideBySideQuery("companies=GOOG", lowerCaseLookup),
		);

		expect(result).toBe(expectedResult);
	});

	it("should look up at most five entries when the URL holds more than five", () => {
		const looked: string[] = [];
		const countingLookup: MainTickerLookup = (ticker) => {
			looked.push(ticker);
			return lookup(ticker);
		};
		const expectedResult = 5;

		parseSideBySideQuery(
			"companies=AAPL,MSFT,NVDA,AMZN,META,TSLA",
			countingLookup,
		);
		const result = looked.length;

		expect(result).toBe(expectedResult);
	});
});

describe("writeSideBySideQuery", () => {
	it("should write an empty string when the view is the default", () => {
		const expectedResult = "";

		const result = writeSideBySideQuery(DEFAULT_SIDE_BY_SIDE_VIEW);

		expect(result).toBe(expectedResult);
	});

	it("should leave out the free slots at the end when the page frees the last slot", () => {
		const view: SideBySideView = {
			...DEFAULT_SIDE_BY_SIDE_VIEW,
			companies: [{ ticker: "AAPL", known: true }, null, null],
		};
		const expectedResult = "companies=AAPL";

		const result = writeSideBySideQuery(view);

		expect(result).toBe(expectedResult);
	});

	it("should write every parameter in table order when none is at its default", () => {
		const view: SideBySideView = {
			companies: [{ ticker: "MSFT", known: true }],
			metric: "net-income",
			period: "quarterly",
			scale: "log",
			focus: ["MSFT"],
		};
		const expectedResult =
			"companies=MSFT&metric=net-income&period=quarterly&scale=log&focus=MSFT";

		const result = writeSideBySideQuery(view);

		expect(result).toBe(expectedResult);
	});

	it("should encode an unknown entry when it holds a character a URL reserves", () => {
		const view: SideBySideView = {
			...DEFAULT_SIDE_BY_SIDE_VIEW,
			companies: [{ ticker: "A&B", known: false }],
		};
		const expectedResult = "companies=A%26B";

		const result = writeSideBySideQuery(view);

		expect(result).toBe(expectedResult);
	});
});

describe("cleaning rules of DESIGN.md §9", () => {
	it("should write the main ticker in upper case when the URL names another ticker of the company", () => {
		const expectedResult = "companies=GOOGL";

		const result = clean("companies=goog");

		expect(result).toBe(expectedResult);
	});

	it("should write an unknown ticker in upper case when no company has it", () => {
		const expectedResult = "companies=AAPL,ZZZZ";

		const result = clean("companies=aapl,zzzz");

		expect(result).toBe(expectedResult);
	});

	it("should empty a second entry of the same company when the URL names it twice", () => {
		const expectedResult = "companies=GOOGL,,NVDA";

		const result = clean("companies=GOOGL,goog,NVDA");

		expect(result).toBe(expectedResult);
	});

	it("should drop the entries after the fifth when the URL holds more than five", () => {
		const expectedResult = "companies=AAPL,MSFT,NVDA,AMZN,META";

		const result = clean("companies=AAPL,MSFT,NVDA,AMZN,META,TSLA");

		expect(result).toBe(expectedResult);
	});

	it("should count an emptied entry as a slot when it drops the entries after the fifth", () => {
		const expectedResult = "companies=AAPL,,MSFT,NVDA,AMZN";

		const result = clean("companies=AAPL,AAPL,MSFT,NVDA,AMZN,META");

		expect(result).toBe(expectedResult);
	});

	it("should empty a second unknown entry when the URL names the same unknown ticker twice", () => {
		const expectedResult = "companies=ZZZZ,,AAPL";

		const result = clean("companies=zzzz,ZZZZ,AAPL");

		expect(result).toBe(expectedResult);
	});

	it("should drop the empty entries at the end when the URL ends in commas", () => {
		const expectedResult = "companies=AAPL";

		const result = clean("companies=AAPL,,,");

		expect(result).toBe(expectedResult);
	});

	it("should leave out the companies when every entry is empty", () => {
		const expectedResult = "";

		const result = clean("companies=,,");

		expect(result).toBe(expectedResult);
	});

	it("should leave out each parameter when it holds its default", () => {
		const expectedResult = "companies=AAPL";

		const result = clean(
			"companies=AAPL&metric=revenue&period=annual&scale=linear",
		);

		expect(result).toBe(expectedResult);
	});

	it("should set the metric to its default when the URL names an unknown metric", () => {
		const expectedResult = "revenue";

		const result = parseSideBySideQuery("metric=ebitda", lookup).metric;

		expect(result).toBe(expectedResult);
	});

	it("should set the period to its default when the URL names an unknown period", () => {
		const expectedResult = "annual";

		const result = parseSideBySideQuery("period=monthly", lookup).period;

		expect(result).toBe(expectedResult);
	});

	it("should set the scale to its default when the URL names an unknown scale", () => {
		const expectedResult = "linear";

		const result = parseSideBySideQuery("scale=sqrt", lookup).scale;

		expect(result).toBe(expectedResult);
	});

	it("should write the focus as main tickers in slot order when the URL names them in another order and case", () => {
		const expectedResult = "companies=AAPL,MSFT,GOOGL&focus=MSFT,GOOGL";

		const result = clean("companies=AAPL,MSFT,GOOGL&focus=goog,msft");

		expect(result).toBe(expectedResult);
	});

	it("should drop an unknown ticker, a company not held, and a second entry from the focus when the URL names them", () => {
		const expectedResult = "companies=AAPL,MSFT,NVDA&focus=MSFT";

		const result = clean("companies=AAPL,MSFT,NVDA&focus=ZZZZ,TSLA,MSFT,msft");

		expect(result).toBe(expectedResult);
	});

	it("should leave out the focus when it names every held company with a known ticker", () => {
		const expectedResult = "companies=AAPL,ZZZZ,MSFT";

		const result = clean("companies=AAPL,ZZZZ,MSFT&focus=MSFT,AAPL");

		expect(result).toBe(expectedResult);
	});

	it("should leave out the focus when it names only unknown tickers", () => {
		const expectedResult = "companies=AAPL,ZZZZ,MSFT";

		const result = clean("companies=AAPL,ZZZZ,MSFT&focus=ZZZZ");

		expect(result).toBe(expectedResult);
	});
});

describe("round trip of the examples of DESIGN.md §9", () => {
	it("should write the same query string when the URL holds the free-slot example", () => {
		const expectedResult = "companies=AAPL,,NVDA&metric=free-cash-flow";

		const result = clean("companies=AAPL,,NVDA&metric=free-cash-flow");

		expect(result).toBe(expectedResult);
	});

	it("should write the cleaned query string when the URL holds the goog example", () => {
		const expectedResult = "companies=GOOGL";

		const result = clean(clean("companies=goog"));

		expect(result).toBe(expectedResult);
	});

	it("should parse the written view back to the same view when the view has a free slot", () => {
		const view: SideBySideView = {
			...DEFAULT_SIDE_BY_SIDE_VIEW,
			companies: [
				{ ticker: "AAPL", known: true },
				null,
				{ ticker: "NVDA", known: true },
			],
			metric: "free-cash-flow",
		};
		const expectedResult = view;

		const result = parseSideBySideQuery(writeSideBySideQuery(view), lookup);

		expect(result).toEqual(expectedResult);
	});
});

describe("mainTickerLookup", () => {
	const listings = [
		{ cik: "0000320193", name: "Apple Inc.", tickers: ["AAPL"] },
		{ cik: "0001652044", name: "Alphabet Inc.", tickers: ["GOOGL", "GOOG"] },
	];

	it("should find the main ticker when given a second ticker in lower case", () => {
		const expectedResult = "GOOGL";

		const result = mainTickerLookup(listings)("goog");

		expect(result).toBe(expectedResult);
	});

	it("should return null when no company has the ticker", () => {
		const expectedResult = null;

		const result = mainTickerLookup(listings)("ZZZZ");

		expect(result).toBe(expectedResult);
	});
});
