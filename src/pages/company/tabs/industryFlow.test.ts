import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	jpmorganCompanyFile,
	jpmorganWithSegments,
	travelersCompanyFile,
} from "../../../test/fixtures/company/template-company-files";
import {
	crossingLinks,
	unbalancedNodes,
	writtenLinks,
} from "../../../test/flowText";
import { drawsCalculated } from "./flowLinks";
import { isBankOrInsurer, revenueSourcesCard } from "./industryFlow";
import { type SegmentFlowCard, segmentFlowCard } from "./segmentFlow";

const bank = parseCompanyFile(jpmorganCompanyFile);
const insurer = parseCompanyFile(travelersCompanyFile);

/** A bank year whose lines add up. */
const BANK_LINES = {
	OperatingInterestIncome: 100,
	OperatingInterestExpense: 40,
	NetInterestIncome: 60,
	NoninterestIncome: 40,
	Revenue: 100,
	ProvisionForCreditLosses: 10,
	NoninterestExpense: 50,
	PretaxIncome: 40,
	IncomeTaxExpense: 10,
	NetIncome: 30,
};

/** An insurer year whose lines add up. */
const INSURER_LINES = {
	PremiumsEarned: 80,
	NetInvestmentIncome: 15,
	Revenue: 100,
	BenefitsLossesAndExpenses: 70,
	PretaxIncome: 30,
	IncomeTaxExpense: 10,
	NetIncome: 20,
};

type Lines = Readonly<Record<string, number | null>>;

/** Returns `file` with `lines` in every fiscal year, and no other line. */
function withLines(file: CompanyFile, lines: Lines): CompanyFile {
	const { annual } = file.financials;
	return {
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				line: (concept) => annual.periods.map(() => lines[concept] ?? null),
			},
		},
	};
}

/** Returns the links of a card with its amounts divided by `unit`, or no link when the card draws no flow. */
function linksOf(card: SegmentFlowCard | null, unit = 1): string[] {
	if (card?.content.kind !== "flow") return [];
	const { nodes, links } = card.content.flow;
	return writtenLinks({
		nodes,
		links: links.map((link) => ({ ...link, value: link.value / unit })),
	});
}

