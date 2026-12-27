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
	formula:
		"Payments for property, plant, and equipment + software + equipment to lease to others + mineral rights + other productive assets",
	reason:
		"The filing reports no total, so its lines add up. Purchased intangible assets and crypto assets do not count.",
};
const fourthQuarter = {
	formula: "Full year − first nine months",
	reason: "Companies file no report for the fourth quarter alone.",
};
const noneReported = {
	formula: "None reported",
	reason:
		"The cash flow statement is complete and names no purchase of property and equipment. The capital expenditures of that period are 0.",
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
const intangiblesOfNineMonths = {
	...intangiblesOfYear,
	period: NINE_MONTHS,
	value: "$1,311,000",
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
		{ ...intangibles, ...tenQ, value: "$1,311,000" },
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
				leftOut: [intangiblesOfNineMonths, intangiblesOfYear],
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

/** The view behind one value of a chart or a table, on the free cash flow of Snowflake. */
const meta: Meta<typeof ValueFactsSheet> = {
	title: "Company/ValueFactsSheet",
	component: ValueFactsSheet,
	tags: ["autodocs"],
	args: {
		open: true,
		onOpenChange: fn(),
		status: "loaded",
		onRetry: fn(),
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
	parameters: {
		viewport: { options: VIEWPORTS },
		// Every story mounts open, so each one needs a frame on the docs page.
		docs: { story: { inline: false, iframeHeight: 720 } },
	},
};

export default meta;
type Story = StoryObj<typeof ValueFactsSheet>;

/** Waits until the option `name` of an open select has the focus. */
function focusOf(name: string) {
	return waitFor(() => {
		if (screen.getByRole("option", { name }) !== document.activeElement) {
			throw new Error(`The option ${name} has no focus`);
		}
	});
}

/** Picks the option `next` of the select `label` by keyboard, from the option `current` above it. */
async function pickByKeyboard(label: string, current: string, next: string) {
	(await screen.findByRole("combobox", { name: label })).focus();
	await userEvent.keyboard("{Enter}");
	await focusOf(current);
	await userEvent.keyboard("{ArrowDown}");
	await focusOf(next);
	await userEvent.keyboard("{Enter}");
}

/** A fiscal year on a desktop, in the light theme. */
export const FiscalYear: Story = {
	globals: { ...desktop, theme: "light" },
};

/** A fiscal year at 390 px, in the dark theme. */
export const FiscalYearOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/** While the facts load, the value shows, and placeholders stand in for the facts. */
export const Loading: Story = {
	args: { status: "loading" },
	globals: { ...phone, theme: "light" },
};

/** Play test: after a failed load, "Try again" asks for the facts again. */
export const Failed: Story = {
	args: { status: "failed", onRetry: fn() },
	globals: { ...desktop, theme: "dark" },
	play: async ({ args }) => {
		const expectedResult = 1;

		await userEvent.click(
			await screen.findByRole("button", { name: "Try again" }),
		);

		await expect(args.onRetry).toHaveBeenCalledTimes(expectedResult);
	},
};

/** Play test: each line of a derived quarter subtracts the value of the nine months. */
export const DerivedQuarter: Story = {
	args: quarter,
	globals: { ...desktop, theme: "dark" },
	play: async () => {
		const expectedResult = [
			`${NINE_MONTHS}minus $440,788,000`,
			`${NINE_MONTHS}minus $85,559,000`,
		];

		const calculation = await screen.findByRole("region", {
			name: "Our calculation",
		});
		const result = within(calculation)
			.getAllByText(NINE_MONTHS)
			.map((period) => period.parentElement?.textContent?.replace("− ", ""));

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px in the light theme, each filed fact links to its own filing at the SEC. */
export const DerivedQuarterOnPhone: Story = {
	args: quarter,
	globals: { ...phone, theme: "light" },
	play: async () => {
		const expectedResult = [
			tenK.url,
			tenK.url,
			tenK.url,
			tenK.url,
			tenQ.url,
			tenQ.url,
			tenQ.url,
		];

		const facts = await screen.findByRole("region", { name: "Filed facts" });
		const result = within(facts)
			.getAllByRole("link")
			.map((link) => link.getAttribute("href"));

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the keyboard picks another period. */
export const PeriodByKeyboard: Story = {
	args: { onPeriod: fn() },
	globals: { ...desktop, theme: "light" },
	play: async ({ args }) => {
		const expectedResult = "2025-01-31";

		await pickByKeyboard("Period", "FY2026", "FY2025");

		await waitFor(() =>
			expect(args.onPeriod).toHaveBeenCalledWith(expectedResult),
		);
	},
};

/** Play test: the keyboard picks another figure. */
export const FigureByKeyboard: Story = {
	args: { onFigure: fn() },
	globals: { ...desktop, theme: "dark" },
	play: async ({ args }) => {
		const expectedResult = "shareholderReturns";

		await pickByKeyboard(
			"Figure",
			"Free cash flow",
			"Repurchases and dividends",
		);

		await waitFor(() =>
			expect(args.onFigure).toHaveBeenCalledWith(expectedResult),
		);
	},
};

/** Play test: a value whose filed facts are not known says so. */
export const UnknownFacts: Story = {
	args: { facts: unknownFacts, figure: "shareholderReturns" },
	globals: { ...desktop, theme: "light" },
	play: async () => {
		const expectedResult =
			"Filed factsThe filed facts behind this value are not in our data.";

		const result = (await screen.findByRole("region", { name: "Filed facts" }))
			.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: at 390 px, a line whose filed facts are not known says so. */
export const OneKnownLine: Story = {
	args: { facts: oneKnownLine },
	globals: { ...phone, theme: "dark" },
	play: async () => {
		const expectedResult =
			"Capital expendituresWe do not know which filed facts give this amount.";

		const result = (
			await screen.findByRole("heading", { name: "Capital expenditures" })
		).parentElement?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a line that the filing does not report shows its rule, and no heading for facts. The amounts are made up. */
export const NoneReported: Story = {
	args: {
		facts: {
			value: "$1,221,942,000",
			facts: [operatingOfYear],
			parts: [
				fiscalYear.parts[0],
				{
					name: "Capital expenditures",
					operator: "−",
					value: "$0",
					origin: { rules: [noneReported], steps: [], leftOut: [] },
				},
			],
		},
	},
	globals: { ...phone, theme: "light" },
	play: async () => {
		const expectedResult = `Capital expenditures${noneReported.formula}${noneReported.reason}`;

		const result = (
			await screen.findByRole("heading", { name: "Capital expenditures" })
		).parentElement?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: two facts that differ only in their segment each name it, at 390 px in the dark theme. The amounts are made up. */
export const FactsOfSegments: Story = {
	args: {
		facts: {
			...fiscalYear,
			facts: ["Cloud", "Devices"].map((segment) => ({
				...operatingOfYear,
				covers: `Business segments: ${segment}`,
			})),
		},
	},
	globals: { ...phone, theme: "dark" },
	play: async () => {
		const expectedResult = [
			"Business segments: Cloud",
			"Business segments: Devices",
		];

		const lines = await screen.findAllByText(/^Business segments/);
		const result = lines.map((line) => line.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a filing without a known address shows its name and no link. */
export const FilingWithoutLink: Story = {
	args: {
		facts: { ...fiscalYear, facts: [{ ...operatingOfYear, url: null }] },
	},
	globals: { ...desktop, theme: "light" },
	play: async () => {
		const expectedResult = "SPAN";

		const result = (await screen.findByText(tenK.filing)).tagName;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a step with one subtracted fact shows the sign of the fact. The amounts are made up. */
export const OneSubtractedFact: Story = {
	args: {
		facts: {
			...fiscalYear,
			parts: [
				{
					...fiscalYear.parts[0],
					origin: {
						rules: [asFiled],
						steps: [
							{
								period: YEAR,
								operator: "+",
								value: "−$3,101,000",
								facts: [
									{
										name: intangibles.name,
										operator: "−",
										value: "$3,101,000",
									},
								],
							},
						],
						leftOut: [],
					},
				},
			],
		},
	},
	globals: { ...desktop, theme: "light" },
	play: async () => {
		const expectedResult = `${intangibles.name}minus $3,101,000`;

		const calculation = await screen.findByRole("region", {
			name: "Our calculation",
		});
		const result = within(calculation)
			.getByText(intangibles.name)
			.parentElement?.textContent?.replace("− ", "");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a growth without the year before names the gap under its result. The amounts are made up. */
export const GrowthWithoutYearBefore: Story = {
	args: {
		figures: [{ key: "revenueGrowth", label: "Revenue growth" }],
		figure: "revenueGrowth",
		facts: {
			value: "25.0%",
			facts: [],
			parts: [
				{
					name: "Revenue, FY2026",
					operator: "+",
					value: "$4,683,946,000",
					origin: null,
				},
			],
			notes: ["Our data has no value for the year before."],
		},
	},
	globals: { ...phone, theme: "dark" },
	play: async () => {
		const expectedResult = "Our data has no value for the year before.";

		const calculation = await screen.findByRole("region", {
			name: "Our calculation",
		});
		const result = within(calculation).getByText(
			/no value for the year/,
		).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a return explains the net income and each line of its average, also a line without known facts. The amounts are made up. */
export const ReturnOverAnAverage: Story = {
	args: {
		figures: [
			{ key: "returnOnTangibleEquity", label: "Return on tangible equity" },
		],
		figure: "returnOnTangibleEquity",
		facts: {
			value: "20.0%",
			facts: [
				{
					name: "Net income loss",
					element: "NetIncomeLoss",
					...tenK,
					value: "$30",
				},
			],
			lines: [
				{ name: "Net income", operator: "+", value: "$30" },
				{
					name: "Average tangible equity, ($100 + $200) ÷ 2",
					operator: "÷",
					value: "$150",
				},
			],
			notes: [
				"FY2025: equity $120 − goodwill $20 = $100.",
				"FY2026: equity $220 − goodwill $20 = $200.",
			],
			parts: [
				{
					name: "Net income",
					value: "$30",
					origin: { rules: [asFiled], steps: [], leftOut: [] },
				},
				{
					name: "Equity, FY2025",
					value: "$120",
					origin: { rules: [asFiled], steps: [], leftOut: [] },
				},
				{ name: "Goodwill, FY2025", value: "$20", origin: null },
				{
					name: "Equity, FY2026",
					value: "$220",
					origin: { rules: [asFiled], steps: [], leftOut: [] },
				},
				{ name: "Goodwill, FY2026", value: "$20", origin: null },
			].map((part) => ({ ...part, operator: "+" as const })),
		},
	},
	globals: { ...phone, theme: "dark" },
	play: async () => {
		const expectedResult = [
			"Net income",
			"Equity, FY2025",
			"Goodwill, FY2025",
			"Equity, FY2026",
			"Goodwill, FY2026",
		];

		const calculation = await screen.findByRole("region", {
			name: "Our calculation",
		});
		const result = within(calculation)
			.getAllByRole("heading", { level: 4 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a subtracted amount below zero stands in parentheses. The amounts are made up. */
export const SubtractedLoss: Story = {
	args: {
		figures: [{ key: "other", label: "Working capital and other" }],
		figure: "other",
		facts: {
			value: "$50",
			facts: [],
			parts: [
				{
					name: "Operating cash flow",
					operator: "+",
					value: "$20",
					origin: null,
				},
				{ name: "Net income", operator: "−", value: "−$30", origin: null },
			],
		},
	},
	play: async () => {
		const expectedResult = "− minus (−$30)";

		const name = await screen.findByText("Net income");
		const result = name.nextElementSibling?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** A figure without a value in the chosen period. */
export const NoValue: Story = {
	args: { facts: null, figure: "shareholderReturns" },
	globals: { ...desktop, theme: "dark" },
};
