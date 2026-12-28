import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	expect,
	fireEvent,
	screen,
	userEvent,
	waitFor,
	within,
} from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { pointerAtMiddle } from "../../../test/pointerAtMiddle";
import { savedImage } from "../../../test/savedImage";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { appleDebtOrigins } from "../../../test/fixtures/company/debt-origins";
import {
	berkshireShares,
	filedSharesCompanyFile,
	jpmorganShares,
} from "../../../test/fixtures/company/filed-shares-company-file";
import { oneFilingOriginSource } from "../../../test/fixtures/company/segment-origins";
import {
	exampleShareClasses,
	shareClassesCompanyFile,
	sixShareClasses,
} from "../../../test/fixtures/company/share-classes-company-file";
import { classShareOrigins } from "../../../test/fixtures/company/share-origins";
import { CapitalStructurePanel } from "./CapitalStructurePanel";
import { capitalRatios } from "./capitalRatios";
import { COST_OF_DEBT_TEXT, noLadderLine } from "./capitalStructureCards";

/** The columns of the ladder, nearest first. */
const LADDER_LABELS = [
	"FY2027",
	"FY2028",
	"FY2029",
	"FY2030",
	"FY2031",
	"Later",
];

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
/** Apple without its total liabilities, so card 5.3 opens their parts with a button. */
const withoutLiabilities: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "Liabilities"
					? apple.financials.annual.periods.map(() => null)
					: apple.financials.annual.line(concept),
		},
	},
};
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);
/** A made-up company with three share classes, one of them without a count on one date. */
const threeClasses = parseCompanyFile(shareClassesCompanyFile());
/** The same company with six classes, so card 5.6 folds the fifth and the sixth. */
const sixClasses = parseCompanyFile(shareClassesCompanyFile(sixShareClasses()));
/** The same company with Class A only. */
const oneClass = parseCompanyFile(
	shareClassesCompanyFile(exampleShareClasses().slice(0, 1)),
);

/** A made-up company with the filed share counts of Berkshire Hathaway. */
const berkshire = parseCompanyFile(filedSharesCompanyFile(berkshireShares));
/** The same company, which also has three share classes in `shares`. */
const countsAndClasses = parseCompanyFile({
	...filedSharesCompanyFile(berkshireShares),
	shares: shareClassesCompanyFile().shares,
});
/** A made-up company with the filed share counts of JPMorgan Chase. */
const jpmorgan = parseCompanyFile(filedSharesCompanyFile(jpmorganShares));
/** A made-up company with a zero and a small count in one row, and a split in 2025. */
const smallCounts = parseCompanyFile(
	filedSharesCompanyFile(
		[
			["SharesOutstanding", null, [900, 890, 880, 870, 860, 8500]],
			["SharesBoughtBack", null, [90000, 80000, 70000, 0, 60000, 600]],
		],
		[{ filed: "2025-08-01", ratio: 10 }],
	),
);
/** A made-up company whose only class ends in FY2022, and which still files treasury shares. */
const endedClass = parseCompanyFile(
	filedSharesCompanyFile([
		["SharesOutstanding", "Class A", [5, 5, 5, null, null, null]],
		["TreasurySharesHeld", null, [1, 1, 1, 1, 1, 1]],
	]),
);
/** A made-up company with no count after FY2022. */
const endedCounts = parseCompanyFile(
	filedSharesCompanyFile([
		["SharesOutstanding", "Class A", [null, 5, 6, null, null, null]],
	]),
);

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

/**
 * Capital structure on the gold company files. A strip of six ratios opens
 * the tab. Apple tags every bucket of the ladder. NVIDIA tags none, so card
 * 5.1 shows one line. A made-up company with three share classes shows card
 * 5.6. These companies show in both themes at 1280 px and at
 * 390 px. Berkshire Hathaway and JPMorgan Chase show the filed share counts. Cards 5.2 and 5.3 open the parts of a side on a click.
 */
