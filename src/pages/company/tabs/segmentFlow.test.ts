import { segmentAxes } from "../../../lib/company/segmentAxes";
import { describe, expect, it } from "vitest";

import type { Flow } from "../../../components/company/flow";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	alphabetWithParts,
	GOOGLE_SERVICES,
} from "../../../test/fixtures/company/alphabet-with-parts";
import { appleWithProducts } from "../../../test/fixtures/company/apple-with-products";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	crossingLinks,
	unbalancedNodes,
	writtenLinks,
} from "../../../test/flowText";
import {
	BALANCE_NAME,
	FLOW_KEYS,
	type FlowPart,
	type FlowTotal,
	UNASSIGNED_NAME,
} from "./flowLinks";
import { segmentsWithParts } from "./segmentCards";
import {
	type SegmentFlowCard,
	segmentFlow,
	segmentFlowCard,
} from "./segmentFlow";

function part(name: string, revenue: number | null): FlowPart {
	return { key: name, name, revenue, color: "var(--chart-1)" };
}

function total(over: Partial<FlowTotal> = {}): FlowTotal {
	return {
		name: "Total revenue",
		revenue: 100,
		costOfRevenue: 40,
		researchDevelopment: null,
		sellingGeneralAdmin: null,
		operatingIncome: 25,
		incomeTax: null,
		pretaxIncome: null,
		netIncome: null,
		...over,
	};
}

const files: Record<string, CompanyFile> = {
	...Object.fromEntries(
		Object.entries(goldCompanyFiles).map(([ticker, file]) => [
			ticker,
			parseCompanyFile(file),
		]),
	),
	"AAPL with products": appleWithProducts(),
	"GOOGL with parts": alphabetWithParts(),
};

/** Every flow of a file: each view, each fiscal year, on a desktop and on a phone. */
function everyFlow(file: CompanyFile): { at: string; flow: Flow }[] {
	const views = [
		...segmentAxes(file.segments).map((axis) => ({ axis, parent: null })),
		...[...segmentsWithParts(file.segments).keys()].map((parent) => ({
			axis: "subsegment" as const,
			parent,
		})),
	];
	return views.flatMap(({ axis, parent }) =>
		(segmentFlowCard(file, axis, parent, null)?.years ?? []).flatMap((year) =>
			[false, true].flatMap((compact) => {
				const card = segmentFlowCard(file, axis, parent, year.endsOn, compact);
				return card?.content.kind === "flow"
					? [{ at: `${axis} ${year.label}`, flow: card.content.flow }]
					: [];
			}),
		),
	);
}

/** Returns the Apple file with `segments` in place of its own. */
function withSegments(
	segments: CompanyFile["segments"]["segments"],
): CompanyFile {
	return {
		...files.AAPL,
		segments: { ...files.AAPL.segments, segments },
	};
}

/** Returns the amount of the node named `name` on a card, or `null` when the card draws no such node. */
function amountOf(card: SegmentFlowCard | null, name: string): number | null {
	if (card?.content.kind !== "flow") return null;
	return (
		card.content.flow.nodes.find((node) => node.name === name)?.value ?? null
	);
}

