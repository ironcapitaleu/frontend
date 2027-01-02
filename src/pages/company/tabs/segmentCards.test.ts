import { segmentAxes } from "../../../lib/company/segmentAxes";
import { describe, expect, it } from "vitest";

import type {
	Segment,
	SegmentsHistory,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	alphabetWithParts,
	GOOGLE_SERVICES,
} from "../../../test/fixtures/company/alphabet-with-parts";
import { appleWithProducts } from "../../../test/fixtures/company/apple-with-products";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	foldParts,
	NO_PART_INCOME,
	NO_PRODUCT_INCOME,
	partsLink,
	OTHER_KEY,
	partsOf,
	type SegmentPart,
	segmentCards,
	segmentMargin,
	segmentParts,
	segmentsWithParts,
	type SegmentTableRow,
	segmentWindow,
	sortSegmentRows,
} from "./segmentCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const meta = parseCompanyFile(goldCompanyFiles.META);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL);

/** A part with one value of revenue and of operating income per fiscal year. */
function part(
	name: string,
	revenue: (number | null)[],
	operatingIncome: (number | null)[],
): SegmentPart {
	return { key: name, name, revenue, operatingIncome };
}

/** The company file of the minimal fixture with no segments. */
function fileWithoutSegments() {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		segments: { ...file.segments, segments: [] },
	});
}