const meta: Meta<typeof CapitalStructurePanel> = {
	title: "Pages/CompanyPage/CapitalStructurePanel",
	component: CapitalStructurePanel,
	tags: ["autodocs"],
	args: {
		tab: COMPANY_TABS.find(({ key }) => key === "capitalStructure"),
		file: apple,
		period: "annual",
	},
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<CompanySourceProvider>
				<div className="p-4">
					<Story />
				</div>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof CapitalStructurePanel>;

/** Waits for the view of the filed facts, and returns its title and its value. */
async function openFacts() {
	const dialog = await screen.findByRole("dialog");
	return [
		within(dialog).getByRole("heading", { level: 2 }).textContent,
		dialog.querySelector('[aria-live="polite"]')?.textContent,
	];
}

/** Play test: Apple at 1280 px, in the light theme. The card titles are those of DESIGN.md §8. */
export const Apple: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"5.1 Debt Maturity Ladder",
			"5.2 Liabilities and Equity",
			"5.3 Liabilities and Equity in One Year",
			"5.4 Cost of Debt",
			"5.5 Interest Coverage",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The value of each ratio in the strip of `canvasElement`, in order. */
function ratioValues(canvasElement: HTMLElement) {
	const strip = within(canvasElement).getByRole("region", { name: "Ratios" });
	return within(strip)
		.getAllByRole("term")
		.map((term) => term.nextElementSibling?.textContent);
}

/**
 * Play test: Apple's six ratios at 1280 px. Apple's latest fiscal year has
 * no interest expense, so interest coverage reads a dash.
 */
export const AppleRatios: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"0.70×",
			"72.3%",
			"$21.4B",
			"—",
			"1.02",
			"0.57 yrs",
		];

		const result = ratioValues(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px. The year switch opens on the latest fiscal year. */
export const AppleYearSwitchOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const years = within(
			within(canvasElement).getByRole("group", { name: "Fiscal year" }),
		);

		const expectedResult = ["FY2026"];

		const result = years
			.getAllByRole("button", { pressed: true })
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px. The five years of the switch fit the width of the panel. */
export const AppleYearSwitchFitsOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const group = within(canvasElement).getByRole("group", {
			name: "Fiscal year",
		});

		const expectedResult = true;

		const result =
			group.getBoundingClientRect().right <=
			canvasElement.getBoundingClientRect().right;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px. A second press on the pressed "FY2026" keeps it pressed, so one year is always pressed. */
export const AppleYearSwitchKeepsOnePressed: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const years = within(
			within(canvasElement).getByRole("group", { name: "Fiscal year" }),
		);

		const expectedResult = ["FY2026"];

		await userEvent.click(years.getByRole("button", { name: "FY2026" }));
		const result = years
			.getAllByRole("button", { pressed: true })
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. "FY2023" in the year switch moves the ratios to FY2023, when Apple still tagged its interest expense. */
export const AppleYearSwitchRatios: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const years = within(
			within(canvasElement).getByRole("group", { name: "Fiscal year" }),
		);
		const fy2023 = apple.financials.annual.periods.findIndex(
			({ label }) => label === "FY2023",
		);

		const expectedResult = capitalRatios(apple, fy2023).map(
			({ value }) => value,
		);

		await userEvent.click(years.getByRole("button", { name: "FY2023" }));
		const result = ratioValues(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px, in the dark theme. "FY2024" in the year switch moves the ladder of card 5.1 to the end of FY2024. */
export const AppleYearSwitchLadder: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const years = within(
			within(canvasElement).getByRole("group", { name: "Fiscal year" }),
		);
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = "FY2024 · 2024-09-28 · USD";

		await userEvent.click(years.getByRole("button", { name: "FY2024" }));
		const result = card.querySelector(
			"[data-slot=card-description]",
		)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Apple's ratios at 390 px, in the dark theme: two columns. */
export const AppleRatiosOnPhoneDark: Story = {
	...AppleRatios,
	globals: { ...phone, theme: "dark" },
};

/** Play test: NVIDIA holds more cash than debt, so its net debt reads as net cash. */
export const NvidiaNetCash: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "Net cash $2.1B";

		const result = ratioValues(canvasElement)[2];

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the dark theme. "Data" lists the buckets of
 * the ladder nearest first, as the chart draws them.
 */
export const AppleDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = LADDER_LABELS;

		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const result = within(card)
			.getAllByRole("columnheader")
			.slice(1)
			.map((header) => header.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px, in the light theme. The axis prints all six columns of the ladder, in their short form. */
export const AppleOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = ["FY27", "FY28", "FY29", "FY30", "FY31", "Later"];

		const result = await waitFor(() => {
			const labels = [
				...card.querySelectorAll(".recharts-xAxis-tick-labels text"),
			].map((label) => label.textContent ?? "");
			if (labels.at(-1) !== "Later") {
				throw new Error("The axis does not end on Later");
			}
			return labels;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Moves a mouse pointer to the middle of the bar of `card` that `selector` finds, once the bar draws. */
async function hoverBar(card: HTMLElement, selector: string): Promise<void> {
	const bar = await waitFor(() => {
		const mark = card.querySelector(selector);
		if (!mark)
			throw new Error(
				`[MissingBar] The bar has not drawn, Reason: '${selector}'`,
			);
		return mark;
	});
	pointerAtMiddle(bar);
}

/** Play test: Apple at 1280 px. The tooltip of the "Later" bar names the debt due after the five years, from Sep 2031. */
export const AppleLaterTooltip: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});
		const expectedResult = "Later · After Sep 2031";

		await hoverBar(card, '[data-period="5"][data-series="0"]');
		const result = await waitFor(() => {
			const footer = card.querySelector(
				"[data-slot=period-tooltip] > div:last-child",
			);
			if (!footer?.textContent) throw new Error("The tooltip has not shown");
			return footer.textContent;
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px. Above the ladder, the four figures sum the debt
 * due within one, three and five years, and name the cash.
 */
export const AppleLadderFigures: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = ["$10.0B", "$24.5B", "$33.2B", "$56.7B"];

		const result = within(card)
			.getAllByRole("definition")
			.filter((cell) => cell.textContent?.startsWith("$"))
			.map((cell) => cell.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. The dashed line of the ladder names the cash and its date. */
export const AppleLadderCashLine: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = "Cash $56.7B at 2026-09-26";

		const result = await waitFor(() => within(card).getByText(expectedResult));

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** Apple's ladder figures at 390 px, in the dark theme. */
export const AppleLadderFiguresOnPhoneDark: Story = {
	...AppleLadderFigures,
	globals: { ...phone, theme: "dark" },
};

/** Apple at 390 px, in the dark theme. */
export const AppleOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/** The names in the legend of a card. */
function legendNames(card: HTMLElement): string[] {
	return [...card.querySelectorAll("[data-slot=series-legend] li")].map(
		(entry) => entry.textContent ?? "",
	);
}

/** Play test: Apple at 1280 px. A click on a bar of liabilities in card 5.2 opens their parts. */
export const AppleLiabilityParts: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.2 Liabilities and Equity",
		});
		const bar = await waitFor(() => {
			const mark = card.querySelector(
				`[data-period="${apple.financials.annual.periods.length - 1}"][data-series="0"]`,
			);
			if (!mark) {
				throw new Error(
					"The liabilities bar of the latest fiscal year has not drawn",
				);
			}
			return mark;
		});

		const expectedResult = [
			"Accounts payable",
			"Debt due within a year",
			"Other current liabilities",
			"Long-term debt",
			"Other non-current liabilities",
		];

		// A click from `userEvent` carries no coordinates, and the chart picks a bar by them.
		pointerAtMiddle(bar, "click");
		const result = await waitFor(() => {
			const names = legendNames(card);
			if (names.length !== 5) throw new Error("The parts have not drawn");
			return names;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Moves the pointer to the middle of the bar of `series` in the latest fiscal
 * year of card 5.2 at `level`, and returns whether the plot shows the hand
 * cursor once the chart picks the bar.
 */
async function showsHandCursorOnBar(
	canvasElement: HTMLElement,
	level: string,
	series: number,
): Promise<boolean> {
	const card = within(canvasElement).getByRole("region", {
		name: "5.2 Liabilities and Equity",
	});
	const button = [
		...card.querySelectorAll<HTMLElement>("[data-slot=toggle-group-item]"),
	].find((item) => item.textContent === level);
	if (!button) throw new Error(`Card 5.2 has no ${level} switch`);
	await userEvent.click(button);
	const latest = apple.financials.annual.periods.length - 1;
	await hoverBar(
		card,
		`[data-period="${latest}"][data-series="${series}"][data-mark="positive"]`,
	);
	return waitFor(() => {
		// The tooltip shows that the chart picked the bar before the cursor is read.
		const plot = card.querySelector(
			"[data-slot=period-tooltip]",
		)?.parentElement;
		if (!plot) throw new Error("The chart has not picked the bar");
		// The cursor that shows, not the class, so a style inside the chart that overrides the class fails the test.
		const wrapper = plot.querySelector(".recharts-wrapper");
		return wrapper !== null && getComputedStyle(wrapper).cursor === "pointer";
	});
}

/** Play test: Apple at 1280 px. A bar of the liabilities at the total opens their parts, so it shows the hand cursor. */
export const AppleTotalBarsOpen: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const result = await showsHandCursorOnBar(canvasElement, "Total", 0);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px. The chart of card 5.2 at the total level names itself "Liabilities and Equity". */
export const AppleTotalChartName: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.2 Liabilities and Equity",
		});
		const surface = await waitFor(() => {
			const element = card.querySelector(".recharts-surface");
			if (!element) throw new Error("The chart of card 5.2 has not drawn");
			return element;
		});

		const expectedResult = "Liabilities and Equity";

		const result = surface.getAttribute("aria-label");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px. A bar of a part of the liabilities opens nothing, so it shows no hand cursor. */
export const AppleLiabilityBarsOpenNothing: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = false;

		const result = await showsHandCursorOnBar(canvasElement, "Liabilities", 4);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px, in the dark theme. "FY2024" in the year switch moves the ring of card 5.3 and its caption to FY2024. */
export const AppleRingYear: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const years = within(
			within(canvasElement).getByRole("group", { name: "Fiscal year" }),
		);
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});

		const expectedResult = {
			caption: "FY2024 · 2024-09-28 · USD",
			whole: "$365.0B",
		};

		await userEvent.click(years.getByRole("button", { name: "FY2024" }));
		const result = {
			caption: within(card).queryByText(/^FY2024 ·/)?.textContent,
			whole: card.querySelector("[data-slot=parts-donut] p")?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. "FY2023" in the year switch draws a band behind FY2023 in cards 5.2, 5.4 and 5.5, and in no other year. */
export const AppleYearSwitchBands: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const years = within(
			within(canvasElement).getByRole("group", { name: "Fiscal year" }),
		);
		const fy2023 = apple.financials.annual.periods.find(
			({ label }) => label === "FY2023",
		)?.endsOn;
		const cards = [
			"5.2 Liabilities and Equity",
			"5.4 Cost of Debt",
			"5.5 Interest Coverage",
		].map((name) => within(canvasElement).getByRole("region", { name }));

		const expectedResult = cards.map(() => [fy2023]);

		await userEvent.click(years.getByRole("button", { name: "FY2023" }));
		const result = await waitFor(() => {
			const bands = cards.map((card) =>
				[...card.querySelectorAll<HTMLElement>("[data-part=pinned]")].map(
					(band) => band.dataset.end,
				),
			);
			if (bands.some((band) => band.length === 0))
				throw new Error("no band yet");
			return bands;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px. The "Equity" entry of the legend of card 5.3 opens the parts of equity next to the liabilities. */
export const AppleRingEquityOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});

		const expectedResult = [
			"Liabilities",
			"Paid-in capital and other",
			"Retained earnings",
			"Accumulated other comprehensive income",
		];

		const ring = card.querySelector<HTMLElement>("[data-slot=parts-donut]");
		if (!ring) throw new Error("Card 5.3 draws no ring");

		await userEvent.click(
			within(ring).getByRole("button", { name: /^Equity/ }),
		);
		const result = [...ring.querySelectorAll("li [data-part=name]")].map(
			(name) => name.textContent,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** The names in the legend of the ring of card 5.3. */
function ringNames(card: HTMLElement): (string | null)[] {
	return [
		...card.querySelectorAll("[data-slot=parts-donut] li [data-part=name]"),
	].map((name) => name.textContent);
}

/** The ring of card 5.3. */
function ringCard(canvasElement: HTMLElement): HTMLElement {
	const card = within(canvasElement).getByRole("region", {
		name: "5.3 Liabilities and Equity in One Year",
	});
	const ring = card.querySelector<HTMLElement>("[data-slot=parts-donut]");
	if (!ring) throw new Error("Card 5.3 draws no ring");
	return ring;
}

/** Clicks the legend entry of card 5.3 whose name starts with `name`. */
async function clickEntry(canvasElement: HTMLElement, name: string) {
	await userEvent.click(
		within(ringCard(canvasElement)).getByRole("button", {
			name: new RegExp(`^${name}`),
		}),
	);
}

/** Play test: Apple at 1280 px. The "Liabilities" and then the "Equity" entry of card 5.3 open both sides at once. */
export const AppleRingBothSides: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});

		const expectedResult = [
			"Accounts payable",
			"Debt due within a year",
			"Other current liabilities",
			"Long-term debt",
			"Other non-current liabilities",
			"Paid-in capital and other",
			"Retained earnings",
			"Accumulated other comprehensive income",
		];

		await clickEntry(canvasElement, "Liabilities");
		await clickEntry(canvasElement, "Equity");
		const result = ringNames(card);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. Card 5.3 shows a chip for each open side, in the order of the ring. */
export const AppleRingChips: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});

		const expectedResult = ["Close Liabilities", "Close Equity"];

		await clickEntry(canvasElement, "Equity");
		await clickEntry(canvasElement, "Liabilities");
		const result = within(
			within(card).getByRole("list", { name: "Open sides" }),
		)
			.getAllByRole("button")
			.map((button) => button.getAttribute("aria-label"));

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. The share of "Accounts payable" in card 5.3 stays the same when the equity opens too. */
export const AppleRingShareStays: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});
		await clickEntry(canvasElement, "Liabilities");

		const expectedResult = ringShare(card, "Accounts payable");
		if (!expectedResult?.endsWith("%"))
			throw new Error("Card 5.3 shows no share of Accounts payable");

		await clickEntry(canvasElement, "Equity");
		const result = ringShare(card, "Accounts payable");

		await expect(result).toBe(expectedResult);
	},
};

