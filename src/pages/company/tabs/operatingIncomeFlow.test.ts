import { describe, expect, it } from "vitest";

import type { Flow } from "../../../components/company/flow";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { unbalancedNodes, writtenLinks } from "../../../test/flowText";
import { FLOW_KEYS } from "./flowLinks";
import {
	type IncomePart,
	operatingIncomeFlow,
	operatingIncomeFlowCard,
} from "./operatingIncomeFlow";
import type { SegmentFlowCard } from "./segmentFlow";

const files: Record<string, CompanyFile> = Object.fromEntries(
	Object.entries(goldCompanyFiles).map(([ticker, file]) => [
		ticker,
		parseCompanyFile(file),
	]),
);

function part(name: string, operatingIncome: number): IncomePart {
	return { key: name, name, operatingIncome, color: "var(--chart-1)" };
}

/** Writes the flow of a year in which the segments earn `parts` and the company earns `operatingIncome`. */
function flowOf(
	parts: Record<string, number>,
	operatingIncome: number,
	net: { incomeTax?: number; netIncome?: number } = {},
	noun = "Segment",
): Flow {
	return operatingIncomeFlow(
		Object.entries(parts).map(([name, income]) => part(name, income)),
		{
			name: "Total revenue",
			revenue: 100,
			costOfRevenue: null,
			researchDevelopment: null,
			sellingGeneralAdmin: null,
			operatingIncome,
			incomeTax: net.incomeTax ?? null,
			pretaxIncome: null,
			netIncome: net.netIncome ?? null,
		},
		noun,
	);
}

/** Returns the Apple file with the operating income of each segment and fiscal year set by `incomeOf`. */
function appleWith(
	incomeOf: (
		name: string,
		income: number | null,
		year: number,
	) => number | null,
): CompanyFile {
	return {
		...files.AAPL,
		segments: {
			...files.AAPL.segments,
			segments: files.AAPL.segments.segments.map((segment) => ({
				...segment,
				operatingIncome: segment.operatingIncome.map((income, year) =>
					incomeOf(segment.name, income, year),
				),
			})),
		},
	};
}

/** Returns the Apple file with no value of `concept` in any fiscal year. */
function appleWithout(concept: string): CompanyFile {
	const { annual } = files.AAPL.financials;
	return {
		...files.AAPL,
		financials: {
			...files.AAPL.financials,
			annual: {
				...annual,
				line: (name) =>
					annual.line(name).map((value) => (name === concept ? null : value)),
			},
		},
	};
}

const LATEST_YEAR = files.AAPL.segments.fiscalYears.length - 1;

/** Every flow of the business segments of a file, one per fiscal year. */
function everyFlow(file: CompanyFile): Flow[] {
	const card = (endsOn: string | null) =>
		operatingIncomeFlowCard(file, "business", null, endsOn);
	return (card(null)?.years ?? []).flatMap(({ endsOn }) => {
		const content = card(endsOn)?.content;
		return content?.kind === "flow" ? [content.flow] : [];
	});
}

function reasonOf(card: SegmentFlowCard | null): string | null {
	return card?.content.kind === "empty" ? card.content.reason : null;
}

function noteOf(card: SegmentFlowCard | null): string | undefined {
	return card?.content.kind === "flow" ? card.content.note : undefined;
}

