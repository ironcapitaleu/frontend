import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import {
	type FactRow,
	type ValueFacts,
	ValueFactsSheet,
} from "./ValueFactsSheet";

const EDGAR = "https://www.sec.gov/Archives/edgar/data/1640147";
const YEAR = "1 Feb 2025 to 31 Jan 2026";
const NINE_MONTHS = "1 Feb 2025 to 31 Oct 2025";

const tenK = {
	period: YEAR,
	filing: "10-K, filed 20 Mar 2026",
	url: `${EDGAR}/000164014726000008/0001640147-26-000008-index.htm`,
};
const tenQ = {
	period: NINE_MONTHS,
	filing: "10-Q, filed 4 Dec 2026",
	url: `${EDGAR}/000164014726000051/0001640147-26-000051-index.htm`,
};

const operating = {
	name: "Net cash provided by (used in) operating activities",
	element: "NetCashProvidedByUsedInOperatingActivities",
};
const property = {
	name: "Payments to acquire property plant and equipment",
	element: "PaymentsToAcquirePropertyPlantAndEquipment",
};
const software = {
	name: "Payments to develop software",
	element: "PaymentsToDevelopSoftware",
};
const intangibles = {
	name: "Payments to acquire intangible assets",
	element: "PaymentsToAcquireIntangibleAssets",
};

const operatingOfYear: FactRow = {
	...operating,
	...tenK,
	value: "$1,221,942,000",
};
const factsOfYear: readonly FactRow[] = [
	operatingOfYear,
	{ ...property, ...tenK, value: "$101,628,000" },
	{ ...software, ...tenK, value: "$0" },
	{ ...intangibles, ...tenK, value: "$3,101,000" },
];

const asFiled = {
	formula: "Operating cash flow as filed",
	reason: "The filing reports the total, so the value needs no calculation.",
};
const sumOfLines = {
	formula: "Payments for property, plant, and equipment + software",
	reason:
		"The filing reports no total, so its lines add up. Purchased intangible assets and crypto assets do not count.",
};
const fourthQuarter = {
	formula: "Full year − first nine months",
	reason: "Companies file no report for the fourth quarter alone.",
};
const notCapex =
	"It pays for intangible or crypto assets, not for property or equipment.";

const operatingStep = {
	period: YEAR,
	operator: "+",
	value: "$1,221,942,000",
	facts: [{ name: operating.name, operator: "+", value: "$1,221,942,000" }],
} as const;
const capexStep = {
	period: YEAR,
	operator: "+",
	value: "$101,628,000",
	facts: [
		{ name: property.name, operator: "+", value: "$101,628,000" },
		{ name: software.name, operator: "+", value: "$0" },
	],
} as const;
const intangiblesOfYear = {
	name: intangibles.name,
	period: YEAR,
	value: "$3,101,000",
	reason: notCapex,
};

const fiscalYear: ValueFacts = {
	value: "$1,120,314,000",
	facts: factsOfYear,
	parts: [
		{
			name: "Operating cash flow",
			operator: "+",
			value: "$1,221,942,000",
			origin: { rules: [asFiled], steps: [operatingStep], leftOut: [] },
		},
		{
			name: "Capital expenditures",
			operator: "−",
			value: "$101,628,000",
			origin: {
				rules: [sumOfLines],
				steps: [capexStep],
				leftOut: [intangiblesOfYear],
			},
		},
	],
};

const derivedQuarter: ValueFacts = {
	value: "$765,085,000",
	facts: [
		...factsOfYear,
		{ ...operating, ...tenQ, value: "$440,788,000" },
		{ ...property, ...tenQ, value: "$85,559,000" },
	],
	parts: [
		{
			name: "Operating cash flow",
			operator: "+",
			value: "$781,154,000",
			origin: {
				rules: [fourthQuarter, asFiled],
				steps: [
					operatingStep,
					{
						period: NINE_MONTHS,
						operator: "−",
						value: "$440,788,000",
						facts: [
							{ name: operating.name, operator: "+", value: "$440,788,000" },
						],
					},
				],
				leftOut: [],
			},
		},
		{
			name: "Capital expenditures",
			operator: "−",
			value: "$16,069,000",
			origin: {
				rules: [fourthQuarter, sumOfLines],
				steps: [
					capexStep,
					{
						period: NINE_MONTHS,
						operator: "−",
						value: "$85,559,000",
						facts: [
							{ name: property.name, operator: "+", value: "$85,559,000" },
						],
					},
				],
				leftOut: [intangiblesOfYear],
			},
		},
	],
};