/** The share in the legend of the ring of card 5.3 beside the part of the given name. */
function ringShare(card: HTMLElement, name: string): string | null | undefined {
	const row = [...card.querySelectorAll("[data-slot=parts-donut] li")].find(
		(entry) => entry.querySelector("[data-part=name]")?.textContent === name,
	);
	return row?.querySelector("[data-part=share]")?.textContent;
}

/** Play test: Apple at 1280 px. The × of the "Liabilities" chip of card 5.3 closes the liabilities and keeps the equity open. */
export const AppleRingChipCloses: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});

		const expectedResult = [
			"Liabilities",
			"Paid-in capital and other",
			"Retained earnings",
			"Accumulated other comprehensive income",
		];

		await clickEntry(canvasElement, "Liabilities");
		await clickEntry(canvasElement, "Equity");
		await userEvent.click(
			within(card).getByRole("button", { name: "Close Liabilities" }),
		);
		const result = ringNames(card);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px. Enter on the × of the "Liabilities" chip of
 * card 5.3 moves focus to the × of the "Equity" chip, so the keyboard keeps
 * its place.
 */
export const AppleRingChipKeepsFocus: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});
		await clickEntry(canvasElement, "Liabilities");
		await clickEntry(canvasElement, "Equity");
		within(card).getByRole("button", { name: "Close Liabilities" }).focus();

		const expectedResult = "Close Equity";

		await userEvent.keyboard("{Enter}");
		const result = document.activeElement?.getAttribute("aria-label");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px. A click on "Long-term debt" in card 5.3 keeps it in the hole after the pointer leaves the ring. */
