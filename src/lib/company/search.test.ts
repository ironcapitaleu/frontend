import { describe, expect, it } from "vitest";

import {
	bestHit,
	type CompanyMatch,
	companyPath,
	MAX_MATCHES,
	matchCompanies,
	pageTicker,
	scopeOf,
	withScope,
} from "./search";
import type { CompanyListing } from "./source";

const apple: CompanyListing = {
	cik: "0000320193",
	name: "Apple Inc.",
	tickers: ["AAPL"],
};
const alphabet: CompanyListing = {
	cik: "0001652044",
	name: "Alphabet Inc.",
	tickers: ["GOOGL", "GOOG"],
};
const applied: CompanyListing = {
	cik: "0000006951",
	name: "APPLIED MATERIALS INC",
	tickers: ["AMAT"],
};
const aaplHoldings: CompanyListing = {
	cik: "0000000001",
	name: "Pineapple Holdings",
	tickers: ["AAPLX"],
};
const hamilton: CompanyListing = {
	cik: "0001433642",
	name: "Hamilton Lane INC",
	tickers: ["HLNE"],
};
const noTicker: CompanyListing = {
	cik: "0000000002",
	name: "Apple Hospitality Trust",
	tickers: [],
};

/** `count` made-up companies whose tickers all start with `A`. */
function manyListings(count: number): CompanyListing[] {
	return Array.from({ length: count }, (_, index) => ({
		cik: String(index + 1).padStart(10, "0"),
		name: `Company ${index + 1}`,
		tickers: [`A${index + 1}`],
	}));
}

function ciks(matches: readonly CompanyMatch[]): string[] {
	return matches.map((match) => match.listing.cik);
}

const berkshire: CompanyListing = {
	cik: "0001067983",
	name: "BERKSHIRE HATHAWAY INC",
	tickers: ["BRK-B", "BRK-A"],
};
const threeD: CompanyListing = {
	cik: "0000910638",
	name: "3D SYSTEMS CORP",
	tickers: ["DDD"],
};