const unknownFacts: ValueFacts = {
	value: "$873,537,000",
	facts: [],
	parts: [
		{
			name: "Share repurchases",
			operator: "+",
			value: "$873,537,000",
			origin: null,
		},
	],
};

const oneKnownLine: ValueFacts = {
	...fiscalYear,
	facts: [operatingOfYear],
	parts: [fiscalYear.parts[0], { ...fiscalYear.parts[1], origin: null }],
};

const quarter = {
	facts: derivedQuarter,
	periods: [{ key: "2026-01-31", label: "Q4 FY2026" }],
};

/** The widths of DESIGN.md §8: a phone at 390 px and a desktop at 1280 px. */
const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "phone", isRotated: false } };

/** The view behind one value of a chart, on the free cash flow of Snowflake. */
const meta: Meta<typeof ValueFactsSheet> = {
	title: "Components/Company/ValueFactsSheet",
	component: ValueFactsSheet,
	args: {
		open: true,
		onOpenChange: fn(),
		facts: fiscalYear,
		figures: [
			{ key: "freeCashFlow", label: "Free cash flow" },
			{ key: "shareholderReturns", label: "Repurchases and dividends" },
		],
		figure: "freeCashFlow",
		onFigure: fn(),
		periods: [
			{ key: "2026-01-31", label: "FY2026" },
			{ key: "2025-01-31", label: "FY2025" },
		],
		period: "2026-01-31",
		onPeriod: fn(),
	},
	parameters: { viewport: { options: VIEWPORTS } },
};

export default meta;
type Story = StoryObj<typeof ValueFactsSheet>;

/** Waits until the option `name` of an open select has the focus. */
function focusOf(name: string) {
	return waitFor(() =>
		expect(screen.getByRole("option", { name })).toHaveFocus(),
	);
}

/** Play test: each filed fact links to its filing at the SEC. */
export const FiscalYear: Story = {
	globals: { ...desktop, theme: "light" },
	play: async () => {
		const expectedResult = [tenK.url, tenK.url, tenK.url, tenK.url];

		const facts = await screen.findByRole("region", { name: "Filed facts" });
		const result = within(facts)
			.getAllByRole("link")
			.map((link) => link.getAttribute("href"));

		await expect(result).toEqual(expectedResult);
	},
};

/** A fiscal year at 390 px, in the dark theme. */
export const FiscalYearOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/** Play test: a derived quarter shows the two values that each line comes from. */
export const DerivedQuarter: Story = {
	args: quarter,
	globals: { ...desktop, theme: "dark" },
	play: async () => {
		const expectedResult = [
			`${YEAR}$1,221,942,000`,
			`${NINE_MONTHS}minus $440,788,000`,
		];

		const calculation = await screen.findByRole("region", {
			name: "Our calculation",
		});
		const result = [YEAR, NINE_MONTHS].map((period) =>
			within(calculation)
				.getAllByText(period)[0]
				.parentElement?.textContent?.replace("− ", ""),
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** A derived quarter at 390 px, in the light theme. */
export const DerivedQuarterOnPhone: Story = {
	args: quarter,
	globals: { ...phone, theme: "light" },
};

/** Play test: the keyboard picks another period. */
export const PeriodByKeyboard: Story = {
	args: { onPeriod: fn() },
	globals: { ...desktop, theme: "light" },
	play: async ({ args }) => {
		const expectedResult = "2025-01-31";

		(await screen.findByRole("combobox", { name: "Period" })).focus();
		await userEvent.keyboard("{Enter}");
		await focusOf("FY2026");
		await userEvent.keyboard("{ArrowDown}");
		await focusOf("FY2025");
		await userEvent.keyboard("{Enter}");

		await waitFor(() =>
			expect(args.onPeriod).toHaveBeenCalledWith(expectedResult),
		);
	},
};

/** A value whose filed facts are not known. */
export const UnknownFacts: Story = {
	args: { facts: unknownFacts, figure: "shareholderReturns" },
	globals: { ...desktop, theme: "light" },
};

/** A value with one line whose filed facts are not known, at 390 px. */
export const OneKnownLine: Story = {
	args: { facts: oneKnownLine },
	globals: { ...phone, theme: "dark" },
};

/** A figure without a value in the chosen period. */
export const NoValue: Story = {
	args: { facts: null, figure: "shareholderReturns" },
	globals: { ...desktop, theme: "dark" },
};