export const AppleRingPin: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		await clickEntry(canvasElement, "Liabilities");
		const row = within(ringCard(canvasElement)).getByRole("button", {
			name: /^Long-term debt/,
		});

		const expectedResult = "Long-term debt";

		await userEvent.click(row);
		await userEvent.unhover(row);
		row.blur();
		const result = ringCard(canvasElement).querySelector(
			"[data-slot=donut-hole] span",
		)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px. "Accounts payable" in the liabilities and "Retained earnings" in the equity stay pinned together, and the hole names their count. */
export const AppleRingTwoPins: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "2 parts";

		await clickEntry(canvasElement, "Liabilities");
		await clickEntry(canvasElement, "Accounts payable");
		await clickEntry(canvasElement, "Equity");
		const retained = within(ringCard(canvasElement)).getByRole("button", {
			name: /^Retained earnings/,
		});
		await userEvent.click(retained);
		await userEvent.unhover(retained);
		retained.blur();
		const result = ringCard(canvasElement).querySelector(
			"[data-slot=donut-hole] span",
		)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 390 px. The "?" of card 5.4 opens what the cost of debt counts. */
export const AppleCostOfDebtHelp: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.4 Cost of Debt",
		});

		const expectedResult = COST_OF_DEBT_TEXT;

		const help = within(card).getByRole("button", {
			name: "What Cost of Debt shows",
		});
		await userEvent.click(help);
		const panel = document.getElementById(
			help.getAttribute("aria-controls") ?? "",
		);
		const result = panel?.querySelector(
			":scope > div:not([inert])",
		)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Apple at 1280 px. Card 5.5 draws the operating income and the free cash flow over the interest. */