describe("matchCompanies", () => {
	it("should return no company when the query is blank", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple, alphabet], "   "));

		expect(result).toEqual(expectedResult);
	});

	it("should match a company by the start of its second ticker when the query is in lower case", () => {
		const expectedResult = [alphabet.cik];

		const result = ciks(matchCompanies([apple, alphabet], "goog"));

		expect(result).toEqual(expectedResult);
	});

	it("should match a company by a part of its name when the query is trimmed and in lower case", () => {
		const expectedResult = [applied.cik];

		const result = ciks(matchCompanies([apple, applied], "  materials "));

		expect(result).toEqual(expectedResult);
	});

	it("should list ticker matches before name matches when the query matches both", () => {
		const expectedResult = [applied.cik, hamilton.cik];

		const result = ciks(matchCompanies([hamilton, applied], "am"));

		expect(result).toEqual(expectedResult);
	});

	it("should list the exact ticker first when a longer ticker starts with the query too", () => {
		const expectedResult = [apple.cik, aaplHoldings.cik];

		const result = ciks(matchCompanies([aaplHoldings, apple], "aapl"));

		expect(result).toEqual(expectedResult);
	});

	it("should list a company once when its ticker and its name both match", () => {
		const expectedResult = [alphabet.cik];

		const result = ciks(
			matchCompanies([{ ...alphabet, name: "Google Holdings" }], "goo"),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return no company when nothing matches", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple, alphabet], "zzz"));

		expect(result).toEqual(expectedResult);
	});

	it("should return at most eight companies when more match", () => {
		const expectedResult = MAX_MATCHES;

		const result = matchCompanies(manyListings(20), "a").length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the order of the list among tickers of equal length when many match", () => {
		const expectedResult = ["A1", "A2", "A3"];

		const result = matchCompanies(manyListings(3), "a").map(
			(match) => match.ticker,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should show the ticker equal to the query when it is not the first ticker", () => {
		const expectedResult = "GOOG";

		const result = matchCompanies([alphabet], "goog")[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should show the first ticker when it starts with the query and no ticker equals it", () => {
		const expectedResult = "GOOGL";

		const result = matchCompanies([alphabet], "goo")[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should show the shortest matching ticker when the first ticker does not start with the query", () => {
		const expectedResult = "XFOO";

		const result = matchCompanies(
			[{ ...apple, tickers: ["FOXA", "XFOO1", "XFOO"] }],
			"xfo",
		)[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should read a dot as a dash when the query names a share class", () => {
		const expectedResult = "BRK-B";

		const result = matchCompanies([berkshire], "brk.b")[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should put a ticker match in the identifier group when the query matches a ticker", () => {
		const expectedResult = "identifier";

		const result = matchCompanies([apple], "aapl")[0].group;

		expect(result).toBe(expectedResult);
	});

	it("should put a name match in the name group with its first ticker when the query matches a name", () => {
		const expectedResult = { group: "name", ticker: "AMAT" };

		const [match] = matchCompanies([applied], "materials");
		const result = { group: match.group, ticker: match.ticker };

		expect(result).toEqual(expectedResult);
	});

	it("should show no ticker when a name match has no valid ticker", () => {
		const expectedResult = null;

		const result = matchCompanies([noTicker], "hospitality")[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should match a CIK by its digits without leading zeros when the query is all digits", () => {
		const expectedResult = [apple.cik];

		const result = ciks(matchCompanies([alphabet, apple], "320193"));

		expect(result).toEqual(expectedResult);
	});

	it("should match a CIK with its leading zeros when the query has them", () => {
		const expectedResult = [apple.cik];

		const result = ciks(matchCompanies([alphabet, apple], "0000320193"));

		expect(result).toEqual(expectedResult);
	});

	it("should mark a CIK match with the digits it matched when the query is all digits", () => {
		const expectedResult = { byCik: true, needle: "320193" };

		const [match] = matchCompanies([apple], "0320193");
		const result = { byCik: match.byCik, needle: match.needle };

		expect(result).toEqual(expectedResult);
	});

	it("should match a name when the query is all digits", () => {
		const expectedResult = [threeD.cik];

		const result = ciks(matchCompanies([threeD], "3"));

		expect(result).toEqual(expectedResult);
	});

	it("should not match a ticker when the query is all digits", () => {
		const expectedResult: string[] = [];

		const result = ciks(
			matchCompanies(
				[{ cik: "0000000009", name: "Nine Corp", tickers: ["360"] }],
				"360",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should list CIK matches before name matches when the query is all digits", () => {
		const expectedResult = [apple.cik, "0000000010"];

		const result = ciks(
			matchCompanies(
				[{ cik: "0000000010", name: "320193 Holdings", tickers: [] }, apple],
				"320193",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a name match when CIKs that start with the digits fill the list", () => {
		const cikHits = Array.from({ length: 8 }, (_, index) => ({
			cik: `000180000${index}`,
			name: `Company ${"ABCDEFGH"[index]}`,
			tickers: [],
		}));
		const degree = {
			cik: "0000893739",
			name: "180 Degree Capital",
			tickers: [],
		};

		const expectedResult = [
			...cikHits.slice(0, 7).map(({ cik }) => cik),
			degree.cik,
		];

		const result = ciks(matchCompanies([...cikHits, degree], "180"));

		expect(result).toEqual(expectedResult);
	});

	it("should match no CIK when the query is only zeros", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple, noTicker], "000"));

		expect(result).toEqual(expectedResult);
	});

	it("should list the exact CIK first when a longer CIK starts with the query too", () => {
		const expectedResult = ["0000000001", "0000000012"];

		const result = ciks(
			matchCompanies(
				[
					{ ...apple, cik: "0000000012" },
					{ ...apple, cik: "0000000001" },
				],
				"1",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should list a name that starts with the query as a word first when other names hold it too", () => {
		const expectedResult = ["0000000003", "0000000004", "0000000005"];

		const result = ciks(
			matchCompanies(
				[
					{ cik: "0000000005", name: "Pinevisa Ltd", tickers: [] },
					{ cik: "0000000004", name: "Visant Corp", tickers: [] },
					{ cik: "0000000003", name: "Visa Inc.", tickers: [] },
				],
				"visa",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should list a later word that is the query before one inside a word when no name starts with it", () => {
		const expectedResult = ["0000000006", "0000000007"];

		const result = ciks(
			matchCompanies(
				[
					{ cik: "0000000007", name: "Grandvisa Corp", tickers: [] },
					{ cik: "0000000006", name: "First Visa Bank", tickers: [] },
				],
				"visa",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should rank a name by its best place when the query sits inside a word before it sits as a word", () => {
		const expectedResult = ["0000000008", "0000000007"];

		const result = ciks(
			matchCompanies(
				[
					{ cik: "0000000007", name: "Grandvisa Corp", tickers: [] },
					{ cik: "0000000008", name: "Pinevisa Visa Holdings", tickers: [] },
				],
				"visa",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should list a later word that is the query before a later word that starts with it", () => {
		const expectedResult = ["0000000003", "0000000004"];

		const result = ciks(
			matchCompanies(
				[
					{ cik: "0000000004", name: "First Visant", tickers: [] },
					{ cik: "0000000003", name: "First Visa", tickers: [] },
				],
				"visa",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should rank a ticker match by its shortest ticker when the shown ticker is longer", () => {
		const expectedResult = ["0000000012", "0000000011"];

		const result = ciks(
			matchCompanies(
				[
					{ cik: "0000000011", name: "Four Corp", tickers: ["ABCD"] },
					{ cik: "0000000012", name: "Three Corp", tickers: ["ABCDE", "ABC"] },
				],
				"ab",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should match only tickers when the query starts with ticker:", () => {
		const expectedResult = [applied.cik];

		const result = ciks(matchCompanies([hamilton, applied], "ticker:am"));

		expect(result).toEqual(expectedResult);
	});

	it("should match only names when the query starts with name:", () => {
		const expectedResult = [hamilton.cik];

		const result = ciks(matchCompanies([applied, hamilton], "name:am"));

		expect(result).toEqual(expectedResult);
	});

	it("should read a dot as a dash when the query starts with ticker:", () => {
		const expectedResult = "BRK-B";

		const result = matchCompanies([berkshire], "ticker:brk.b")[0].ticker;

		expect(result).toBe(expectedResult);
	});

	it("should match a name of digits when the query starts with name:", () => {
		const expectedResult = ["0000893739"];

		const result = ciks(
			matchCompanies(
				[
					{ cik: "0001800000", name: "Other Corp", tickers: [] },
					{ cik: "0000893739", name: "180 Degree Capital", tickers: [] },
				],
				"name:180",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should match a CIK when the query starts with cik: and holds digits", () => {
		const expectedResult = [apple.cik];

		const result = ciks(matchCompanies([alphabet, apple], "CIK: 320193"));

		expect(result).toEqual(expectedResult);
	});

	it("should match no name when the query starts with cik: and holds digits", () => {
		const expectedResult: string[] = [];

		const result = ciks(
			matchCompanies(
				[{ cik: "0000893739", name: "180 Degree Capital", tickers: [] }],
				"cik:180",
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return no company when the query starts with cik: and holds a letter", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple], "cik:aapl"));

		expect(result).toEqual(expectedResult);
	});

	it("should return no company when the query holds only a prefix", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple], "name:"));

		expect(result).toEqual(expectedResult);
	});
});

describe("scopeOf", () => {
	it("should read the scope and the trimmed text when the query starts with a prefix in capitals", () => {
		const expectedResult = { scope: "cik", text: "320193" };

		const result = scopeOf("  CIK: 320193 ");

		expect(result).toEqual(expectedResult);
	});

	it("should search everything when the query starts with no known prefix", () => {
		const expectedResult = { scope: "any", text: "lei:5493" };

		const result = scopeOf("lei:5493");

		expect(result).toEqual(expectedResult);
	});
});

describe("bestHit", () => {
	it("should return the place of a later whole word when an inner match comes first", () => {
		const expectedResult = { at: 9, rank: 2 };

		const result = bestHit("Pinevisa Visa Holdings", "VISA");

		expect(result).toEqual(expectedResult);
	});

	it("should return the first place when two places share a rank", () => {
		const expectedResult = { at: 3, rank: 4 };

		const result = bestHit("0001001", "1");

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the needle is empty", () => {
		const expectedResult = null;

		const result = bestHit("Apple Inc.", "");

		expect(result).toBe(expectedResult);
	});
});

describe("companyPath", () => {
	it("should open the page of the first ticker when the company has tickers", () => {
		const expectedResult = "/companies/GOOGL";

		const result = companyPath(alphabet);

		expect(result).toBe(expectedResult);
	});

	it("should open the page of the CIK when the company has no ticker", () => {
		const expectedResult = "/companies/0000000002";

		const result = companyPath(noTicker);

		expect(result).toBe(expectedResult);
	});

	it("should skip a ticker that Ticker.parse rejects when a later ticker is valid", () => {
		const expectedResult = "/companies/BRK.B";

		const result = companyPath({ ...apple, tickers: ["BRK/B", "brk.b"] });

		expect(result).toBe(expectedResult);
	});
});

describe("pageTicker", () => {
	it("should return null when no ticker of the company is valid", () => {
		const expectedResult = null;

		const result = pageTicker({ ...apple, tickers: ["BRK/B"] });

		expect(result).toBe(expectedResult);
	});
});

describe("withScope", () => {
	it("should put the prefix of the scope before the text when the query has no prefix", () => {
		const expectedResult = "ticker:brk-b";

		const result = withScope("brk-b", "ticker");

		expect(result).toBe(expectedResult);
	});

	it("should replace the prefix when the query has another one", () => {
		const expectedResult = "cik:1067983";

		const result = withScope("name: 1067983", "cik");

		expect(result).toBe(expectedResult);
	});

	it("should keep the last space when the query ends with one", () => {
		const expectedResult = "name:berkshire ";

		const result = withScope("berkshire ", "name");

		expect(result).toBe(expectedResult);
	});

	it("should drop the prefix when the scope is any", () => {
		const expectedResult = "berkshire";

		const result = withScope("NAME:berkshire", "any");

		expect(result).toBe(expectedResult);
	});
});