describe("revenueSourcesCard", () => {
	it("should draw no calculated amount when the filed lines of the insurer add up", () => {
		const file = withLines(insurer, {
			...INSURER_LINES,
			NetInvestmentIncome: 20,
		});
		const content = revenueSourcesCard(file, null)?.content;

		const expectedResult = false;

		const result = content?.kind === "flow" ? drawsCalculated(content) : null;

		expect(result).toBe(expectedResult);
	});

	it("should run from the interest income to the net income when the company is JPMorgan", () => {
		const expectedResult = [
			"Interest income → Net interest income: 95443",
			"Interest income → Interest expense: 97898",
			"Net interest income → Net revenue: 95443",
			"Noninterest income → Net revenue: 87004",
			"Net revenue → Income before tax: 72595",
			"Net revenue → Provision for credit losses: 14212",
			"Net revenue → Noninterest expense: 95640",
			"Income before tax → Income tax: 15547",
			"Income before tax → Net income: 57048",
		];

		const result = linksOf(revenueSourcesCard(bank, "2025-12-31"), 1e6);

		expect(result).toEqual(expectedResult);
	});

	it("should give each node the amount of the filing when the company is JPMorgan", () => {
		const card = revenueSourcesCard(bank, "2025-12-31");
		const expectedResult = {
			"Interest income": 193_341e6,
			"Net interest income": 95_443e6,
			"Noninterest income": 87_004e6,
			"Interest expense": 97_898e6,
			"Net revenue": 182_447e6,
			"Income before tax": 72_595e6,
			"Provision for credit losses": 14_212e6,
			"Noninterest expense": 95_640e6,
			"Net income": 57_048e6,
			"Income tax": 15_547e6,
		};

		const result =
			card?.content.kind === "flow" &&
			Object.fromEntries(
				card.content.flow.nodes.map(({ name, value }) => [name, value]),
			);

		expect(result).toEqual(expectedResult);
	});

	it("should run from the premiums to the net income when the company is Travelers", () => {
		const expectedResult = [
			"Premiums earned → Total revenue: 43914",
			"Net investment income → Total revenue: 3959",
			"Other revenue → Total revenue: 955",
			"Total revenue → Income before tax: 7796",
			"Total revenue → Benefits, losses and expenses: 41032",
			"Income before tax → Income tax: 1508",
			"Income before tax → Net income: 6288",
		];

		const result = linksOf(revenueSourcesCard(insurer, "2025-12-31"), 1e6);

		expect(result).toEqual(expectedResult);
	});

	it("should start at the net interest income when the flow is compact", () => {
		const file = withLines(bank, BANK_LINES);
		const expectedResult = [
			"Net interest income → Net revenue: 60",
			"Noninterest income → Net revenue: 40",
		];

		const result = linksOf(revenueSourcesCard(file, null, true)).slice(0, 2);

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, CompanyFile, Lines, string[]]>([
		[
			"the bank releases a part of its allowance",
			bank,
			{
				...BANK_LINES,
				ProvisionForCreditLosses: -10,
				PretaxIncome: 60,
				NetIncome: 50,
			},
			[
				"Interest income → Net interest income: 60",
				"Interest income → Interest expense: 40",
				"Net interest income → Net revenue: 60",
				"Noninterest income → Net revenue: 40",
				"Release of credit losses → Income before tax: 10",
				"Net revenue → Income before tax: 50",
				"Net revenue → Noninterest expense: 50",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 50",
			],
		],
		[
			"the bank makes a loss before tax",
			bank,
			{
				...BANK_LINES,
				ProvisionForCreditLosses: 70,
				PretaxIncome: -20,
				IncomeTaxExpense: -5,
				NetIncome: -15,
			},
			[
				"Interest income → Net interest income: 60",
				"Interest income → Interest expense: 40",
				"Net interest income → Net revenue: 60",
				"Noninterest income → Net revenue: 40",
				"Net revenue → Provision for credit losses: 70",
				"Net revenue → Noninterest expense: 30",
				"Loss before tax → Noninterest expense: 20",
				"Tax benefit → Loss before tax: 5",
				"Net loss → Loss before tax: 15",
			],
		],
		[
			"the file holds no provision",
			bank,
			{ ...BANK_LINES, ProvisionForCreditLosses: null },
			[
				"Interest income → Net interest income: 60",
				"Interest income → Interest expense: 40",
				"Net interest income → Net revenue: 60",
				"Noninterest income → Net revenue: 40",
				"Net revenue → Income before tax: 40",
				"Net revenue → Noninterest expense: 50",
				"Net revenue → Other expenses: 10",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the file holds no net interest income",
			bank,
			{ ...BANK_LINES, NetInterestIncome: null },
			[
				"Interest income → Net interest income: 60",
				"Interest income → Interest expense: 40",
				"Net interest income → Net revenue: 60",
				"Noninterest income → Net revenue: 40",
				"Net revenue → Income before tax: 40",
				"Net revenue → Provision for credit losses: 10",
				"Net revenue → Noninterest expense: 50",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the costs leave less than the income before tax",
			bank,
			{ ...BANK_LINES, PretaxIncome: 45 },
			[
				"Interest income → Net interest income: 60",
				"Interest income → Interest expense: 40",
				"Net interest income → Net revenue: 60",
				"Noninterest income → Net revenue: 40",
				"Other income → Income before tax: 5",
				"Net revenue → Income before tax: 40",
				"Net revenue → Provision for credit losses: 10",
				"Net revenue → Noninterest expense: 50",
				"Income before tax → Income tax: 10",
				"Income before tax → Other items: 5",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the revenue of the bank is before the interest expense",
			bank,
			{ ...BANK_LINES, Revenue: 140 },
			[
				"Interest income → Total revenue: 100",
				"Noninterest income → Total revenue: 40",
				"Total revenue → Income before tax: 40",
				"Total revenue → Interest expense: 40",
				"Total revenue → Provision for credit losses: 10",
				"Total revenue → Noninterest expense: 50",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the revenue of the bank is before an interest expense that the file lacks",
			bank,
			{
				...BANK_LINES,
				Revenue: 140,
				OperatingInterestExpense: null,
				NetInterestIncome: null,
			},
			[
				"Interest income → Total revenue: 100",
				"Noninterest income → Total revenue: 40",
				"Total revenue → Income before tax: 40",
				"Total revenue → Provision for credit losses: 10",
				"Total revenue → Noninterest expense: 50",
				"Total revenue → Other expenses: 40",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the revenue of the bank is before an interest expense that the file lacks, next to a net interest income",
			bank,
			{
				...BANK_LINES,
				Revenue: 140,
				OperatingInterestExpense: null,
			},
			[
				"Interest income → Total revenue: 100",
				"Noninterest income → Total revenue: 40",
				"Total revenue → Income before tax: 40",
				"Total revenue → Provision for credit losses: 10",
				"Total revenue → Noninterest expense: 50",
				"Total revenue → Other expenses: 40",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the interest expense exceeds the interest income",
			bank,
			{
				...BANK_LINES,
				OperatingInterestExpense: 110,
				NetInterestIncome: -10,
				NoninterestIncome: 110,
			},
			[
				"Noninterest income → Net revenue: 100",
				"Noninterest income → Net interest cost: 10",
				"Net revenue → Income before tax: 40",
				"Net revenue → Provision for credit losses: 10",
				"Net revenue → Noninterest expense: 50",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 30",
			],
		],
		[
			"the investments of the insurer lose money",
			insurer,
			{ ...INSURER_LINES, PremiumsEarned: 110, NetInvestmentIncome: -10 },
			[
				"Premiums earned → Total revenue: 100",
				"Premiums earned → Net investment loss: 10",
				"Total revenue → Income before tax: 30",
				"Total revenue → Benefits, losses and expenses: 70",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 20",
			],
		],
		[
			"the sources of the insurer exceed its revenue",
			insurer,
			{ ...INSURER_LINES, PremiumsEarned: 95 },
			[
				"Premiums earned → Total revenue: 95",
				"Net investment income → Total revenue: 5",
				"Net investment income → Other revenue losses: 10",
				"Total revenue → Income before tax: 30",
				"Total revenue → Benefits, losses and expenses: 70",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 20",
			],
		],
		[
			"the file holds no cost of the insurer",
			insurer,
			{ ...INSURER_LINES, BenefitsLossesAndExpenses: null },
			[
				"Premiums earned → Total revenue: 80",
				"Net investment income → Total revenue: 15",
				"Other revenue → Total revenue: 5",
				"Total revenue → Income before tax: 30",
				"Total revenue → Costs and expenses: 70",
				"Income before tax → Income tax: 10",
				"Income before tax → Net income: 20",
			],
		],
		[
			"the file holds no income before tax and no income tax",
			insurer,
			{ ...INSURER_LINES, PretaxIncome: null, IncomeTaxExpense: null },
			[
				"Premiums earned → Total revenue: 80",
				"Net investment income → Total revenue: 15",
				"Other revenue → Total revenue: 5",
			],
		],
	])(
		"should draw exactly the links of the case when %s",
		(_, company, lines, expectedResult) => {
			const file = withLines(company, lines);

			const result = linksOf(revenueSourcesCard(file, null));

			expect(result).toEqual(expectedResult);
		},
	);

	it.each<[string, CompanyFile, Lines]>([
		["a net loss", bank, { ...BANK_LINES, PretaxIncome: -30, NetIncome: -40 }],
		[
			"a tax benefit above the loss before tax",
			bank,
			{
				...BANK_LINES,
				PretaxIncome: -5,
				IncomeTaxExpense: -15,
				NetIncome: 10,
			},
		],
		[
			"a negative provision with a loss",
			bank,
			{ ...BANK_LINES, ProvisionForCreditLosses: -10, PretaxIncome: -30 },
		],
		["no provision", bank, { ...BANK_LINES, ProvisionForCreditLosses: null }],
		["a revenue before interest", bank, { ...BANK_LINES, Revenue: 140 }],
		[
			"a net interest cost",
			bank,
			{ ...BANK_LINES, OperatingInterestExpense: 110, NetInterestIncome: -10 },
		],
		["no premiums", insurer, { ...INSURER_LINES, PremiumsEarned: null }],
		[
			"an investment loss",
			insurer,
			{ ...INSURER_LINES, NetInvestmentIncome: -15 },
		],
	])(
		"should balance every node with no crossing and no repeated node for %s",
		(_, company, lines) => {
			const file = withLines(company, lines);
			const expectedResult = { unbalanced: [], crossing: [], repeated: 0 };

			const flows = [false, true].flatMap((compact) => {
				const content = revenueSourcesCard(file, null, compact)?.content;
				return content?.kind === "flow" ? [content.flow] : [];
			});
			const result = {
				unbalanced: flows.flatMap(unbalancedNodes),
				crossing: flows.flatMap(crossingLinks),
				repeated: flows.reduce(
					(sum, { nodes }) =>
						sum + nodes.length - new Set(nodes.map(({ key }) => key)).size,
					0,
				),
			};

			expect(result).toEqual(expectedResult);
		},
	);

	it("should add the income tax to the net income and say so when the file holds no income before tax", () => {
		const file = withLines(bank, { ...BANK_LINES, PretaxIncome: null });
		const content = revenueSourcesCard(file, "2025-12-31")?.content;
		const expectedResult = {
			note: "The company file holds no income before tax for FY2025, so the chart adds the income tax to the net income.",
			pretax: 40,
		};

		const result = content?.kind === "flow" && {
			note: content.note,
			pretax: content.flow.nodes.find(
				({ name }) => name === "Income before tax",
			)?.value,
		};

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, Lines, string]>([
		[
			"the interest expense is lower",
			{ ...BANK_LINES, NetInterestIncome: null },
			"The company file holds no net interest income for FY2025, so the chart subtracts the interest expense from the interest income.",
		],
		[
			"the interest expense is higher",
			{
				...BANK_LINES,
				OperatingInterestExpense: 110,
				NetInterestIncome: null,
				NoninterestIncome: 110,
			},
			"The company file holds no net interest income for FY2025, so the chart subtracts the interest expense from the interest income.",
		],
		[
			"the file holds no income before tax either",
			{ ...BANK_LINES, NetInterestIncome: null, PretaxIncome: null },
			"The company file holds no net interest income for FY2025, so the chart subtracts the interest expense from the interest income. The company file holds no income before tax for FY2025, so the chart adds the income tax to the net income.",
		],
	])(
		"should say on a phone that the chart computes the net interest income when %s",
		(_, lines, expectedResult) => {
			const file = withLines(bank, lines);

			const content = revenueSourcesCard(file, "2025-12-31", true)?.content;
			const result = content?.kind === "flow" && content.note;

			expect(result).toBe(expectedResult);
		},
	);

	it("should add no note when the revenue is before the interest expense and the file holds no net interest income", () => {
		const file = withLines(bank, {
			...BANK_LINES,
			Revenue: 140,
			NetInterestIncome: null,
		});
		const expectedResult = undefined;

		const content = revenueSourcesCard(file, null)?.content;
		const result = content?.kind === "flow" ? content.note : "no flow";

		expect(result).toBe(expectedResult);
	});

	it("should show the chosen fiscal year when the file holds it", () => {
		const expectedResult = "FY2024 · USD";

		const result = revenueSourcesCard(bank, "2024-12-31")?.caption;

		expect(result).toBe(expectedResult);
	});

	it.each<[string, CompanyFile]>([
		["the company is industrial", parseCompanyFile(goldCompanyFiles.AAPL)],
		[
			"the file holds no revenue",
			withLines(bank, { ...BANK_LINES, Revenue: null }),
		],
		["the file holds no source", withLines(bank, { Revenue: 100 })],
	])("should return null when %s", (_, file) => {
		const expectedResult = null;

		const result = revenueSourcesCard(file, null);

		expect(result).toBe(expectedResult);
	});
});

describe("segmentFlowCard", () => {
	it("should run from the segments through the lines of a bank when the company is JPMorgan", () => {
		const file = parseCompanyFile(jpmorganWithSegments);
		const expectedResult = [
			"Commercial & Investment Bank → Net revenue: 78454",
			"Consumer & Community Banking → Net revenue: 76029",
			"Asset & Wealth Management → Net revenue: 24073",
			"Unassigned revenue → Net revenue: 3891",
			"Net revenue → Income before tax: 72595",
			"Net revenue → Provision for credit losses: 14212",
			"Net revenue → Noninterest expense: 95640",
			"Income before tax → Income tax: 15547",
			"Income before tax → Net income: 57048",
		];

		const result = linksOf(
			segmentFlowCard(file, "business", null, "2025-12-31"),
			1e6,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should say that the chart computes the income before tax when the file of the bank holds none", () => {
		const segments = parseCompanyFile(jpmorganWithSegments);
		const file = withLines(segments, {
			...BANK_LINES,
			Revenue: 178_556e6,
			PretaxIncome: null,
		});
		const expectedResult =
			"The company file holds no income before tax for FY2025, so the chart adds the income tax to the net income.";

		const content = segmentFlowCard(
			file,
			"business",
			null,
			"2025-12-31",
		)?.content;
		const result = content?.kind === "flow" && content.note;

		expect(result).toBe(expectedResult);
	});

	it("should join the note of the segments and the note of the income before tax when both apply", () => {
		const segments = parseCompanyFile(jpmorganWithSegments);
		const file = withLines(segments, {
			...BANK_LINES,
			Revenue: 180_000e6,
			PretaxIncome: null,
		});
		const expectedResult = {
			startsWithSegments: true,
			endsWithPretax: true,
		};

		const content = segmentFlowCard(
			file,
			"business",
			null,
			"2025-12-31",
		)?.content;
		const note = content?.kind === "flow" ? (content.note ?? "") : "";
		const result = {
			startsWithSegments: note.startsWith("The segments with a revenue"),
			endsWithPretax: note.endsWith("adds the income tax to the net income."),
		};

		expect(result).toEqual(expectedResult);
	});
});

describe("isBankOrInsurer", () => {
	it.each([
		[true, "bank"],
		[true, "insurer"],
		[false, "industrial"],
		[false, "broker_dealer"],
		[false, "real_estate"],
		[false, null],
	] as const)(
		"should return %s when the template is %s",
		(expectedResult, template) => {
			const result = isBankOrInsurer(template);

			expect(result).toBe(expectedResult);
		},
	);
});