export const AppleCoverageSeries: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.5 Interest Coverage",
		});
		const names = [
			"Operating income over interest",
			"Free cash flow over interest",
		];

		const expectedResult = names;

		const result = names.filter(
			(name) => within(card).queryAllByText(name).length > 0,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. "Facts" of card 5.4 opens the cost of debt of the chosen fiscal year. */
export const AppleCostOfDebtFacts: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const card = canvas.getByRole("region", { name: "5.4 Cost of Debt" });

		const expectedResult = ["Interest over average debt, FY2022", "2.6%"];

		await userEvent.click(canvas.getByRole("button", { name: "FY2022" }));
		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px, in the dark theme. A tap on a bar of card 5.5 opens its multiple. */
export const AppleCoverageFactsOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.5 Interest Coverage",
		});

		const expectedResult = ["Free cash flow over interest, FY2023", "25.3×"];

		const bar = await waitFor(() => {
			const { periods } = apple.financials.annual;
			const at = periods.findIndex(({ label }) => label === "FY2023");
			const mark = card.querySelector(
				`[data-mark][data-series="1"][data-period="${at}"]`,
			);
			if (!mark) throw new Error("The bar has not drawn yet");
			return mark;
		});
		pointerAtMiddle(bar, "click");
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. "Facts" of card 5.1 opens the nearest bucket at the chosen fiscal year. */
export const AppleLadderFacts: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const card = canvas.getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = [
			"Debt due in FY2025, end of FY2024",
			"$10,930,000,000",
		];

		await userEvent.click(canvas.getByRole("button", { name: "FY2024" }));
		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 390 px, in the dark theme. A tap on the last bar of card 5.1 opens the debt due after five years. */
export const AppleLadderBarOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = [
			"Debt due after FY2031, end of FY2026",
			"$45,506,000,000",
		];

		const bar = await waitFor(() => {
			const mark = card.querySelector('[data-mark][data-period="5"]');
			if (!mark) throw new Error("The bar has not drawn yet");
			return mark;
		});
		pointerAtMiddle(bar, "click");
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px, in the dark theme. The view of card 5.1 links the filed fact of a bucket to its filing. */
export const AppleLadderFiledFact: Story = {
	globals: { ...desktop, theme: "dark" },
	decorators: [
		(Story) => (
			<CompanySourceProvider
				origins={{ origins: async () => appleDebtOrigins() }}
			>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult =
			"https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm";

		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const dialog = await screen.findByRole("dialog");
		const link = await within(dialog).findByRole("link");
		const result = link.getAttribute("href");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: NVIDIA at 1280 px, in the light theme. Card 5.1 says that the file holds no ladder. */
export const NoLadder: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.1 Debt Maturity Ladder",
		});

		const expectedResult = noLadderLine(nvidia);

		const result = card.querySelector("[data-slot=card-content]")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** NVIDIA at 1280 px, in the dark theme. */
export const NoLadderDark: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "dark" },
};

/** NVIDIA at 390 px, in the light theme. */
export const NoLadderOnPhone: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "light" },
};

/** NVIDIA at 390 px, in the dark theme. */
export const NoLadderOnPhoneDark: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "dark" },
};

/** Play test: a made-up company with three share classes at 1280 px. Card 5.6 stacks the classes under their names in the file. */
export const ShareClasses: Story = {
	args: { file: threeClasses },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Share Classes",
		});

		const expectedResult = ["Class A", "Class B", "Common Class C"];

		const result = legendNames(card);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the company with three share classes at 1280 px. Card 5.6 draws a band behind the date that ends the chosen fiscal year. */
