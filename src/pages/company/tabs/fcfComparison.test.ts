import { describe, expect, it } from "vitest";

import type { ChartPoint } from "../../../components/company/ChartCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { totalDebtCompanyFile } from "../../../test/fixtures/company/total-debt-company-file";
import {
	type ComparisonKey,
	type FcfComparison,
	fcfComparisons,
} from "./fcfComparison";
import { factsFigures, valueFacts } from "./valueFacts";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const totalDebt = parseCompanyFile(totalDebtCompanyFile());

/** The comparison `key` of `file` in `view`. */
function comparison(
	file: CompanyFile,
	view: PeriodView,
	key: ComparisonKey,
): FcfComparison | undefined {
	return fcfComparisons(file, view).find((one) => one.key === key);
}

/** `file` whose `view` block changes the line `concept` with `change`. */
function withLine(
	file: CompanyFile,
	view: PeriodView,
	concept: string,
	change: (values: readonly (number | null)[]) => (number | null)[],
): CompanyFile {
	const block = file.financials[view];
	return {
		...file,
		financials: {
			...file.financials,
			[view]: {
				...block,
				line: (other: string) =>
					other === concept ? change(block.line(other)) : block.line(other),
			},
		},
	};
}

/** `file` with no derived quarter in the quarterly line of `concept`. */
function withoutDerived(file: CompanyFile, concept: string): CompanyFile {
	const quarterly = file.financials.quarterly;
	return {
		...file,
		financials: {
			...file.financials,
			quarterly: {
				...quarterly,
				derived: (other) =>
					other === concept
						? quarterly.periods.map(() => false)
						: quarterly.derived(other),
			},
		},
	};
}

/** The free cash flow of the newest quarter, as card 2.4 draws it against net income. */
function newestFreeCashFlow(file: CompanyFile): ChartPoint | undefined {
	return comparison(file, "quarterly", "netIncome")?.data.series[0].points.at(
		-1,
	);
}