describe("segmentFlow", () => {
	it("should run from the parts to the net income when every line is present", () => {
		const expectedResult = [
			"Cloud → Total revenue: 70",
			"Ads → Total revenue: 30",
			"Total revenue → Gross profit: 60",
			"Total revenue → Cost of revenue: 40",
			"Gross profit → Operating income: 25",
			"Gross profit → Operating expenses: 35",
			"Operating income → Income tax: 5",
			"Operating income → Net income: 20",
			"Other income, net → Net income: 3",
		];

		const result = writtenLinks(
			segmentFlow(
				[part("Cloud", 70), part("Ads", 30)],
				total({ incomeTax: 5, netIncome: 23 }),
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the gross profit when the flow is compact", () => {
		const expectedResult = [
			"Cloud → Total revenue: 70",
			"Ads → Total revenue: 30",
			"Total revenue → Operating income: 25",
			"Total revenue → Operating expenses: 35",
			"Total revenue → Cost of revenue: 40",
		];

		const result = writtenLinks(
			segmentFlow([part("Cloud", 70), part("Ads", 30)], total(), true),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add a source for the unassigned revenue when the parts add up to less than the revenue", () => {
		const expectedResult = `${UNASSIGNED_NAME} → Total revenue: 10`;

		const result = writtenLinks(
			segmentFlow([part("Cloud", 60), part("Ads", 30)], total()),
		);

		expect(result).toContain(expectedResult);
	});

	it("should send the excess to the balance in proportion when the parts add up to more than the revenue", () => {
		const expectedResult = [
			"Cloud → Total revenue: 75",
			`Cloud → ${BALANCE_NAME}: 15`,
			"Ads → Total revenue: 25",
			`Ads → ${BALANCE_NAME}: 5`,
		];

		const result = writtenLinks(
			segmentFlow([part("Cloud", 90), part("Ads", 30)], total()),
		).slice(0, 4);

		expect(result).toEqual(expectedResult);
	});

	it("should draw no link of a part when its revenue is negative or missing", () => {
		const expectedResult = ["Cloud", "Ads"];

		const result = segmentFlow(
			[
				part("Cloud", 80),
				part("Ads", 30),
				part("Hedging", -10),
				part("Old", null),
			],
			total(),
		)
			.nodes.map(({ name }) => name)
			.slice(0, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should pay for the expenses from an operating loss when the operating income is negative", () => {
		const expectedResult = [
			"Cloud → Total revenue: 100",
			"Total revenue → Gross profit: 60",
			"Total revenue → Cost of revenue: 40",
			"Gross profit → Operating expenses: 60",
			"Operating loss → Operating expenses: 15",
		];

		const result = writtenLinks(
			segmentFlow([part("Cloud", 100)], total({ operatingIncome: -15 })),
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"both lines, which add up to the expenses",
			20,
			15,
			["R&D: 20", "SG&A: 15"],
		],
		[
			"both lines and a rest",
			20,
			10,
			["R&D: 20", "SG&A: 10", "Other operating expenses: 5"],
		],
		["an R&D alone", 20, null, ["R&D: 20", "SG&A and other: 15"]],
		["an SG&A alone", null, 10, ["SG&A: 10", "Other operating expenses: 25"]],
		["neither line", null, null, []],
		["lines above the expenses", 30, 15, []],
		["a negative line", -5, 15, []],
	])(
		"should split the operating expenses by the lines of the file when it holds %s",
		(_, researchDevelopment, sellingGeneralAdmin, ends) => {
			const expectedResult = ends.map((end) => `Operating expenses → ${end}`);

			const result = writtenLinks(
				segmentFlow(
					[part("Cloud", 100)],
					total({ researchDevelopment, sellingGeneralAdmin }),
				),
			).filter((link) => link.startsWith("Operating expenses → "));

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["a net income", { operatingIncome: 25, incomeTax: 5, netIncome: 23 }],
		[
			"a net loss under an operating income",
			{ operatingIncome: 25, incomeTax: 5, netIncome: -10 },
		],
		[
			"a net loss with a tax benefit",
			{ operatingIncome: 25, incomeTax: -5, netIncome: -10 },
		],
		[
			"a net loss with no operating income",
			{ operatingIncome: 0, incomeTax: 5, netIncome: -10 },
		],
		["an operating loss", { operatingIncome: -15, netIncome: -18 }],
		[
			"an operating loss and a net income",
			{ operatingIncome: -15, incomeTax: 2, netIncome: 5 },
		],
	])(
		"should cross no two links when the expenses split and the year holds %s",
		(_, lines) => {
			const expectedResult: string[] = [];

			const result = [false, true].flatMap((compact) =>
				crossingLinks(
					segmentFlow(
						[part("Cloud", 70), part("Ads", 30)],
						total({
							...lines,
							researchDevelopment: 20,
							sellingGeneralAdmin: 10,
						}),
						compact,
					),
				),
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should balance every node when an operating loss pays for the split expenses", () => {
		const expectedResult: string[] = [];

		const result = unbalancedNodes(
			segmentFlow(
				[part("Cloud", 100)],
				total({
					operatingIncome: -15,
					netIncome: -18,
					researchDevelopment: 40,
					sellingGeneralAdmin: 30,
				}),
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add other operating income when the operating income exceeds the gross profit", () => {
		const expectedResult = [
			"Total revenue → Cost of revenue: 40",
			"Gross profit → Operating income: 60",
			"Other operating income → Operating income: 5",
		];

		const result = writtenLinks(
			segmentFlow([part("Cloud", 100)], total({ operatingIncome: 65 })),
		).slice(-3);

		expect(result).toEqual(expectedResult);
	});

	it("should draw no expenses when the operating income equals the gross profit", () => {
		const expectedResult = [
			"Total revenue → Gross profit: 60",
			"Total revenue → Cost of revenue: 40",
			"Gross profit → Operating income: 60",
		];

		const result = writtenLinks(
			segmentFlow([part("Cloud", 100)], total({ operatingIncome: 60 })),
		).slice(-3);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the year holds a loss", -15],
		["the operating income exceeds the gross profit", 65],
	])(
		"should put the cost of revenue above the result when %s",
		(_, operatingIncome) => {
			const expectedResult = "Cost of revenue";

			const { nodes } = segmentFlow(
				[part("Cloud", 100)],
				total({ operatingIncome }),
			);
			const result =
				nodes[nodes.findIndex(({ name }) => name === "Total revenue") + 1].name;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["missing", null],
		["above the revenue", 120],
	])(
		"should hold every cost in one node when the cost of revenue is %s",
		(_, costOfRevenue) => {
			const expectedResult = [
				"Total revenue → Operating income: 25",
				"Total revenue → Costs and expenses: 75",
			];

			const result = writtenLinks(
				segmentFlow([part("Cloud", 100)], total({ costOfRevenue })),
			).slice(-2);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should end at the gross profit when the operating income is missing", () => {
		const expectedResult = [
			"Cloud → Total revenue: 100",
			"Total revenue → Gross profit: 60",
			"Total revenue → Cost of revenue: 40",
		];

		const result = writtenLinks(
			segmentFlow([part("Cloud", 100)], total({ operatingIncome: null })),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should end at the revenue when the cost of revenue and the operating income are missing", () => {
		const expectedResult = ["Cloud → Total revenue: 100"];

		const result = writtenLinks(
			segmentFlow(
				[part("Cloud", 100)],
				total({ costOfRevenue: null, operatingIncome: null }),
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should put the income tax above the other expenses when a net loss pays for them", () => {
		const expectedResult = ["Income tax", "Other expenses"];

		const result = segmentFlow(
			[part("Cloud", 100)],
			total({ operatingIncome: 25, incomeTax: 5, netIncome: -10 }),
		)
			.nodes.map(({ name }) => name)
			.slice(-2);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["Other income and items", 28, 25],
		["Other income, net", 28, 23],
	])(
		"should name the source %s when the income before tax is %d and the net income is %d",
		(name, pretaxIncome, netIncome) => {
			const expectedResult = `${name} → Net income: ${netIncome - 20}`;

			const result = writtenLinks(
				segmentFlow(
					[part("Cloud", 100)],
					total({ incomeTax: 5, pretaxIncome, netIncome }),
				),
			);

			expect(result).toContain(expectedResult);
		},
	);

	it.each([
		["Other income and items → Net income: 2", null, 30, 27],
		["Operating income → Other expenses and items: 3", 5, 25, 17],
	])(
		"should write %s when the tax is %s, the income before tax is %d, and the net income is %d",
		(line, incomeTax, pretaxIncome, netIncome) => {
			const expectedResult = line;

			const result = writtenLinks(
				segmentFlow(
					[part("Cloud", 100)],
					total({ incomeTax, pretaxIncome, netIncome }),
				),
			);

			expect(result).toContain(expectedResult);
		},
	);

	it("should keep the color of a gain when other income pays for an operating loss", () => {
		const expectedResult = "var(--positive)";

		const result = segmentFlow(
			[part("Cloud", 100)],
			total({ operatingIncome: -15, incomeTax: 0, netIncome: -11 }),
		).links.find(({ from }) => from === FLOW_KEYS.otherIncome)?.color;

		expect(result).toBe(expectedResult);
	});

	it.each([
		[
			"other expenses",
			{ operatingIncome: 25, incomeTax: 5, netIncome: 17 },
			[
				"Operating income → Income tax: 5",
				"Operating income → Other expenses: 3",
				"Operating income → Net income: 17",
			],
		],
		[
			"a tax benefit",
			{ operatingIncome: 25, incomeTax: -5, netIncome: 30 },
			["Operating income → Net income: 25", "Tax benefit → Net income: 5"],
		],
		[
			"no tax line",
			{ operatingIncome: 25, incomeTax: null, netIncome: 17 },
			[
				"Operating income → Tax and other expenses: 8",
				"Operating income → Net income: 17",
			],
		],
		[
			"a net loss under an operating income",
			{ operatingIncome: 25, incomeTax: 5, netIncome: -10 },
			[
				"Operating income → Income tax: 5",
				"Operating income → Other expenses: 20",
				"Net loss → Other expenses: 10",
			],
		],
		[
			"an operating loss and a net loss",
			{ operatingIncome: -15, incomeTax: 2, netIncome: -13 },
			[
				"Other income, net → Operating loss: 4",
				"Net loss → Operating loss: 11",
				"Net loss → Income tax: 2",
			],
		],
		[
			"an operating loss and a net income",
			{ operatingIncome: -15, incomeTax: 0, netIncome: 5 },
			[
				"Other income, net → Operating loss: 15",
				"Other income, net → Net income: 5",
			],
		],
	])(
		"should lead the operating income to the net income when the year holds %s",
		(_, lines, expected) => {
			const expectedResult = expected;

			const result = writtenLinks(
				segmentFlow([part("Cloud", 100)], total(lines)),
			).slice(-expected.length);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["a loss", total({ operatingIncome: -15 })],
		[
			"a loss and a net loss",
			total({ operatingIncome: -15, incomeTax: 2, netIncome: -13 }),
		],
		["other operating income", total({ operatingIncome: 65 })],
		["no cost of revenue", total({ costOfRevenue: null })],
		[
			"a loss and no cost of revenue",
			total({ costOfRevenue: null, operatingIncome: -15 }),
		],
	])("should balance each node when the year holds %s", (_, year) => {
		const expectedResult: string[] = [];

		const result = [false, true].flatMap((compact) =>
			unbalancedNodes(
				segmentFlow([part("Cloud", 90), part("Ads", 30)], year, compact),
			),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("segmentFlowCard", () => {
	it.each(Object.keys(files))(
		"should draw a flow for each fiscal year of the business segments when the file is %s",
		(name) => {
			const { segments } = files[name];
			const reported = segments.segments.filter(
				({ axis }) => axis === "business",
			);
			const years = segments.fiscalYears.filter(
				(_, at) =>
					reported.filter(({ revenue }) => (revenue[at] ?? 0) > 0).length > 1,
			);
			const expectedResult = years.length * 2;

			const result = everyFlow(files[name]).filter(({ at }) =>
				at.startsWith("business "),
			).length;

			expect(result).toBe(expectedResult);
		},
	);

	it.each(Object.keys(files))(
		"should balance each node of every view and fiscal year when the file is %s",
		(name) => {
			const expectedResult: string[] = [];

			const result = everyFlow(files[name]).flatMap(({ at, flow }) =>
				unbalancedNodes(flow).map((node) => `${at}: ${node}`),
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each(Object.keys(files))(
		"should draw no link at or below zero in any view and fiscal year when the file is %s",
		(name) => {
			const expectedResult: string[] = [];

			const result = everyFlow(files[name]).flatMap(({ at, flow }) =>
				flow.links
					.filter(({ value }) => !(value > 0))
					.map(({ from, to }) => `${at}: ${from} → ${to}`),
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should draw the total revenue of the company when a gold file holds segments", () => {
		const file = files.AAPL;
		const expectedResult = file.financials.annual.line("Revenue").at(-1);

		const result = amountOf(
			segmentFlowCard(file, "business", null, null),
			"Total revenue",
		);

		expect(result).toBeCloseTo(expectedResult ?? Number.NaN, 0);
	});

	it("should show the latest fiscal year when no year is chosen", () => {
		const expectedResult = files.AAPL.segments.fiscalYears.at(-1)?.label;

		const result = segmentFlowCard(files.AAPL, "business", null, null)?.year
			.label;

		expect(result).toBe(expectedResult);
	});

	it("should show the chosen fiscal year when the axis holds it", () => {
		const { endsOn, label } = files.AAPL.segments.fiscalYears[2];
		const expectedResult = label;

		const result = segmentFlowCard(files.AAPL, "business", null, endsOn)?.year
			.label;

		expect(result).toBe(expectedResult);
	});

	it("should end at the net income of the company when the view shows its segments", () => {
		const file = files.AMZN;
		const expectedResult = file.financials.annual.line("NetIncome").at(-1);

		const result = amountOf(
			segmentFlowCard(file, "business", null, null),
			"Net income",
		);

		expect(result).toBeCloseTo(expectedResult ?? Number.NaN, 0);
	});

	it.each([
		["R&D", "ResearchDevelopment"],
		["SG&A", "SellingGeneralAdmin"],
	])(
		"should draw the %s of the file when the company reports one",
		(name, concept) => {
			const expectedResult = files.AAPL.financials.annual.line(concept).at(-1);

			const result = amountOf(
				segmentFlowCard(files.AAPL, "business", null, null),
				name,
			);

			expect(result).toBe(expectedResult);
		},
	);

	it("should end at the operating income of the segment when the view shows its parts", () => {
		const file = files["GOOGL with parts"];
		const expectedResult = file.segments.segments
			.find(({ member }) => member === GOOGLE_SERVICES)
			?.operatingIncome.at(-1);

		const result = amountOf(
			segmentFlowCard(file, "subsegment", GOOGLE_SERVICES, null),
			"Operating income",
		);

		expect(result).toBe(expectedResult);
	});

	it("should draw the amounts of the chosen fiscal year when it is not the latest", () => {
		const { annual } = files.AAPL.financials;
		const at = annual.periods.findIndex(({ label }) => label === "FY2019");
		const expectedResult = annual.line("OperatingIncome")[at];

		const result = amountOf(
			segmentFlowCard(files.AAPL, "business", null, annual.periods[at].endsOn),
			"Operating income",
		);

		expect(result).toBe(expectedResult);
	});

	it("should hold every cost in one node when the reported cost and gross profit do not add up to the revenue", () => {
		const { annual } = files.AAPL.financials;
		const file: CompanyFile = {
			...files.AAPL,
			financials: {
				...files.AAPL.financials,
				annual: {
					...annual,
					line: (concept) =>
						concept === "CostOfRevenue"
							? annual.line(concept).map((value) => (value ?? 0) * 1.1)
							: annual.line(concept),
				},
			},
		};
		const expectedResult = ["Costs and expenses"];

		const card = segmentFlowCard(file, "business", null, null);
		const result =
			card?.content.kind === "flow"
				? card.content.flow.nodes
						.map(({ name }) => name)
						.filter((name) => name.startsWith("Cost"))
				: [];

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"misses the revenue less the cost by a rounding error",
			(value: number | null) => (value ?? 0) * 1.0001,
		],
		["is missing", () => null],
	])(
		"should keep the cost of revenue when the gross profit %s",
		(_, change) => {
			const { annual } = files.AAPL.financials;
			const file: CompanyFile = {
				...files.AAPL,
				financials: {
					...files.AAPL.financials,
					annual: {
						...annual,
						line: (concept) =>
							concept === "GrossProfit"
								? annual.line(concept).map(change)
								: annual.line(concept),
					},
				},
			};
			const expectedResult = true;

			const result =
				amountOf(
					segmentFlowCard(file, "business", null, null),
					"Cost of revenue",
				) !== null;

			expect(result).toBe(expectedResult);
		},
	);

	it("should draw every segment with a revenue when one more segment holds only an operating income", () => {
		const { segments } = files.AAPL;
		const japan = segments.segments.find(({ name }) => name === "Japan");
		const file = withSegments([
			...segments.segments,
			{
				...segments.segments[0],
				member: "corporate",
				name: "Corporate",
				revenue: segments.fiscalYears.map(() => null),
			},
		]);
		const expectedResult = japan?.revenue.at(-1);

		const result = amountOf(
			segmentFlowCard(file, "business", null, null),
			"Japan",
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep the revenue of Other when a folded segment holds only an operating income in that year", () => {
		const { segments } = files.AAPL;
		const last = segments.fiscalYears.length - 1;
		const file = withSegments([
			...segments.segments,
			{
				...segments.segments[0],
				member: "corporate",
				name: "Corporate",
				revenue: segments.fiscalYears.map((_, year) =>
					year < last ? 1 : null,
				),
			},
		]);
		const expectedResult = segments.segments
			.find(({ name }) => name === "Japan")
			?.revenue.at(-1);

		const result = amountOf(
			segmentFlowCard(file, "business", null, null),
			"Other",
		);

		expect(result).toBe(expectedResult);
	});

	it.each([
		["two segments", ["X", "Y"], []],
		["five segments", ["V", "W", "X", "Y", "Z"], []],
		["five segments and one of zero", ["V", "W", "X", "Y", "Z"], ["Zero"]],
	])(
		"should draw each segment of the year when card 3.1 folds all of them into Other and the year holds %s",
		(_, names, empty) => {
			const { segments } = files.AAPL;
			const last = segments.fiscalYears.length - 1;
			const segment = (
				name: string,
				value: number,
				isActive: (year: number) => boolean,
			) => ({
				...segments.segments[0],
				axis: "business" as const,
				member: name,
				name,
				revenue: segments.fiscalYears.map((_, year) =>
					isActive(year) ? value : null,
				),
			});
			const file = withSegments([
				...["A", "B", "C", "D"].map((name) =>
					segment(name, 10e9, (year) => year === last),
				),
				...names.map((name) => segment(name, 10e9, (year) => year < last)),
				...empty.map((name) => segment(name, 0, (year) => year < last)),
			]);
			const expectedResult = names;

			const card = segmentFlowCard(
				file,
				"business",
				null,
				segments.fiscalYears[last - 1].endsOn,
			);
			const result =
				card?.content.kind === "flow"
					? card.content.flow.nodes
							.slice(0, names.length)
							.map(({ name }) => name)
					: [];

			expect(result).toEqual(expectedResult);
		},
	);

	it("should name no other view when the file holds one segment and no total revenue", () => {
		const apple = files["AAPL with products"];
		const file: CompanyFile = {
			...apple,
			financials: {
				...apple.financials,
				annual: { ...apple.financials.annual, line: () => [] },
			},
			segments: {
				...apple.segments,
				segments: apple.segments.segments.filter(
					({ axis, name }) => axis === "product" || name === "Americas",
				),
			},
		};
		const expectedResult = /needs two or more\.$/;

		const { content } = segmentFlowCard(file, "business", null, null) ?? {};
		const result = content?.kind === "empty" ? content.reason : null;

		expect(result).toMatch(expectedResult);
	});

	it("should say that a segment can be missing when the segments add up to less than the revenue", () => {
		const file = withSegments(
			files.AAPL.segments.segments.filter(
				({ axis, name }) => axis === "business" && name !== "Americas",
			),
		);
		const expectedResult =
			/^The segments with a revenue above zero add up to \$198\.1B less than the revenue of \$478\.8B\. "Unassigned revenue" holds the difference\./;

		const card = segmentFlowCard(file, "business", null, null);
		const result = card?.content.kind === "flow" ? card.content.note : null;

		expect(result).toMatch(expectedResult);
	});

	it("should explain the balance when the segments of Meta overlap", () => {
		const expectedResult =
			/^The segments with a revenue above zero add up to \$74\.8B more than the revenue of \$201\.0B/;

		const card = segmentFlowCard(files.META, "geographic", null, null);
		const result = card?.content.kind === "flow" ? card.content.note : null;

		expect(result).toMatch(expectedResult);
	});

	it("should name the other views when the company reports one business segment", () => {
		const { segments } = files.AAPL;
		const [first] = segments.segments.filter(({ axis }) => axis === "business");
		const file = {
			...files["AAPL with products"],
			segments: {
				...files["AAPL with products"].segments,
				segments: files["AAPL with products"].segments.segments.filter(
					({ axis, member }) => axis === "product" || member === first.member,
				),
			},
		};
		const { label } = segments.fiscalYears[segments.fiscalYears.length - 1];
		const expectedResult = {
			kind: "empty",
			reason: `The company file holds revenue of one segment in ${label}. This chart needs two or more. Press "Product" above to see the revenue split.`,
		};

		const result = segmentFlowCard(file, "business", null, null)?.content;

		expect(result).toEqual(expectedResult);
	});

	it("should not name the products when the company files one product twice", () => {
		const withProducts = files["AAPL with products"];
		const { segments } = withProducts.segments;
		const [business] = segments.filter(({ axis }) => axis === "business");
		const [product] = segments.filter(({ axis }) => axis === "product");
		const inBusiness = { ...product, parentMember: business.member };
		const file = {
			...withProducts,
			segments: {
				...withProducts.segments,
				segments: [business, product, inBusiness],
			},
		};
		const expectedResult = {
			kind: "empty",
			reason:
				"The company file holds revenue of one segment in FY2026. This chart needs two or more.",
		};

		const result = segmentFlowCard(file, "business", null, null)?.content;

		expect(result).toEqual(expectedResult);
	});

	it("should give the reason when the file holds no total revenue", () => {
		const file: CompanyFile = {
			...files.AAPL,
			financials: {
				...files.AAPL.financials,
				annual: { ...files.AAPL.financials.annual, line: () => [] },
			},
		};
		const expectedResult = "empty";

		const result = segmentFlowCard(file, "business", null, null)?.content.kind;

		expect(result).toBe(expectedResult);
	});

	it("should return null when no part holds a revenue", () => {
		const file = {
			...files.AAPL,
			segments: { ...files.AAPL.segments, segments: [] },
		};
		const expectedResult = null;

		const result = segmentFlowCard(file, "business", null, null);

		expect(result).toBe(expectedResult);
	});
});