export const ShareClassesBand: Story = {
	args: { file: threeClasses },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Share Classes",
		});

		const expectedResult = ["2026-01-25"];

		const result = await waitFor(() => {
			const bands = [
				...card.querySelectorAll<HTMLElement>("[data-part=pinned]"),
			].map((band) => band.dataset.end);
			if (bands.length === 0) throw new Error("no band yet");
			return bands;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the company with three share classes at 1280 px. Card 5.6 gives the share of each class at the chosen fiscal year end. */
export const ShareClassesFigures: Story = {
	args: { file: threeClasses },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Share Classes",
		});

		const expectedResult = [
			"61.2% at FY2026",
			"28.6% at FY2026",
			"10.2% at FY2026",
		];

		const result = within(card)
			.getAllByText(/% at FY/)
			.map((note) => note.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Meta at 1280 px. Card 5.6 gives a figure for class A and class B at the latest fiscal year end. */
export const MetaShareClasses: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Share Classes",
		});

		const expectedResult = 2;

		const result = card.querySelectorAll("dl > div").length;

		await expect(result).toBe(expectedResult);
	},
};

/** The company with three share classes at 390 px, in the light theme. */
export const ShareClassesOnPhone: Story = {
	args: { file: threeClasses },
	globals: { ...phone, theme: "light" },
};

/** The company with three share classes at 390 px, in the dark theme. */
export const ShareClassesOnPhoneDark: Story = {
	args: { file: threeClasses },
	globals: { ...phone, theme: "dark" },
};

/** Play test: a made-up company with six share classes at 1280 px. Card 5.6 folds the fifth and later classes into "Other classes". */
export const ShareClassesFolded: Story = {
	args: { file: sixClasses },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Share Classes",
		});

		const expectedResult = [
			"Class A",
			"Class B",
			"Class C",
			"Class D",
			"Other classes",
		];

		const result = legendNames(card);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the company with six share classes at 1280 px. The five figures of card 5.6 sit in one row. */
export const ShareClassesFoldedFigures: Story = {
	args: { file: sixClasses },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Share Classes",
		});
		const figures = card.querySelector("dl");
		if (!figures) throw new Error("Card 5.6 draws no figures");

		const expectedResult = 5;

		const result = getComputedStyle(figures)
			.gridTemplateColumns.split(" ")
			.filter(Boolean).length;

		await expect(result).toBe(expectedResult);
	},
};

/** The company with six share classes at 390 px, in the dark theme. */
export const ShareClassesFoldedOnPhoneDark: Story = {
	args: { file: sixClasses },
	globals: { ...phone, theme: "dark" },
};