describe("fcfComparisons", () => {
	it("should offer net income, capex, debt, margin, and net of SBC when the file reports every line", () => {
		const expectedResult = ["netIncome", "capex", "debt", "margin", "sbc"];

		const result = fcfComparisons(apple, "annual").map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the debt when the file reports neither the long-term part nor the total", () => {
		const file = [
			"LongTermDebt",
			"LongTermDebtIncludingCurrentMaturities",
		].reduce(
			(changed, line) =>
				withLine(changed, "annual", line, (values) => values.map(() => null)),
			apple,
		);

		const expectedResult = false;

		const result = fcfComparisons(file, "annual").some(
			({ key }) => key === "debt",
		);

		expect(result).toBe(expectedResult);
	});

	it("should set free cash flow against the total long-term debt when the long-term part ends early", () => {
		const expectedResult = {
			name: "Total long-term debt",
			question:
				"How many years of free cash flow repay the total long-term debt?",
			ratio: "0.6 years",
		};

		const debt = comparison(totalDebt, "annual", "debt");
		const ratio = debt?.ratios.at(-1) ?? null;
		const result = {
			name: debt?.data.series[1].name,
			question: debt?.question,
			ratio: ratio === null ? null : debt?.formatRatio(ratio),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should write the free cash flow over net income as a percent when the comparison is net income", () => {
		const netIncome = comparison(apple, "annual", "netIncome");
		const ratio = netIncome?.ratios.at(-1) ?? null;

		const expectedResult = "102.9%";

		const result = ratio === null ? null : netIncome?.formatRatio(ratio);

		expect(result).toBe(expectedResult);
	});

	it("should have no ratio when net income is a loss", () => {
		const file = withLine(apple, "annual", "NetIncome", (values) =>
			values.map((value) => (value === null ? null : -value)),
		);

		const expectedResult = null;

		const result = comparison(file, "annual", "netIncome")?.ratios.at(-1);

		expect(result).toBe(expectedResult);
	});

	it("should sum the free cash flow of the latest four quarters when the comparison is debt in the quarterly view", () => {
		const expectedResult = 136056000000;

		const result = comparison(
			apple,
			"quarterly",
			"debt",
		)?.data.series[0].points.at(-1)?.value;

		expect(result).toBe(expectedResult);
	});

	it("should mark a four-quarter sum as derived when its own quarter is reported but an earlier one is derived", () => {
		const expectedResult = true;

		const result = comparison(
			apple,
			"quarterly",
			"debt",
		)?.data.series[0].points.at(-4)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should divide the debt by the four-quarter sum when the comparison is debt in the quarterly view", () => {
		const debt = apple.financials.quarterly.line("LongTermDebt").at(-1) ?? 0;

		const expectedResult = debt / 136056000000;

		const result = comparison(apple, "quarterly", "debt")?.ratios.at(-1);

		expect(result).toBe(expectedResult);
	});

	it("should name percent as the unit when the comparison is the margin", () => {
		const expectedResult = "percent";

		const result = comparison(apple, "annual", "margin")?.unit;

		expect(result).toBe(expectedResult);
	});

	it("should write the years of free cash flow that repay the debt when the comparison is debt", () => {
		const debt = comparison(apple, "annual", "debt");
		const ratio = debt?.ratios.at(-1) ?? null;

		const expectedResult = "0.5 years";

		const result = ratio === null ? null : debt?.formatRatio(ratio);

		expect(result).toBe(expectedResult);
	});

	it("should write percent ticks when the comparison is the margin", () => {
		const expectedResult = "25%";

		const result = comparison(apple, "annual", "margin")?.formatTick?.(0.25);

		expect(result).toBe(expectedResult);
	});

	it("should show the latest 5 fiscal years when the screen is a phone", () => {
		const expectedResult = 5;

		const result = fcfComparisons(apple, "annual", true)[0].data.periods.length;

		expect(result).toBe(expectedResult);
	});

	it("should mark free cash flow as derived when only its operating cash flow is a derived quarter", () => {
		const file = withoutDerived(apple, "CapitalExpenditures");

		const expectedResult = true;

		const result = newestFreeCashFlow(file)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should mark free cash flow as derived when only its capital expenditures are a derived quarter", () => {
		const file = withoutDerived(apple, "OperatingCashFlow");

		const expectedResult = true;

		const result = newestFreeCashFlow(file)?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should mark free cash flow as not derived when neither of its lines is a derived quarter", () => {
		const file = withoutDerived(
			withoutDerived(apple, "OperatingCashFlow"),
			"CapitalExpenditures",
		);

		const expectedResult = false;

		const result = newestFreeCashFlow(file)?.derived;

		expect(result).toBe(expectedResult);
	});
});

describe("the filed facts of card 2.4", () => {
	const views: readonly PeriodView[] = ["annual", "quarterly"];

	it.each(["AAPL", "MSFT", "META", "NVDA", "AMZN"] as const)(
		"should match each value of each line when the company is %s",
		(ticker) => {
			const file = parseCompanyFile(goldCompanyFiles[ticker]);
			// The view rounds a margin to 0.1%.
			const matches = (shown: string | undefined, value: number | null) => {
				if (shown === undefined || value === null) {
					return shown === undefined && value === null;
				}
				const size = Number(shown.replace(/[^\d.]/g, ""));
				return (
					shown.startsWith("−") === value < 0 &&
					(shown.endsWith("%")
						? Math.abs(size - Math.abs(value) * 100) < 0.051
						: size === Math.abs(value))
				);
			};

			const keys = ["netIncome", "capex", "debt", "margin", "sbc"];

			const expectedResult = {
				comparisons: { annual: keys, quarterly: keys },
				mismatches: [],
			};

			const comparisons = views.flatMap((view) =>
				fcfComparisons(file, view).map((one) => ({ ...one, view })),
			);
			const mismatches = comparisons.flatMap(({ key, view, data }) =>
				data.series.flatMap((series) => {
					const [figure] = factsFigures([series]);
					return data.periods.flatMap(({ end, label }, index) => {
						const { value } = series.points[index];
						const shown =
							figure && valueFacts(file, [], view, figure, end)?.value;
						return matches(shown, value)
							? []
							: [`${key}, ${series.name}, ${label}: ${shown} for ${value}`];
					});
				}),
			);
			const result = {
				comparisons: Object.fromEntries(
					views.map((view) => [
						view,
						comparisons
							.filter((one) => one.view === view)
							.map(({ key }) => key),
					]),
				),
				mismatches,
			};

			expect(result).toEqual(expectedResult);
		},
	);

	it("should add the four quarters up to the chosen one when the line sums four quarters", () => {
		const block = apple.financials.quarterly;
		const last = block.periods.length - 2;
		const [figure] = factsFigures([{ key: "freeCashFlowLatestFour" }]);

		const expectedResult = [
			"Operating cash flow",
			"Capital expenditures",
		].flatMap((name) =>
			block.periods
				.slice(last - 3, last + 1)
				.map(({ label }) => `${name}, ${label}`),
		);

		const facts = valueFacts(
			apple,
			[],
			"quarterly",
			figure,
			block.periods[last].endsOn,
		);
		const result = facts?.parts.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should divide the free cash flow by the revenue when the line is the margin", () => {
		const file = [
			["OperatingCashFlow", 50],
			["CapitalExpenditures", -10],
			["Revenue", 200],
		].reduce(
			(changed, [concept, value]) =>
				withLine(changed, "annual", String(concept), (values) =>
					values.map(() => Number(value)),
				),
			apple,
		);
		const [figure] = factsFigures([{ key: "freeCashFlowMargin" }]);
		const end = file.financials.annual.periods[0].endsOn;

		const expectedResult = [
			{ name: "Free cash flow, $50 − (−$10)", operator: "+", value: "$60" },
			{ name: "Revenue", operator: "÷", value: "$200" },
		];

		const result = valueFacts(file, [], "annual", figure, end)?.lines;

		expect(result).toEqual(expectedResult);
	});
});