describe("partsOf", () => {
	/** A history of three years with one entry per product and business segment, `null` for the whole company. */
	const productHistory = (
		entries: readonly (readonly [string, string | null, (number | null)[]])[],
	): SegmentsHistory => ({
		fiscalYears: apple.segments.fiscalYears.slice(0, 3),
		segments: entries.map(
			([member, parentMember, revenue]): Segment => ({
				axis: "product",
				member,
				name: member,
				parentMember,
				revenue,
				operatingIncome: revenue.map(() => null),
			}),
		),
	});

	it.each([
		{
			what: "leave out the products of the segments when the company files them as a whole too",
			entries: [
				["Merchant", null, [10, 20, 30]],
				["Merchant", "Americas", [6, 12, 18]],
				["Merchant", "Europe", [4, 8, 12]],
			],
			expectedResult: [["Merchant", null, [10, 20, 30]]],
		},
		{
			what: "add the products of the segments when a year has no product of the whole company",
			entries: [
				["Merchant", null, [null, null, 30]],
				["Merchant", "Americas", [null, 12, 18]],
				["Merchant", "Europe", [null, 8, 12]],
			],
			expectedResult: [["Merchant", null, [null, 20, 30]]],
		},
		{
			what: "drop a product of a segment when the products of the whole company cover its years",
			entries: [
				["Merchant", null, [10, 20, 30]],
				["Repairs", "Americas", [1, 2, 3]],
			],
			expectedResult: [["Merchant", null, [10, 20, 30]]],
		},
		{
			what: "add the products of the segments when the whole company files a zero",
			entries: [
				["Grants", null, [0, 0, 0]],
				["Merchant", "Americas", [6, 12, 18]],
			],
			expectedResult: [["Merchant", null, [6, 12, 18]]],
		},
		{
			what: "keep a zero of the whole company when no segment holds a revenue",
			entries: [["Grants", null, [0, 5, 0]]],
			expectedResult: [["Grants", null, [0, 5, 0]]],
		},
		{
			what: "keep a zero of a segment when the whole company files no product",
			entries: [["Merchant", "Americas", [12, 18, 0]]],
			expectedResult: [["Merchant", null, [12, 18, 0]]],
		},
	] as const)("should $what", ({ entries, expectedResult }) => {
		const history = productHistory(
			entries.map(([member, parent, revenue]) => [
				member,
				parent,
				[...revenue],
			]),
		);

		const result = partsOf(history, null).segments.map(
			({ member, parentMember, revenue }) => [member, parentMember, revenue],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the revenue of the segments when the product of the whole company holds only an operating income", () => {
		const history = productHistory([
			["Merchant", null, [null, null, null]],
			["Merchant", "Americas", [6, 12, 18]],
		]);
		const [ofCompany, ofAmericas] = history.segments;
		const withIncome = {
			...history,
			segments: [{ ...ofCompany, operatingIncome: [5, 5, 5] }, ofAmericas],
		};
		const expectedResult = [[6, 12, 18]];

		const result = partsOf(withIncome, null).segments.map(
			({ revenue }) => revenue,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentMargin", () => {
	it("should divide the operating income by the revenue when both are present and the revenue is above zero", () => {
		const expectedResult = 0.25;

		const result = segmentMargin(200, 50);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the operating income is missing", () => {
		const expectedResult = null;

		const result = segmentMargin(200, null);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the revenue is missing", () => {
		const expectedResult = null;

		const result = segmentMargin(null, 50);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the revenue is zero", () => {
		const expectedResult = null;

		const result = segmentMargin(0, -50);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the revenue is below zero", () => {
		const expectedResult = null;

		const result = segmentMargin(-5, 0);

		expect(result).toBe(expectedResult);
	});
});

describe("segmentAxes", () => {
	it("should list business first when the file holds both axes", () => {
		const expectedResult = ["business", "geographic"];

		const result = segmentAxes(apple.segments);

		expect(result).toEqual(expectedResult);
	});

	it("should list the product axis last and leave out the subsegment axis when the file holds both", () => {
		const business = apple.segments.segments[0];
		const history = {
			...apple.segments,
			segments: [
				...apple.segments.segments,
				{ ...business, axis: "product" as const },
				{ ...business, axis: "subsegment" as const },
			],
		};

		const expectedResult = ["business", "geographic", "product"];

		const result = segmentAxes(history);

		expect(result).toEqual(expectedResult);
	});

	it("should return no axis when the file holds no segments", () => {
		const expectedResult: string[] = [];

		const result = segmentAxes(fileWithoutSegments().segments);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentWindow", () => {
	it("should keep only the fiscal years with a value when the axis reports a few years", () => {
		const expectedResult = { from: 9, to: 12 };

		const result = segmentWindow(apple.segments, "geographic");

		expect(result).toEqual(expectedResult);
	});

	it("should return null when no segment of the axis holds a value", () => {
		const history: SegmentsHistory = {
			...apple.segments,
			segments: apple.segments.segments.filter(
				({ axis }) => axis === "business",
			),
		};

		const expectedResult = null;

		const result = segmentWindow(history, "geographic");

		expect(result).toBe(expectedResult);
	});
});

describe("segmentParts", () => {
	it("should put the segments of the latest year first, largest first, when the company renamed its segments", () => {
		const expectedResult = [
			"Compute & Networking",
			"Graphics",
			"GPU",
			"Tegra Processor",
			"All Other",
		];

		const result = segmentParts(nvidia.segments, "business", {
			from: 0,
			to: 12,
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentParts with six segments", () => {
	/** Apple's five business regions and a sixth that reports $1 a year. */
	function appleWithSixSegments(): SegmentsHistory {
		const business = apple.segments.segments.filter(
			({ axis }) => axis === "business",
		);
		const tiny = {
			...business[0],
			member: "Tiny",
			name: "Tiny",
			revenue: business[0].revenue.map(() => 1),
			operatingIncome: business[0].operatingIncome.map(() => 1),
		};
		return { ...apple.segments, segments: [tiny, ...business] };
	}

	it("should keep the four largest segments of the latest year and fold the rest when an axis holds six", () => {
		const expectedResult = [
			"Americas",
			"Europe",
			"Greater China",
			"Rest of Asia Pacific",
			"Other",
		];

		const result = segmentParts(appleWithSixSegments(), "business", {
			from: 0,
			to: 12,
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});
});

describe("foldParts", () => {
	it("should keep every part when there are five", () => {
		const parts = ["A", "B", "C", "D", "E"].map((name) => part(name, [1], [1]));

		const expectedResult = ["A", "B", "C", "D", "E"];

		const result = foldParts(parts).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should keep four parts and fold the rest into Other when there are six", () => {
		const parts = ["A", "B", "C", "D", "E", "F"].map((name) =>
			part(name, [1], [1]),
		);

		const expectedResult = ["A", "B", "C", "D", "Other"];

		const result = foldParts(parts).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should sum the folded parts that hold a value in each year when the fold has gaps", () => {
		const parts = [
			...["A", "B", "C", "D"].map((name) => part(name, [1, 1], [1, 1])),
			part("E", [10, null], [2, null]),
			part("F", [20, 30], [4, 6]),
		];

		const expectedResult = {
			revenue: [30, 30],
			operatingIncome: [6, 6],
		};

		const other = foldParts(parts)[4];
		const result = {
			revenue: other.revenue,
			operatingIncome: other.operatingIncome,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should leave the revenue of Other missing when a folded part with operating income misses it", () => {
		const parts = [
			...["A", "B", "C", "D"].map((name) => part(name, [1], [1])),
			part("E", [null], [3]),
			part("F", [20], [4]),
		];

		const expectedResult = [null];

		const result = foldParts(parts)[4].revenue;

		expect(result).toEqual(expectedResult);
	});

	it("should leave the operating income of Other missing when a folded part with revenue misses it", () => {
		const parts = [
			...["A", "B", "C", "D"].map((name) => part(name, [1], [1])),
			part("E", [10], [null]),
			part("F", [20], [4]),
		];

		const expectedResult = [null];

		const result = foldParts(parts)[4].operatingIncome;

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentCards", () => {
	it("should name the measure that each chart shows when the axis is business", () => {
		const expectedResult = ["revenue", "operatingIncome", "margin"];

		const { charts, margins } = segmentCards(apple, "business");
		const result = [...charts, margins].map(({ measure }) => measure);

		expect(result).toEqual(expectedResult);
	});

	it("should number and title the four cards as DESIGN.md §8 does when the axis is business", () => {
		const expectedResult = [
			"3.1 Revenue by Segment",
			"3.2 Operating Income by Segment",
			"3.3 Latest Fiscal Year by Segment",
			"3.4 Operating Margin by Segment",
		];

		const cards = segmentCards(apple, "business");
		const result = [...cards.charts, cards.table, cards.margins].map(
			({ number, title }) => `${number} ${title}`,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should stack the revenue and set the operating income side by side when the axis is business", () => {
		const expectedResult = ["stacked", "grouped", "lines"];

		const cards = segmentCards(apple, "business");
		const result = [...cards.charts, cards.margins].map(({ form }) => form);

		expect(result).toEqual(expectedResult);
	});

	it("should set the revenue side by side when a segment reports a negative revenue", () => {
		const file = minimalCompanyFile();
		const negative = parseCompanyFile({
			...file,
			segments: {
				...file.segments,
				segments: [{ ...file.segments.segments[0], revenue: [60, -5] }],
			},
		});

		const expectedResult = "grouped";

		const [card] = segmentCards(negative, "business").charts;
		const result = card.form;

		expect(result).toBe(expectedResult);
	});

	it("should bound the margin axis at −100% and 100% when the axis is business", () => {
		const expectedResult = { low: -1, high: 1 };

		const result = segmentCards(meta, "business").margins.bounds;

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal years and the currency in the caption when the axis is business", () => {
		const expectedResult = {
			caption: "FY2015 to FY2026 · USD",
			label: "Revenue by segment, FY2015 to FY2026",
		};

		const [card] = segmentCards(apple, "business").charts;
		const result = { caption: card.caption, label: card.label };

		expect(result).toEqual(expectedResult);
	});

	it("should hold the figures as numbers for the sort when the table lists a segment", () => {
		const expectedResult = {
			revenue: 342_721_000_000,
			operatingIncome: 139_404_000_000,
			margin: 0.406756516233321,
		};

		const [first] = segmentCards(alphabet, "business").table.rows;
		const result = first.values;

		expect(result).toEqual(expectedResult);
	});

	it("should keep a loss as a negative operating income when a segment loses money", () => {
		const expectedResult = -19_193_000_000;

		const [, card] = segmentCards(meta, "business").charts;
		const result = card.data.series[1].points[6].value;

		expect(result).toBe(expectedResult);
	});

	it("should leave the margin missing when the segment reports no operating income", () => {
		const expectedResult = [null, null, null];

		const result = segmentCards(
			apple,
			"geographic",
		).margins.data.series[0].points.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should write the latest fiscal year of each segment in the table when the axis is business", () => {
		const expectedResult = {
			caption: "FY2025 · USD",
			rows: [
				{
					key: "GoogleServices",
					name: "Google Services",
					revenue: "$342.7B",
					operatingIncome: "$139.4B",
					margin: "40.7%",
				},
				{
					key: "GoogleCloud",
					name: "Google Cloud",
					revenue: "$58.7B",
					operatingIncome: "$13.9B",
					margin: "23.7%",
				},
				{
					key: "AllOtherSegments",
					name: "Other Bets",
					revenue: "$1.5B",
					operatingIncome: "−$7.5B",
					margin: "−488.9%",
				},
			],
		};

		const { table } = segmentCards(alphabet, "business");
		const result = {
			caption: table.caption,
			rows: table.rows.map(({ values: _, ...written }) => written),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should show the operating income and the margin as missing in the table when the axis is geographic", () => {
		const expectedResult = { operatingIncome: null, margin: null };

		const [row] = segmentCards(apple, "geographic").table.rows;
		const result = { operatingIncome: row.operatingIncome, margin: row.margin };

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentCards on the product axis", () => {
	it("should name a product in each card title when the axis is product", () => {
		const file = appleWithProducts();

		const expectedResult = [
			"3.1 Revenue by Product",
			"3.2 Operating Income by Product",
			"3.3 Latest Fiscal Year by Product",
			"3.4 Operating Margin by Product",
		];

		const cards = segmentCards(file, "product");
		const result = [...cards.charts, cards.table, cards.margins].map(
			({ number, title }) => `${number} ${title}`,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should note under cards 3.2 and 3.4 that companies report no operating income per product when the axis is product", () => {
		const file = appleWithProducts();

		const expectedResult = [undefined, NO_PRODUCT_INCOME, NO_PRODUCT_INCOME];

		const cards = segmentCards(file, "product");
		const result = [...cards.charts, cards.margins].map(({ note }) => note);

		expect(result).toEqual(expectedResult);
	});

	it("should note under card 3.3 that companies report no operating income per product when the axis is product", () => {
		const file = appleWithProducts();

		const expectedResult = NO_PRODUCT_INCOME;

		const result = segmentCards(file, "product").table.note;

		expect(result).toBe(expectedResult);
	});

	it("should leave out the operating income and the margin of card 3.3 when no product holds one", () => {
		const file = appleWithProducts();
		const expectedResult = ["revenue"];

		const result = segmentCards(file, "product").table.columns;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the three figure columns of card 3.3 when a segment holds an operating income", () => {
		const expectedResult = ["revenue", "operatingIncome", "margin"];

		const result = segmentCards(apple, "business").table.columns;

		expect(result).toEqual(expectedResult);
	});

	it("should head the name column of card 3.3 with Product when the axis is product", () => {
		const file = appleWithProducts();

		const expectedResult = "Product";

		const result = segmentCards(file, "product").table.rowHeading;

		expect(result).toBe(expectedResult);
	});

	it("should add no note to the cards when the axis is business", () => {
		const expectedResult = [undefined, undefined, undefined, undefined];

		const cards = segmentCards(apple, "business");
		const result = [...cards.charts, cards.table, cards.margins].map(
			({ note }) => note,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentsWithParts", () => {
	it("should give the parent and the count of its parts when the file holds parts", () => {
		const history = alphabetWithParts().segments;

		const expectedResult = new Map([[GOOGLE_SERVICES, 4]]);

		const result = segmentsWithParts(history);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a part with no value in the latest year when it counts the parts", () => {
		const file = alphabetWithParts();
		const history = {
			...file.segments,
			segments: file.segments.segments.map((segment) =>
				segment.member === "goog:GoogleNetworkMember"
					? { ...segment, revenue: [...segment.revenue.slice(0, -1), null] }
					: segment,
			),
		};
		const expectedResult = new Map([[GOOGLE_SERVICES, 3]]);

		const result = segmentsWithParts(history);

		expect(result).toEqual(expectedResult);
	});

	it("should name no segment when the file holds no parts", () => {
		const expectedResult = new Map<string, number>();

		const result = segmentsWithParts(alphabet.segments);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentCards on the parts of a segment", () => {
	it("should name a business line in each card title when the cards show the parts of a segment", () => {
		const file = alphabetWithParts();

		const expectedResult = [
			"3.1 Revenue by Business Line",
			"3.2 Operating Income by Business Line",
			"3.3 Latest Fiscal Year by Business Line",
			"3.4 Operating Margin by Business Line",
		];

		const cards = segmentCards(file, "subsegment", GOOGLE_SERVICES);
		const result = [...cards.charts, cards.table, cards.margins].map(
			({ number, title }) => `${number} ${title}`,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should list the parts of the segment, largest first, when the cards show the parts of a segment", () => {
		const file = alphabetWithParts();

		const expectedResult = [
			"Google Search & other",
			"Subscriptions, platforms, and devices",
			"YouTube ads",
			"Google Network",
		];

		const result = segmentCards(
			file,
			"subsegment",
			GOOGLE_SERVICES,
		).table.rows.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should show no part when the segment holds no parts", () => {
		const file = alphabetWithParts();

		const expectedResult: SegmentTableRow[] = [];

		const result = segmentCards(file, "subsegment", "GoogleCloud").table.rows;

		expect(result).toEqual(expectedResult);
	});

	it("should leave the business cards without parts when the file holds parts", () => {
		const file = alphabetWithParts();

		const expectedResult = ["Google Services", "Google Cloud", "Other Bets"];

		const result = segmentCards(file, "business").table.rows.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentsWithParts with a part without a parent", () => {
	it("should name no segment when a part names no parent", () => {
		const file = alphabetWithParts();
		const history = {
			...file.segments,
			segments: file.segments.segments.map((segment) =>
				segment.axis === "subsegment"
					? { ...segment, parentMember: null }
					: segment,
			),
		};

		const expectedResult = new Map<string, number>();

		const result = segmentsWithParts(history);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentCards notes on the parts of a segment", () => {
	it("should note under cards 3.2, 3.3, and 3.4 that the parts hold no operating income when no part holds one", () => {
		const file = alphabetWithParts();

		const expectedResult = [
			undefined,
			NO_PART_INCOME,
			NO_PART_INCOME,
			NO_PART_INCOME,
		];

		const cards = segmentCards(file, "subsegment", GOOGLE_SERVICES);
		const result = [...cards.charts, cards.table, cards.margins].map(
			({ note }) => note,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add no note to the parts when a part holds an operating income", () => {
		const file = alphabetWithParts();
		const withIncome = {
			...file,
			segments: {
				...file.segments,
				segments: file.segments.segments.map((segment) =>
					segment.member === "goog:GoogleNetworkMember"
						? { ...segment, operatingIncome: segment.revenue }
						: segment,
				),
			},
		};

		const expectedResult = undefined;

		const result = segmentCards(withIncome, "subsegment", GOOGLE_SERVICES).table
			.note;

		expect(result).toBe(expectedResult);
	});

	it("should add no note when the segment holds no parts", () => {
		const file = alphabetWithParts();

		const expectedResult = undefined;

		const result = segmentCards(file, "subsegment", "GoogleCloud").table.note;

		expect(result).toBe(expectedResult);
	});
});

/** A row of card 3.3 with only the figures that a sort reads. */
function sortRow(
	name: string,
	revenue: number | null,
	margin: number | null,
): SegmentTableRow {
	return {
		key: name,
		name,
		revenue: null,
		operatingIncome: null,
		margin: null,
		values: { revenue, operatingIncome: null, margin },
	};
}

describe("sortSegmentRows", () => {
	it("should keep the Other row last when it holds the largest figure", () => {
		const rows = [
			{ ...sortRow("Other", 90, 0.1), key: OTHER_KEY },
			sortRow("A", 10, 0.2),
			sortRow("B", 30, 0.5),
		];

		const expectedResult = ["B", "A", "Other"];

		const result = sortSegmentRows(rows, {
			field: "revenue",
			direction: "desc",
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the order of the rows when their figures are equal", () => {
		const rows = [sortRow("A", 10, 0.2), sortRow("B", 10, 0.2)];

		const expectedResult = ["A", "B"];

		const result = sortSegmentRows(rows, {
			field: "revenue",
			direction: "desc",
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should put the largest margin first when the sort is descending by margin", () => {
		const rows = [
			sortRow("A", 10, 0.2),
			sortRow("B", 30, 0.5),
			sortRow("C", 20, 0.1),
		];

		const expectedResult = ["B", "A", "C"];

		const result = sortSegmentRows(rows, {
			field: "margin",
			direction: "desc",
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should put the smallest revenue first when the sort is ascending by revenue", () => {
		const rows = [
			sortRow("A", 10, 0.2),
			sortRow("B", 30, 0.5),
			sortRow("C", 20, 0.1),
		];

		const expectedResult = ["A", "C", "B"];

		const result = sortSegmentRows(rows, {
			field: "revenue",
			direction: "asc",
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should put a missing figure last when the sort is descending", () => {
		const rows = [sortRow("A", null, null), sortRow("B", 30, 0.5)];

		const expectedResult = ["B", "A"];

		const result = sortSegmentRows(rows, {
			field: "margin",
			direction: "desc",
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should put a missing figure last when the sort is ascending", () => {
		const rows = [sortRow("A", null, null), sortRow("B", 30, 0.5)];

		const expectedResult = ["B", "A"];

		const result = sortSegmentRows(rows, {
			field: "margin",
			direction: "asc",
		}).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the order of the rows when there is no sort", () => {
		const rows = [sortRow("C", 20, 0.1), sortRow("A", 10, 0.2)];

		const expectedResult = ["C", "A"];

		const result = sortSegmentRows(rows, null).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});
});

describe("partsLink", () => {
	it("should write the singular when a segment holds one part", () => {
		const expectedResult = "1 business line";

		const result = partsLink(1);

		expect(result).toBe(expectedResult);
	});

	it("should write the plural when a segment holds four parts", () => {
		const expectedResult = "4 business lines";

		const result = partsLink(4);

		expect(result).toBe(expectedResult);
	});
});