/** Play test: a made-up company with one share class at 1280 px. The tab shows no card 5.6. */
export const OneShareClass: Story = {
	args: { file: oneClass },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("region", {
			name: "5.6 Share Classes",
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Returns card 5.6 of the filed share counts. */
function filedSharesRegion(canvasElement: HTMLElement) {
	return within(
		within(canvasElement).getByRole("region", {
			name: "5.6 Shares by Kind and Class",
		}),
	);
}

/** Play test: the counts of Berkshire Hathaway at 1280 px. Card 5.6 groups them by kind, and no preferred group shows. */
export const FiledSharesOfThreeClasses: Story = {
	args: { file: berkshire },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Common shares outstanding",
			"Held by the company treasury shares",
			"Bought back in the year ",
		];

		const result = filedSharesRegion(canvasElement)
			.getAllByRole("heading", { level: 3 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The counts of Berkshire Hathaway at 390 px, in the dark theme. The bars take their own line. */
export const FiledSharesOnPhoneDark: Story = {
	args: { file: berkshire },
	globals: { ...phone, theme: "dark" },
};

const classBFacts = {
	origins: async () => classShareOrigins("Class B", "2023-12-31"),
};

/** Play test: at 390 px in the dark theme, "Facts" of card 5.6 opens the first row at the chosen fiscal year. */
export const FactsOfTheFiledSharesOnPhoneDark: Story = {
	args: { file: berkshire },
	globals: { ...phone, theme: "dark" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={classBFacts}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const card = filedSharesRegion(canvasElement);

		const expectedResult = [
			"Common shares: Class B, FY2023",
			"1,310,561,508",
			"Statement class of stock: Class B",
		];

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "FY2023" }),
		);
		await userEvent.click(card.getByRole("button", { name: "Facts" }));
		const dialog = await screen.findByRole("dialog");
		const result = [
			within(dialog).getByRole("heading", { level: 2 }).textContent,
			dialog.querySelector('[aria-live="polite"]')?.textContent,
			(await within(dialog).findByText(/^Statement class/)).textContent,
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a click on a bar of the shares bought back opens the count of that row and year, at 1280 px. */
export const FactsOfABuybackBar: Story = {
	args: { file: berkshire },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const bought = within(
			filedSharesRegion(canvasElement).getByRole("region", {
				name: /Bought back/,
			}),
		);

		const expectedResult = [
			"Bought back in the year: Class A, FY2021",
			"14,196",
		];

		await userEvent.click(bought.getByText("FY2021: 14,196"));
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the first row has no count at the chosen fiscal year, so "Facts" of card 5.6 opens the next row that has one, at 1280 px. */
export const FactsOfALaterRow: Story = {
	args: { file: endedClass },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Held by the company: All treasury shares, FY2025",
			"1",
		];

		await userEvent.click(
			filedSharesRegion(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: no row has a count at the chosen fiscal year, so "Facts" of card 5.6 opens the latest count of the first row, at 1280 px. */
export const FactsOfAnEarlierYear: Story = {
	args: { file: endedCounts },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["Common shares: Class A, FY2022", "6"];

		await userEvent.click(
			filedSharesRegion(canvasElement).getByRole("button", { name: "Facts" }),
		);
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the counts of JPMorgan Chase at 1280 px. "Show 19 more" opens the other preferred series. */
export const FiledSharesShowsMore: Story = {
	args: { file: jpmorgan },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = filedSharesRegion(canvasElement);
		const preferred = within(
			card.getByRole("region", { name: /Preferred shares/ }),
		);

		const expectedResult = true;

		await userEvent.click(
			preferred.getByRole("button", { name: "Show 19 more" }),
		);
		const result = preferred.getByText("Series AA").checkVisibility();

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the counts of Berkshire Hathaway at 1280 px. The tooltip of the last Class A bar gives the exact count. */
export const FiledSharesTooltip: Story = {
	args: { file: berkshire },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = filedSharesRegion(canvasElement);
		const [year] = card.getAllByText("FY2025: 515,835");

		const expectedResult = "515,835";

		await userEvent.hover(year.closest("li") ?? year);
		const result = await waitFor(
			() =>
				canvasElement.querySelector("[data-slot=period-tooltip] dd")
					?.textContent,
		);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the counts of Berkshire Hathaway at 1280 px. The Escape that hides the tooltip does nothing else on the page, such as leave feedback mode. */
export const FiledSharesEscape: Story = {
	args: { file: berkshire },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const [year] =
			filedSharesRegion(canvasElement).getAllByText("FY2025: 515,835");
		await userEvent.hover(year.closest("li") ?? year);

		const expectedResult = { hides: true, hidesAgain: false };

		const result = {
			hides: !fireEvent.keyDown(year, { key: "Escape" }),
			hidesAgain: !fireEvent.keyDown(year, { key: "Escape" }),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the counts of Berkshire Hathaway at 1280 px. A press on "FY2022" moves the values of card 5.6 to that year. */
export const FiledSharesYearSwitch: Story = {
	args: { file: berkshire },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "FY2022" }),
		);
		const result = filedSharesRegion(canvasElement)
			.getByText("+0.9% on FY2021")
			.checkVisibility();

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a zero and a small count in one row at 1280 px. The small count draws taller than the zero. */
export const FiledSharesOfSmallCounts: Story = {
	args: { file: smallCounts },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const group = within(
			filedSharesRegion(canvasElement).getByRole("region", {
				name: /Bought back/,
			}),
		);
		const heightAt = (text: string) =>
			group
				.getByText(text)
				.closest("li")
				?.querySelector<HTMLElement>("[data-slot=filed-share-bar]")
				?.offsetHeight;

		const expectedResult = [1, 3];

		const result = [heightAt("FY2023: 0"), heightAt("FY2025: 600")];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a small count and a split at 1280 px. One line under card 5.6 names each. */
export const FiledSharesNotes: Story = {
	args: { file: smallCounts },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Click or tap a bar to see the filed facts behind its value.",
			"Small parts draw taller than their value.",
			"Counts filed before 1 Aug 2025 are on the basis before the 10-for-1 split.",
		];

		const result = Array.from(
			within(canvasElement)
				.getByRole("region", { name: "5.6 Shares by Kind and Class" })
				.querySelectorAll("[data-slot=chart-note]"),
			(note) => note.textContent,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: "Data" at 1280 px. The table has no bars, so only the note on the split stays. */
export const FiledSharesNotesInData: Story = {
	args: { file: smallCounts },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.6 Shares by Kind and Class",
		});
		const expectedResult = [
			"Counts filed before 1 Aug 2025 are on the basis before the 10-for-1 split.",
		];

		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const result = Array.from(
			card.querySelectorAll("[data-slot=chart-note]"),
			(note) => note.textContent,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: filed counts and share classes in one file at 1280 px. Only the filed counts show as card 5.6. */
export const FiledSharesReplaceTheStack: Story = {
	args: { file: countsAndClasses },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["5.6 Shares by Kind and Class"];

		const result = within(canvasElement)
			.getAllByRole("region", { name: /^5\.6/ })
			.map(
				(card) => within(card).getByRole("heading", { level: 2 }).textContent,
			);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a tap on a bar of JPMorgan Chase at 390 px. The tooltip stays after the finger lifts, and inside the page. The tap also opens the filed facts. */
export const FiledSharesTapOnPhone: Story = {
	args: { file: jpmorgan },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const group = within(
			filedSharesRegion(canvasElement).getByRole("region", {
				name: /Bought back/,
			}),
		);
		const year = group.getByText(/^FY2022:/);

		const expectedResult = true;

		await userEvent.pointer({
			keys: "[TouchA]",
			target: year.closest("li") ?? year,
		});
		const tooltip = canvasElement.querySelector("[data-slot=period-tooltip]");
		const box = tooltip?.getBoundingClientRect();
		const result =
			box !== undefined && box.left >= 0 && box.right <= window.innerWidth;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple at 390 px, without its total liabilities. The button under
 * the ring of card 5.3 opens their parts.
 */
export const RingWithoutLiabilitiesOnPhone: Story = {
	args: { file: withoutLiabilities },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "5.3 Liabilities and Equity in One Year",
		});

		const expectedResult = [
			"Accounts payable",
			"Debt due within a year",
			"Other current liabilities",
			"Long-term debt",
			"Other non-current liabilities",
			"Equity",
		];

		await userEvent.click(
			within(card).getByRole("button", {
				name: "Show the parts of liabilities",
			}),
		);
		const result = ringNames(card);

		await expect(result).toEqual(expectedResult);
	},
};

/** The same file at 1280 px in the dark theme, with the button under the ring. */
export const RingWithoutLiabilitiesDark: Story = {
	args: { file: withoutLiabilities },
	globals: { ...desktop, theme: "dark" },
};

/** Play test: the image of card 5.5 has no band behind the chosen year, because the picture does not show the switch of the year. */
export const SavedImageWithoutTheChosenYear: Story = {
	args: { file: apple },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", { name: /^5\.5/ });
		const drawsBand = (root: Element) =>
			root.querySelector('[data-part="pinned"]') !== null;

		const expectedResult = { onThePage: true, inThePicture: false };

		const onThePage = await waitFor(() => {
			if (!drawsBand(card)) throw new Error("The band has not drawn yet");
			return true;
		});
		const { hasBand } = await savedImage(canvasElement, /^5\.5/);
		const result = { onThePage, inThePicture: hasBand };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: card 5.3 saves its ring. With the liabilities open, the title names their parts, and the note says that we calculated some of them. */
export const SavedImageOfTheRing: Story = {
	args: { file: apple },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Parts of liabilities, and equity",
			source: "Source: SEC filings",
			note: "Arkadic calculated some of the values from the filings.",
		};

		const card = within(canvasElement).getByRole("region", { name: /^5\.3/ });
		await userEvent.click(
			within(card).getByRole("button", { name: /^Liabilities/ }),
		);
		const { title, source, note } = await savedImage(canvasElement, /^5\.3/);
		const result = { title: title?.split(" · ")[0], source, note };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on card 5.2, the title of the saved image names the level that the switch shows. */
export const SavedImageOfALevel: Story = {
	args: { file: apple },
	play: async ({ canvasElement }) => {
		const expectedResult = "Parts of equity";

		const card = within(canvasElement).getByRole("region", { name: /^5\.2/ });
		await userEvent.click(
			within(within(card).getByRole("group", { name: "Level" })).getByRole(
				"button",
				{ name: "Equity" },
			),
		);
		const { title } = await savedImage(canvasElement, /^5\.2/);
		const result = title?.split(" · ")[0];

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the image of card 5.6 names its year in the file name, says that classes can overlap, counts the series that the card folds, and has no hint to click. */
export const SavedImageOfTheFiledShares: Story = {
	args: { file: jpmorgan },
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={oneFilingOriginSource(jpmorgan)}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = {
			year: "fy2025.png",
			source: "Source: 1 annual report (10-K) filed with the SEC in 2026",
			warnsOfOverlap: true,
			countsTheFolded: true,
			hasHint: false,
		};

		const { name, source, text } = await savedImage(canvasElement, /^5\.6/);
		const result = {
			year: name.split("-").at(-1),
			source,
			warnsOfOverlap: text?.includes("Classes can overlap"),
			countsTheFolded: text?.includes("19 more not shown"),
			hasHint: text?.includes("Click or tap"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the image of card 5.1 names the filing behind its values, and says that we calculated some of them. */
export const SavedImageOfTheLadder: Story = {
	args: { file: apple },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={oneFilingOriginSource(apple)}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = {
			source: "Source: 1 quarterly report (10-Q) filed with the SEC in 2009",
			note: "Arkadic calculated some of the values from the filings.",
		};

		const { source, note } = await savedImage(canvasElement, /^5\.1/);
		const result = { source, note };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: card 5.1 and the closed ring of card 5.3 name the fiscal year in the file name, and say that we calculated values. */
export const SavedImagesOfOneYear: Story = {
	args: { file: apple },
	play: async ({ canvasElement }) => {
		const calculated =
			"Arkadic calculated some of the values from the filings.";
		const expectedResult = [
			{ name: "AAPL-debt-maturity-ladder-fy2026.png", note: calculated },
			{
				name: "AAPL-liabilities-and-equity-in-one-year-fy2026.png",
				note: calculated,
			},
		];

		const ladder = await savedImage(canvasElement, /^5\.1/);
		const ring = await savedImage(canvasElement, /^5\.3/);
		const result = [ladder, ring].map(({ name, note }) => ({ name, note }));

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a company with six share classes folds two of them, so the image of card 5.6 says that we calculated some of the values. */
export const SavedImageOfFoldedClasses: Story = {
	args: { file: sixClasses },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Arkadic calculated some of the values from the filings.";

		const { note } = await savedImage(canvasElement, /^5\.6/);
		const result = note;

		await expect(result).toBe(expectedResult);
	},
};
