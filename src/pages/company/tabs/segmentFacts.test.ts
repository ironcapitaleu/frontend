import { describe, expect, it } from "vitest";

import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import type {
	CompanyFile,
	Segment,
	SegmentOrigin,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { IsoDate } from "../../../lib/company/types";
import { alphabetWithParts } from "../../../test/fixtures/company/alphabet-with-parts";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { appleSegmentOrigins } from "../../../test/fixtures/company/segment-origins";
import { OTHER_KEY, type SegmentSortField } from "./segmentCards";
import { segmentFacts, segmentSources } from "./segmentFacts";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const YEAR_END = "2026-09-26";
const known = appleSegmentOrigins();

/** The file of Apple with a sixth segment named `name`, so the two smallest fold into "Other". */
function withSixSegments(name = "Africa"): CompanyFile {
	const { segments } = apple.segments;
	const africa: Segment = {
		...segments[0],
		member: "AfricaSegment",
		name,
		revenue: segments[0].revenue.map(() => 1_000_000_000),
		operatingIncome: segments[0].operatingIncome.map(() => 100_000_000),
	};
	return {
		...apple,
		segments: { ...apple.segments, segments: [...segments, africa] },
	};
}

/** Returns the facts of the business segment `key` of `file` in FY2026. */
function businessFacts(
	file: CompanyFile,
	measure: SegmentSortField,
	key: string,
	origins: readonly SegmentOrigin[],
) {
	const chart = { axis: "business", parent: null, measure } as const;
	return segmentFacts(file, origins, chart, key, YEAR_END);
}

/** Returns the lines of the calculation, each as its name, its sign, and its amount. */
function linesOf(facts: ValueFacts | null) {
	return facts?.parts.map(({ name, operator, value }) => [
		name,
		operator,
		value,
	]);
}

/** Apple with the made-up product Mac, which only two business segments report, each in every year. */
function appleWithMacPerSegment(): CompanyFile {
	const { segments } = apple.segments;
	const macOf = (parentMember: string): Segment => ({
		...segments[0],
		axis: "product",
		member: "Mac",
		name: "Mac",
		parentMember,
		revenue: segments[0].revenue.map(() => 2_000_000_000),
		operatingIncome: segments[0].operatingIncome.map(() => 500_000_000),
	});
	const products = [macOf("AmericasSegment"), macOf("EuropeSegment")];
	return {
		...apple,
		segments: { ...apple.segments, segments: [...segments, ...products] },
	};
}

describe("segmentFacts", () => {
	it("should show the filed fact and its rule when the value copies one", () => {
		const file = apple;

		const expectedResult = {
			value: "$198,083,000,000",
			facts: [
				{
					name: "Revenue from contract with customer excluding assessed tax",
					element: "RevenueFromContractWithCustomerExcludingAssessedTax",
					covers:
						"Business segments: Americas, Consolidation items: OperatingSegments",
					period: "28 Sept 2025 to 26 Sept 2026",
					value: "$198,083,000,000",
					filing: "10-K, filed 3 Nov 2026",
					url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm",
				},
			],
			parts: [
				{
					name: "Revenue",
					operator: "+",
					value: "$198,083,000,000",
					origin: {
						rules: [
							{
								formula: "Revenue as filed",
								reason: "The filing reports the amount of each segment.",
							},
						],
						steps: [
							{
								period: "28 Sept 2025 to 26 Sept 2026",
								operator: "+",
								value: "$198,083,000,000",
								facts: [
									{
										name: "Revenue from contract with customer excluding assessed tax",
										operator: "+",
										value: "$198,083,000,000",
									},
								],
							},
						],
						leftOut: [],
					},
				},
			],
		};

		const result = businessFacts(file, "revenue", "AmericasSegment", known);

		expect(result).toEqual(expectedResult);
	});

	it("should divide the operating income by the revenue when the chart shows a margin", () => {
		const file = apple;

		const expectedResult = {
			value: "43.4%",
			parts: [
				["Operating income", "+", "$86,008,000,000"],
				["Revenue", "÷", "$198,083,000,000"],
			],
			facts: 2,
			lines: undefined,
		};

		const facts = businessFacts(file, "margin", "AmericasSegment", known);
		const result = {
			value: facts?.value,
			parts: linesOf(facts),
			facts: facts?.facts.length,
			lines: facts?.lines,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should add the folded segments when the part is Other", () => {
		const file = withSixSegments();

		const expectedResult = {
			value: "$31,908,000,000",
			parts: [
				["Revenue, Japan", "+", "$30,908,000,000"],
				["Revenue, Africa", "+", "$1,000,000,000"],
			],
			lines: undefined,
		};

		const facts = businessFacts(file, "revenue", OTHER_KEY, known);
		const result = {
			value: facts?.value,
			parts: linesOf(facts),
			lines: facts?.lines,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should show the rule of a folded segment when its fact is known", () => {
		const file = withSixSegments();
		const fact = { ...known[0].fact, value: 30_908_000_000 };
		const japan = [{ ...known[0], member: "JapanSegment", fact }];

		const expectedResult = [
			["Revenue, Japan", "Revenue as filed"],
			["Revenue, Africa", undefined],
		];

		const facts = businessFacts(file, "revenue", OTHER_KEY, japan);
		const result = facts?.parts.map(({ name, origin }) => [
			name,
			origin?.rules[0].formula,
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should read the part of the chosen segment when two segments hold it", () => {
		const alphabet = alphabetWithParts();
		const [part] = alphabet.segments.segments.filter(
			({ axis }) => axis === "subsegment",
		);
		const billion = part.revenue.map(() => 1_000_000_000);
		const twin = { ...part, parentMember: "OtherBets", revenue: billion };
		const file: CompanyFile = {
			...alphabet,
			segments: { ...alphabet.segments, segments: [part, twin] },
		};
		const measure = "revenue";
		const chart = { axis: "subsegment", parent: "OtherBets", measure } as const;

		const expectedResult = "$1,000,000,000";

		const result = segmentFacts(file, [], chart, part.member, "2025-12-31");

		expect(result?.value).toBe(expectedResult);
	});

	it("should know no origin when a product adds up its segments next to a filed zero", () => {
		const { segments } = apple.segments;
		const america: Segment = {
			...segments[0],
			axis: "product",
			parentMember: "AmericasSegment",
		};
		const zero = america.revenue.map(() => 0);
		const total: Segment = { ...america, parentMember: null, revenue: zero };
		const file: CompanyFile = {
			...apple,
			segments: { ...apple.segments, segments: [total, america] },
		};
		const fact = { ...known[0].fact, value: 0 };
		const filed: SegmentOrigin[] = [{ ...known[0], axis: "product", fact }];
		const measure = "revenue";
		const chart = { axis: "product", parent: null, measure } as const;

		const expectedResult = [["$198,083,000,000", null]];

		const facts = segmentFacts(file, filed, chart, america.member, YEAR_END);
		const result = facts?.parts.map(({ value, origin }) => [value, origin]);

		expect(result).toEqual(expectedResult);
	});

	it("should name the members as filed when two folded segments share a name", () => {
		const file = withSixSegments("Japan");

		const expectedResult = [
			["Revenue, JapanSegment", "+", "$30,908,000,000"],
			["Revenue, AfricaSegment", "+", "$1,000,000,000"],
		];

		const result = linesOf(businessFacts(file, "revenue", OTHER_KEY, known));

		expect(result).toEqual(expectedResult);
	});

	it.each([YEAR_END, "2000-01-01"] as IsoDate[])(
		"should name the members as filed in the facts when two segments share a name and the facts end on %s",
		(endsOn) => {
			const file = withSixSegments("Japan");
			const origins = ["JapanSegment", "AfricaSegment"].map(
				(member): SegmentOrigin => ({
					...known[0],
					member,
					fact: {
						...known[0].fact,
						endsOn,
						dimensions: [{ axis: "BusinessSegments", member }],
					},
				}),
			);

			const expectedResult = [
				"Business segments: JapanSegment",
				"Business segments: AfricaSegment",
			];

			const facts = businessFacts(file, "revenue", OTHER_KEY, origins);
			const result = facts?.facts.map(({ covers }) => covers);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should keep the name of a segment in the facts when no other has it and the fact ends in no fiscal year", () => {
		const endsOn = "2000-01-01" as IsoDate;
		const origins = [{ ...known[0], fact: { ...known[0].fact, endsOn } }];

		const expectedResult = [
			"Business segments: Americas, Consolidation items: OperatingSegments",
		];

		const facts = businessFacts(apple, "revenue", "AmericasSegment", origins);
		const result = facts?.facts.map(({ covers }) => covers);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the name of a folded segment when the other one with it has no value in the year", () => {
		const sixSegments = withSixSegments();
		const { segments } = sixSegments.segments;
		const earlier: Segment = {
			...segments[segments.length - 1],
			member: "AfricaAndOthersSegment",
			revenue: segments[0].revenue.map((_, year) => (year === 0 ? 1 : null)),
			operatingIncome: segments[0].operatingIncome.map(() => null),
		};
		const file: CompanyFile = {
			...sixSegments,
			segments: { ...sixSegments.segments, segments: [...segments, earlier] },
		};

		const expectedResult = ["Revenue, Japan", "Revenue, Africa"];

		const facts = businessFacts(file, "revenue", OTHER_KEY, known);
		const result = facts?.parts.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should find the fact of each business segment when a product adds several", () => {
		const file = appleWithMacPerSegment();
		const originOf = (parentMember: string): SegmentOrigin => ({
			...known[0],
			axis: "product",
			member: "Mac",
			parentMember,
			fact: {
				...known[0].fact,
				value: 2_000_000_000,
				dimensions: [{ axis: "BusinessSegments", member: parentMember }],
			},
		});
		const origins = [originOf("EuropeSegment"), originOf("AmericasSegment")];
		const measure = "revenue";
		const chart = { axis: "product", parent: null, measure } as const;

		const expectedResult = [
			"Business segments: Americas",
			"Business segments: Europe",
		];

		const facts = segmentFacts(file, origins, chart, "Mac", YEAR_END);
		const result = facts?.facts.map(({ covers }) => covers);

		expect(result).toEqual(expectedResult);
	});

	it("should name the product and its segment when a folded product adds several", () => {
		const mac = appleWithMacPerSegment();
		const [first] = mac.segments.segments;
		const larger = [1, 2, 3, 4].map(
			(place): Segment => ({
				...first,
				axis: "product",
				parentMember: "AmericasSegment",
				member: `Product${place}`,
				name: `Product ${place}`,
			}),
		);
		const small: Segment = {
			...larger[0],
			member: "Cable",
			name: "Cable",
			revenue: first.revenue.map(() => 1_000_000),
		};
		const file: CompanyFile = {
			...mac,
			segments: {
				...mac.segments,
				segments: [...mac.segments.segments, ...larger, small],
			},
		};
		const measure = "revenue";
		const chart = { axis: "product", parent: null, measure } as const;

		const expectedResult = [
			"Revenue, Mac, Americas",
			"Revenue, Mac, Europe",
			"Revenue, Cable",
		];

		const facts = segmentFacts(file, known, chart, OTHER_KEY, YEAR_END);
		const result = facts?.parts.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should add one amount per business segment when no product covers the whole company", () => {
		const file = appleWithMacPerSegment();
		const chart = {
			axis: "product",
			parent: null,
			measure: "revenue",
		} as const;
		const expectedResult = {
			value: "$4,000,000,000",
			parts: [
				["Revenue, Americas", "+", "$2,000,000,000"],
				["Revenue, Europe", "+", "$2,000,000,000"],
			],
		};

		const facts = segmentFacts(file, known, chart, "Mac", YEAR_END);
		const result = { value: facts?.value, parts: linesOf(facts) };

		expect(result).toEqual(expectedResult);
	});

	it("should divide the two sums when the chart shows the margin of a product of several segments", () => {
		const file = appleWithMacPerSegment();
		const chart = { axis: "product", parent: null, measure: "margin" } as const;
		const expectedResult = [
			{
				name: 'Operating income of all segments in "Mac"',
				operator: "+",
				value: "$1,000,000,000",
			},
			{
				name: 'Revenue of all segments in "Mac"',
				operator: "÷",
				value: "$4,000,000,000",
			},
		];

		const result = segmentFacts(file, known, chart, "Mac", YEAR_END)?.lines;

		expect(result).toEqual(expectedResult);
	});

	it("should divide the two sums when the chart shows the margin of Other", () => {
		const file = withSixSegments();

		const expectedResult = [
			{
				name: 'Operating income of all segments in "Other"',
				operator: "+",
				value: "$14,750,000,000",
			},
			{
				name: 'Revenue of all segments in "Other"',
				operator: "÷",
				value: "$31,908,000,000",
			},
		];

		const result = businessFacts(file, "margin", OTHER_KEY, known)?.lines;

		expect(result).toEqual(expectedResult);
	});

	it.each<{ what: string; change: Partial<SegmentOrigin> }>([
		{ what: "another axis", change: { axis: "geographic" } },
		{ what: "another parent", change: { parentMember: "EuropeSegment" } },
		{ what: "another segment", change: { member: "EuropeSegment" } },
		{ what: "another measure", change: { measure: "operatingIncome" } },
		{ what: "another year", change: { yearEnd: "2025-09-27" as never } },
	])("should know no origin when the fact is of $what", ({ change }) => {
		const file = apple;
		const others = [{ ...known[0], ...change }];

		const expectedResult = { facts: [], origins: [null] };

		const facts = businessFacts(file, "revenue", "AmericasSegment", others);
		const result = {
			facts: facts?.facts,
			origins: facts?.parts.map(({ origin }) => origin),
		};

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ what: "has no value", key: "CN", endsOn: YEAR_END },
		{ what: "is not in the chart", key: "Unknown", endsOn: YEAR_END },
		{ what: "has no such year", key: "US", endsOn: "1999-12-31" },
	])("should return null when the part $what", ({ key, endsOn }) => {
		const chart = {
			axis: "geographic",
			parent: null,
			measure: "operatingIncome",
		} as const;

		const expectedResult = null;

		const result = segmentFacts(apple, known, chart, key, endsOn);

		expect(result).toBe(expectedResult);
	});
});

describe("segmentSources", () => {
	/** `file` with only its latest fiscal year. */
	function inLatestYear(file: CompanyFile): CompanyFile {
		const { fiscalYears, segments } = file.segments;
		return {
			...file,
			segments: {
				fiscalYears: fiscalYears.slice(-1),
				segments: segments.map((segment) => ({
					...segment,
					revenue: segment.revenue.slice(-1),
					operatingIncome: segment.operatingIncome.slice(-1),
				})),
			},
		};
	}

	/** `file` in its latest year with only the segment "Americas", without the values of `missing`. */
	function americas(
		missing: Partial<Pick<Segment, "revenue" | "operatingIncome">> = {},
	): CompanyFile {
		const file = inLatestYear(apple);
		const segments = file.segments.segments
			.filter(({ member }) => member === "AmericasSegment")
			.map((segment) => ({ ...segment, ...missing }));
		return { ...file, segments: { ...file.segments, segments } };
	}

	const FILING = known[0].fact.accessionNumber;

	it.each([
		["revenue", { filings: [FILING], isCalculated: false }],
		["margin", { filings: [FILING, FILING], isCalculated: true }],
	] as const)(
		"should name the filing of each amount when the chart draws the %s",
		(measure, source) => {
			const chart = { axis: "business", parent: null, measure } as const;

			const expectedResult = [source];

			const result = segmentSources(americas(), known, chart);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should know no filing when one amount of a margin has no known fact", () => {
		const chart = {
			axis: "business",
			parent: null,
			measure: "margin",
		} as const;

		const expectedResult = [{ filings: null, isCalculated: true }];

		const result = segmentSources(americas(), known.slice(0, 1), chart);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a value out when the chart draws nothing for it", () => {
		const chart = {
			axis: "business",
			parent: null,
			measure: "margin",
		} as const;

		const file = americas({ operatingIncome: [null] });

		const expectedResult: unknown[] = [];

		const result = segmentSources(file, known, chart);

		expect(result).toEqual(expectedResult);
	});

	it("should name the filing of every segment that Other adds when segments fold", () => {
		const file = inLatestYear(withSixSegments());
		const origins = file.segments.segments.map(
			({ member }): SegmentOrigin => ({
				...known[0],
				member,
				fact: { ...known[0].fact, accessionNumber: member },
			}),
		);
		const chart = {
			axis: "business",
			parent: null,
			measure: "revenue",
		} as const;

		const expectedResult = {
			filings: ["JapanSegment", "AfricaSegment"],
			isCalculated: true,
		};

		const result = segmentSources(file, origins, chart).at(-1);

		expect(result).toEqual(expectedResult);
	});

	it("should name the filing of each drawn year when the chart shows the parts of one segment", () => {
		const fiscalYears = apple.segments.fiscalYears.slice(-3);
		const partOf = (parentMember: string): Segment => ({
			...apple.segments.segments[0],
			axis: "subsegment",
			member: `${parentMember}Part`,
			parentMember,
			revenue: [1, null, 3],
			operatingIncome: [null, null, null],
		});
		const file: CompanyFile = {
			...apple,
			segments: { fiscalYears, segments: [partOf("Cloud"), partOf("Ads")] },
		};
		const origins = fiscalYears.map(
			({ endsOn }): SegmentOrigin => ({
				...known[0],
				axis: "subsegment",
				parentMember: "Cloud",
				member: "CloudPart",
				yearEnd: endsOn,
				fact: { ...known[0].fact, accessionNumber: endsOn },
			}),
		);
		const chart = {
			axis: "subsegment",
			parent: "Cloud",
			measure: "revenue",
		} as const;

		const expectedResult = [fiscalYears[0], fiscalYears[2]].map(
			({ endsOn }) => ({ filings: [endsOn], isCalculated: false }),
		);

		const result = segmentSources(file, origins, chart);

		expect(result).toEqual(expectedResult);
	});
});