describe("operatingIncomeFlow", () => {
	it("should run from the segments to the net income when every segment earns", () => {
		const expectedResult = [
			"Cloud → Segment profit: 20",
			"Ads → Segment profit: 10",
			"Segment profit → Operating income: 30",
			"Operating income → Income tax: 6",
			"Operating income → Net income: 24",
		];

		const result = writtenLinks(
			flowOf({ Cloud: 20, Ads: 10 }, 30, { incomeTax: 6, netIncome: 24 }),
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"a segment loses",
			{ Cloud: 20, Labs: -5 },
			15,
			[
				"Cloud → Segment profit: 20",
				"Segment profit → Operating income: 15",
				"Segment profit → Labs loss: 5",
			],
		],
		[
			"the segments earn more than the company",
			{ Cloud: 20, Ads: 10 },
			22,
			[
				"Cloud → Segment profit: 20",
				"Ads → Segment profit: 10",
				"Segment profit → Operating income: 22",
				"Segment profit → Costs outside the segments: 8",
			],
		],
		[
			"the segments earn less than the company",
			{ Cloud: 20, Labs: -5 },
			18,
			[
				"Cloud → Segment profit: 20",
				"Income outside the segments → Operating income: 3",
				"Segment profit → Operating income: 15",
				"Segment profit → Labs loss: 5",
			],
		],
		[
			"the company makes an operating loss",
			{ Cloud: 20, Labs: -25 },
			-8,
			[
				"Cloud → Segment profit: 20",
				"Segment profit → Costs outside the segments: 3",
				"Segment profit → Labs loss: 17",
				"Operating loss → Labs loss: 8",
			],
		],
	])(
		"should balance the operating income when %s",
		(_, parts, operatingIncome, links) => {
			const expectedResult = links;

			const result = writtenLinks(
				flowOf(parts as unknown as Record<string, number>, operatingIncome),
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should write the profit node in sentence case when the noun has two words", () => {
		const expectedResult = "Business line profit";

		const result = flowOf({ Ads: 20 }, 20, {}, "Business Line").nodes.find(
			({ key }) => key === FLOW_KEYS.profit,
		)?.name;

		expect(result).toBe(expectedResult);
	});

	it("should draw the loss of a segment in the color of a loss when another segment pays for it", () => {
		const expectedResult = "var(--negative)";

		const result = flowOf({ Cloud: 20, Labs: -5 }, 15).links.find(
			({ to }) => to === "Labs",
		)?.color;

		expect(result).toBe(expectedResult);
	});
});

describe("operatingIncomeFlowCard", () => {
	it.each(["AAPL", "AMZN", "GOOGL", "META", "MSFT", "NVDA"])(
		"should balance every node when the segments of %s flow in each fiscal year",
		(ticker) => {
			const expectedResult: string[] = [];

			const result = everyFlow(files[ticker]).flatMap(unbalancedNodes);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["AAPL", 12],
		["AMZN", 11],
		["GOOGL", 11],
		["META", 7],
		["MSFT", 12],
		["NVDA", 12],
	])(
		"should draw a flow for every fiscal year when the file is that of %s",
		(ticker, years) => {
			const expectedResult = years;

			const result = everyFlow(files[ticker]).length;

			expect(result).toBe(expectedResult);
		},
	);

	it("should keep the color of card 3.1 when the largest segment holds no operating income in the latest year", () => {
		const file = appleWith((name, income, year) =>
			year === LATEST_YEAR && name === "Americas" ? null : income,
		);
		const expectedResult = "var(--chart-2)";

		const [flow] = everyFlow(file);
		const result = flow.nodes.find(({ name }) => name === "Europe")?.color;

		expect(result).toBe(expectedResult);
	});

	it("should give a color of its own to a segment when card 3.1 folds it", () => {
		const { segments } = files.AAPL.segments;
		const [first] = segments.filter(({ axis }) => axis === "business");
		const withIncome = (member: string, revenue: number, income: number) => ({
			...first,
			member,
			name: member,
			revenue: first.revenue.map(() => revenue),
			operatingIncome: first.operatingIncome.map(() => income || null),
		});
		const file: CompanyFile = {
			...files.AAPL,
			segments: {
				...files.AAPL.segments,
				segments: [9, 8, 7, 6, 5, 4].map((size) =>
					// The largest, the fourth, and the two that card 3.1 folds hold an operating income.
					withIncome(
						`Segment ${size}`,
						size * 1e9,
						size === 9 || size < 7 ? 1e9 : 0,
					),
				),
			},
		};
		const expectedResult = 4;

		const [flow] = everyFlow(file);
		const result = new Set(
			flow.nodes
				.filter(({ name }) => name.startsWith("Segment "))
				.filter(({ name }) => name !== "Segment profit")
				.map(({ color }) => color),
		).size;

		expect(result).toBe(expectedResult);
	});

	it("should name the revenue as the reason when the company holds an operating income and no revenue", () => {
		const file = appleWithout("Revenue");
		const expectedResult =
			"The company file holds no revenue above zero for the company in FY2026.";

		const result = reasonOf(
			operatingIncomeFlowCard(file, "business", null, null),
		);

		expect(result).toBe(expectedResult);
	});

	it("should end the operating income at that of the company when the segments of Meta hold a loss", () => {
		const { annual } = files.META.financials;
		const expectedResult = annual.line("OperatingIncome").at(-1);

		const [flow] = everyFlow(files.META);
		const result = flow.nodes.find(
			({ name }) => name === "Operating income",
		)?.value;

		expect(result).toBeCloseTo(expectedResult ?? Number.NaN, 0);
	});

	it("should return null when the segments of the axis hold no operating income", () => {
		const expectedResult = null;

		const result = operatingIncomeFlowCard(
			files.AAPL,
			"geographic",
			null,
			null,
		);

		expect(result).toBe(expectedResult);
	});

	it("should return null when only one segment holds an operating income", () => {
		const file = appleWith((name, income) =>
			name === "Americas" ? income : null,
		);
		const expectedResult = null;

		const result = operatingIncomeFlowCard(file, "business", null, null);

		expect(result).toBe(expectedResult);
	});

	it("should give the reason when no segment made a profit", () => {
		const file = appleWith((_, income) =>
			income === null ? null : -Math.abs(income),
		);
		const expectedResult =
			"No segment made a profit in FY2026, so no profit flows on. Card 3.2 shows the losses.";

		const result = reasonOf(
			operatingIncomeFlowCard(file, "business", null, null),
		);

		expect(result).toBe(expectedResult);
	});

	it("should give the reason when the company holds no operating income", () => {
		const file = appleWithout("OperatingIncome");
		const expectedResult =
			"The company file holds no operating income for the company in FY2026.";

		const result = reasonOf(
			operatingIncomeFlowCard(file, "business", null, null),
		);

		expect(result).toBe(expectedResult);
	});

	it("should give the reason when one segment holds an operating income in the year", () => {
		const file = appleWith((name, income, year) =>
			year === LATEST_YEAR && name !== "Americas" ? null : income,
		);
		const expectedResult =
			"The company file holds the operating income of one segment in FY2026. This chart needs two or more.";

		const result = reasonOf(
			operatingIncomeFlowCard(file, "business", null, null),
		);

		expect(result).toBe(expectedResult);
	});

	it.each([
		["more", "Costs", (income: number) => income],
		["less", "Income", (income: number) => income / 2],
	])(
		"should say that the segments earn %s when a node holds the %s outside them",
		(word, name, change) => {
			const file = appleWith((_, income) =>
				income === null ? null : change(income),
			);
			const expectedResult = new RegExp(
				`^The operating incomes of the segments add up to \\$[\\d.]+B ${word} than that of the company\\. "${name} outside the segments" holds the difference\\.$`,
			);

			const result = noteOf(
				operatingIncomeFlowCard(file, "business", null, null),
			);

			expect(result).toMatch(expectedResult);
		},
	);
});
