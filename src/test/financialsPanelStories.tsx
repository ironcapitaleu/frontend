// Fixtures and helpers that the story files of the Financials panel share.
// Each file covers one part of the panel, so the story test shards can run
// the files side by side.

import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	type ComponentProps,
	type ReactNode,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { MemoryRouter } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import type { CompanyFile, FinancialsBlock } from "../lib/company/companyFile";
import { parseCompanyFile } from "../lib/company/parseCompanyFile";
import { COMPANY_TABS, type PeriodView } from "../lib/company/tabs";
import type { StatementKey } from "../lib/company/types";
import {
	FinancialsCards,
	type FinancialsPanel,
} from "../pages/company/tabs/FinancialsPanel";
import { STATEMENTS } from "../pages/company/tabs/statementTable";
import { allNodes, statementTree } from "../pages/company/tabs/statementTree";
import { goldCompanyFiles } from "./fixtures/company/gold-company-files";
import { statementLayouts } from "./fixtures/company/gold-statement-layouts";
import { provenanceCompanyFile } from "./fixtures/company/provenance-company-file";
import {
	jpmorganCompanyFile,
	travelersCompanyFile,
} from "./fixtures/company/template-company-files";
import { VIEWPORTS } from "./viewports";

/** The gold company file of Apple. */
export const apple = parseCompanyFile(goldCompanyFiles.AAPL);

/** The gold company file of Microsoft. */
export const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);

/** The gold company file of Meta Platforms. */
export const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);

/** The gold company file of NVIDIA. */
export const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);

/** The cash flow of Snowflake, whose FY2026 and fourth quarter name their filed facts. */
export const snowflake = parseCompanyFile(provenanceCompanyFile());

/** The gold company file of JPMorgan Chase, with the template `bank`. */
export const jpmorgan = parseCompanyFile(jpmorganCompanyFile);

/** The gold company file of Travelers, with the template `insurer`. */
export const travelers = parseCompanyFile(travelersCompanyFile);

/** Apple's file with research and development ten thousand times its size. */
export const appleWithWideChild = parseCompanyFile(
	widenResearch(goldCompanyFiles.AAPL),
);

/** The story globals that set a desktop or a phone width. */
export const WIDTHS = {
	desktop: { viewport: { value: "desktop", isRotated: false } },
	phone: { viewport: { value: "phone", isRotated: false } },
} as const;

/** The args, viewports, render, and frame that every story file of the Financials panel shares. */
export const FINANCIALS_PANEL_META: Meta<typeof FinancialsPanel> = {
	args: { tab: COMPANY_TABS[1], file: apple, period: "annual" },
	parameters: { viewport: { options: VIEWPORTS } },
	render: (args) => <FinancialsCardsWithState {...args} />,
	decorators: [
		(Story) => (
			<MemoryRouter>
				<CompanySourceProvider>
					<div className="p-4">
						<Story />
					</div>
				</CompanySourceProvider>
			</MemoryRouter>
		),
	],
};

/** The cards with the statement in a state. In the app, the address holds it. */
function FinancialsCardsWithState({
	file,
	period,
	tab,
}: ComponentProps<typeof FinancialsPanel>) {
	const [statement, setStatement] = useState(tab.statement ?? "income");
	return (
		<FinancialsCards
			file={file}
			period={period}
			layouts={statementLayouts}
			statement={statement}
			onStatement={setStatement}
		/>
	);
}

/** A story of the Financials panel. */
export type Story = StoryObj<typeof FinancialsPanel>;

/**
 * The caption of card 2.1 for Apple in each view and width. A desktop opens
 * with 5Y or 2Y, and a phone with 3Y or 1Y.
 */
export const TABLE_CAPTIONS: Record<
	PeriodView,
	Record<keyof typeof WIDTHS, string>
> = {
	annual: {
		desktop: "FY2022 to FY2026 · USD billions",
		phone: "FY2024 to FY2026 · USD billions",
	},
	quarterly: {
		desktop: "Q1 FY2025 to Q4 FY2026 · USD billions",
		phone: "Q1 FY2026 to Q4 FY2026 · USD billions",
	},
};

/** The title of card 2.2 at the start: the rows that each statement ticks first. */
export const CHART_TITLES: Record<StatementKey, string> = {
	income: "2.2 Total revenue, Operating income, Net income",
	balance: "2.2 Total assets, Total liabilities, Total equity",
	cashFlow: "2.2 Operating cash flow, Investing cash flow, Financing cash flow",
};

/** The card titles of each statement, top to bottom. The first card is the table. */
export function cardTitles(statement: StatementKey, title: string): string[] {
	const top = [`2.1 ${title}`, CHART_TITLES[statement]];
	if (statement === "cashFlow") {
		return [...top, "2.3 Cash Bridge", "2.4 Free Cash Flow vs Net Income"];
	}
	if (statement === "balance") {
		return [...top, "2.3 What It Owns and Owes", "2.4 Change in a Year"];
	}
	return [...top, "2.3 Revenue to Net Income", "2.4 Cost Structure"];
}

/**
 * A story of `statement` in `view`, in `theme` at `width`. Its play test
 * first presses another statement, then this one. It checks that this
 * statement is pressed, the titles of its cards, and the caption of the
 * table, which names the periods of the view.
 */
export function statementStory(
	statement: StatementKey,
	view: PeriodView,
	theme: "light" | "dark",
	width: keyof typeof WIDTHS,
): Story {
	const { label, title } =
		STATEMENTS.find(({ key }) => key === statement) ?? STATEMENTS[0];
	const other =
		STATEMENTS.find(({ key }) => key !== statement) ?? STATEMENTS[0];
	return {
		args: { period: view },
		globals: { ...WIDTHS[width], theme },
		play: async ({ canvasElement }) => {
			const canvas = within(canvasElement);
			await userEvent.click(canvas.getByRole("button", { name: other.label }));
			await userEvent.click(canvas.getByRole("button", { name: label }));
			const titles = cardTitles(statement, title);
			const card = canvas.getByRole("region", { name: titles[0] });

			const expectedResult = {
				pressed: "true",
				titles,
				caption: TABLE_CAPTIONS[view][width],
			};

			const result = {
				pressed: canvas
					.getByRole("button", { name: label })
					.getAttribute("aria-pressed"),
				titles: canvas
					.getAllByRole("heading", { level: 2 })
					.map((heading) => heading.textContent),
				caption: card.querySelector('[data-slot="card-description"]')
					?.textContent,
			};

			await expect(result).toEqual(expectedResult);
		},
	};
}

/** The text of the newest cell of `row`. The last cell holds the trend. */
export function newestCell(row: HTMLElement) {
	return within(row).getAllByRole("cell").at(-2)?.textContent;
}

/** Card 2.1 of the income statement, apart from the rows of the bridge in card 2.3. */
export function incomeTable(canvasElement: HTMLElement) {
	return within(
		within(canvasElement).getByRole("region", {
			name: "2.1 Income Statement",
		}),
	);
}

/**
 * Waits for the table of the income statement card to scroll, then tells
 * whether its last period column sits in full between the line names and
 * the right edge, and whether each period column is either in full view or
 * in full under the names, with no sliver beside them.
 */
export async function lastPeriodInView(canvasElement: HTMLElement) {
	const table = statementTableOf(canvasElement);
	const container = table.parentElement as HTMLElement;
	const names = table.querySelector("thead th") as HTMLElement;
	return waitFor(() => {
		if (container.scrollLeft === 0) throw new Error("No scroll yet");
		const box = lastPeriodHead(table).getBoundingClientRect();
		const edge = names.getBoundingClientRect().right;
		const periods = [...table.querySelectorAll("thead th")]
			.slice(1)
			.map((cell) => cell.getBoundingClientRect())
			.filter((cell) => cell.width > 0);
		return {
			leftOfEdge: box.right <= container.getBoundingClientRect().right + 1,
			rightOfNames: box.left >= edge - 1,
			noSliver: periods.every(
				(cell) => cell.right <= edge + 1 || cell.left >= edge - 1,
			),
		};
	});
}

/** Scrolls `container` to `left` and waits until the browser has reported it. */
export async function scrollAndSettle(container: HTMLElement, left: number) {
	container.scrollLeft = left;
	await nextFrames(3);
}

/** Waits for `count` animation frames. */
export async function nextFrames(count: number) {
	for (let frame = 0; frame < count; frame++) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/**
 * Widens the newest period column of the income statement in the commit that
 * first draws it. A parent runs its layout effect after the card has run its
 * own, so the card has already scrolled to the newest period.
 */
export function WidenNewestOnFirstDraw({ children }: { children: ReactNode }) {
	const box = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const table = box.current && statementTableOf(box.current);
		if (!table) throw new Error("[MissingData] The story has no table");
		lastPeriodHead(table).style.paddingRight = "32px";
	}, []);
	return <div ref={box}>{children}</div>;
}

/**
 * A copy of the company file `raw` whose research and development line is
 * ten thousand times its size in each period.
 */
export function widenResearch(raw: unknown): unknown {
	const file = structuredClone(raw) as {
		financials: Record<string, { lines: Record<string, (number | null)[]> }>;
	};
	const views = Object.values(file.financials).filter(
		(view) => view.lines.ResearchDevelopment,
	);
	// Without the wide line the story renders plain Apple, which never shows the bug.
	if (views.length === 0) {
		throw new Error(
			"[MissingData] The file has no research and development line",
		);
	}
	for (const view of views) {
		view.lines.ResearchDevelopment = view.lines.ResearchDevelopment.map(
			(value) => (value === null ? null : value * 10_000),
		);
	}
	return file;
}

/**
 * The header of the last period column of `table`. It reads the DOM, since a
 * role query skips the trend header that a phone hides in Figures.
 */
export function lastPeriodHead(table: HTMLElement) {
	const headers = table.querySelectorAll("thead tr:last-child th");
	return headers[headers.length - 2] as HTMLElement;
}

/**
 * The visibility of the Trend header, and of the first period of the income
 * statement, by its header and by its cell in the "Total revenue" row.
 */
export function incomeColumnsShown(canvasElement: HTMLElement) {
	const name = incomeTable(canvasElement).getByRole("rowheader", {
		name: "Total revenue",
	});
	const headers = [
		...(name.closest("table")?.querySelectorAll("thead th") ?? []),
	];
	const trend = headers.find((cell) => cell.textContent === "Trend");
	const cell = name.closest("tr")?.querySelector("td");
	const period = headers[1]?.checkVisibility() ?? "missing";
	return {
		trend: trend === undefined ? "missing" : trend.checkVisibility(),
		period:
			period === (cell?.checkVisibility() ?? "missing") ? period : "mixed",
	};
}

/** The "Figures | Trends" switch of the income statement card. */
export function incomeShowsSwitch(canvasElement: HTMLElement) {
	const region = incomeTable(canvasElement)
		.getByRole("rowheader", { name: "Total revenue" })
		.closest('[role="region"]') as HTMLElement;
	// A query by role skips the switch while it hides, so this reads its label.
	return region.querySelector('[aria-label="Columns shown"]') as HTMLElement;
}

/** The box of the switch of the income statement card named `name`. */
export function incomeSwitchBox(
	canvasElement: HTMLElement,
	name: string,
): DOMRect {
	const region = incomeShowsSwitch(canvasElement).closest(
		'[role="region"]',
	) as HTMLElement;
	return (
		region.querySelector(`[aria-label="${name}"]`) as HTMLElement
	).getBoundingClientRect();
}

/**
 * Tells whether a tap 20 px above and 20 px below the centre of `item` lands
 * on it. Both points lie outside a 28 px item and inside a 44 px tap layer.
 */
export function hitsAboveAndBelow(item: HTMLElement): boolean {
	item.scrollIntoView({ block: "center" });
	const box = item.getBoundingClientRect();
	const x = box.left + box.width / 2;
	const y = box.top + box.height / 2;
	return [y - 20, y + 20].every((pointY) =>
		item.contains(document.elementFromPoint(x, pointY)),
	);
}

/**
 * The periods that the spoken text of `trendCell` names, in order. A text that
 * a screen reader skips, under `display: none` or `aria-hidden`, names none.
 */
export function spokenPeriods(trendCell: HTMLElement): string[] {
	const spoken = trendCell.querySelector("span");
	if (
		spoken === null ||
		!spoken.checkVisibility() ||
		spoken.closest('[aria-hidden="true"]') !== null
	) {
		return [];
	}
	return (spoken.textContent ?? "")
		.split(", ")
		.map((part) => part.split(" ")[0]);
}

/**
 * A story of the cash bridge of `file` in the fiscal year `year`, in `theme`
 * at `width`. Its play test opens the cash flow, picks the year in card 2.3,
 * and checks that the bridge draws the part `part`: the tint below zero, or
 * the break of a bar past the bound of the axis.
 */
export function bridgeStory(
	file: CompanyFile,
	year: string,
	parts: readonly ("below-zero" | "step-start" | "break")[],
	theme: "light" | "dark",
	width: keyof typeof WIDTHS,
): Story {
	return {
		args: { file },
		globals: { ...WIDTHS[width], theme },
		play: async ({ canvasElement }) => {
			const canvas = within(canvasElement);
			const page = within(canvasElement.ownerDocument.body);
			await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
			await userEvent.click(
				canvas.getByRole("combobox", { name: "Period of the bridge" }),
			);
			await userEvent.click(await page.findByRole("option", { name: year }));

			const expectedResult = true;

			const result = await waitFor(() => {
				const bridge = canvas.getByRole("table", { name: "2.3 Cash Bridge" });
				const missing = parts.find(
					(part) => bridge.querySelector(`[data-part="${part}"]`) === null,
				);
				if (missing) throw new Error(`The bridge draws no ${missing}`);
				return true;
			});

			await expect(result).toBe(expectedResult);
		},
	};
}

/** The table of card 2.1 in `canvasElement`. */
export function statementTableOf(canvasElement: HTMLElement): HTMLElement {
	return within(canvasElement).getByRole("table", {
		name: "2.1 Income Statement",
	});
}

/** `block` with every line of `lines` missing in every period. */
export function withoutLines(
	block: FinancialsBlock,
	lines: ReadonlySet<string>,
): FinancialsBlock {
	return {
		...block,
		line: (concept) =>
			lines.has(concept) ? block.periods.map(() => null) : block.line(concept),
	};
}

/** The lines that the balance sheet of card 2.1 reads. */
export const BALANCE_LINES = new Set(
	allNodes(statementTree("balance", statementLayouts.industrial)).map(
		({ key }) => key,
	),
);

/** Apple's file without a line of the balance sheet. */
export const appleWithoutBalance: CompanyFile = {
	...apple,
	financials: {
		annual: withoutLines(apple.financials.annual, BALANCE_LINES),
		quarterly: withoutLines(apple.financials.quarterly, BALANCE_LINES),
	},
};

/**
 * A story of the statement `name` of `file` at 390 px. Its play test opens
 * every line, shows the trends, and checks that the table fits its card.
 */
export function trendsFitStory(file: CompanyFile, name: string): Story {
	return {
		args: { file },
		globals: { ...WIDTHS.phone, theme: "light" },
		play: async ({ canvasElement }) => {
			const canvas = within(canvasElement);
			await userEvent.click(canvas.getByRole("button", { name }));
			const card = within(canvas.getByRole("region", { name: /^2\.1 / }));
			await userEvent.click(card.getByRole("button", { name: "Expand all" }));
			await userEvent.click(card.getByRole("button", { name: "Trends" }));
			const container = card
				.getByRole("table")
				.closest('[data-slot="table-container"]') as HTMLElement;

			const expectedResult = true;

			const result = container.scrollWidth <= container.clientWidth;

			await expect(result).toBe(expectedResult);
		},
	};
}

/**
 * A story of the income statement of `file` in the light theme at 1280 px. Its
 * play test checks the first rows of card 2.1 from the top.
 */
export function firstRowsStory(
	file: CompanyFile,
	expectedResult: readonly string[],
): Story {
	return {
		args: { file },
		globals: { ...WIDTHS.desktop, theme: "light" },
		play: async ({ canvasElement }) => {
			const result = within(statementTableOf(canvasElement))
				.getAllByRole("rowheader")
				.slice(0, expectedResult.length)
				.map((row) => row.getAttribute("aria-label"));

			await expect(result).toEqual(expectedResult);
		},
	};
}

/** A story of the income statement of `file` at 1280 px. Its play test checks the rows of the bridge in card 2.3. */
export function bridgeRowsStory(
	file: CompanyFile,
	expectedResult: readonly string[],
): Story {
	return {
		args: { file },
		globals: { ...WIDTHS.desktop, theme: "light" },
		play: async ({ canvasElement }) => {
			const bridge = within(canvasElement).getByRole("table", {
				name: "2.3 Revenue to Net Income",
			});

			const result = within(bridge)
				.getAllByRole("rowheader")
				.map((row) => row.textContent);

			await expect(result).toEqual(expectedResult);
		},
	};
}

/** A story of the income statement of `file` at 1280 px. Its play test checks the caption and the legend of card 2.4. */
export function costStructureStory(
	file: CompanyFile,
	expectedResult: { readonly caption: string; readonly legend: string[] },
): Story {
	return {
		args: { file },
		globals: { ...WIDTHS.desktop, theme: "light" },
		play: async ({ canvasElement }) => {
			const card = within(canvasElement).getByRole("region", {
				name: "2.4 Cost Structure",
			});

			const result = {
				caption: card.querySelector('[data-slot="card-description"]')
					?.textContent,
				legend: within(card)
					.queryAllByRole("listitem")
					.map((item) => item.textContent),
			};

			await expect(result).toEqual(expectedResult);
		},
	};
}

/** The pressed period headers of card 2.1. */
export function pinnedHeaders(root: HTMLElement): string[] {
	return Array.from(
		root.querySelectorAll('thead th button[aria-pressed="true"]'),
		(button) => button.textContent ?? "",
	);
}

/** The cell of the row `name` in the column of `period`, in the card `region`. */
export function statementCell(
	region: HTMLElement,
	name: string,
	period: RegExp,
): HTMLElement {
	const card = within(region);
	const header = card
		.getByRole("button", { name: period })
		.closest("th") as HTMLTableCellElement;
	const row = card.getByRole("rowheader", { name }).closest("tr");
	return row?.children[header.cellIndex] as HTMLElement;
}

/** Apple's file with equity below zero in every period. */
export const appleWithNegativeEquity: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "Equity"
					? apple.financials.annual.periods.map(() => -5_000_000_000)
					: apple.financials.annual.line(concept),
		},
	},
};

/** Apple's file with current assets at 95% of the assets in each period. */
export const appleWithCurrentAssets: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "CurrentAssets"
					? apple.financials.annual
							.line("Assets")
							.map((value) => (value === null ? null : value * 0.95))
					: apple.financials.annual.line(concept),
		},
	},
};

/** Apple's file with current assets at 95% and current liabilities at 8% of the assets. */
export const appleWithWideBand: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) => {
				const share = { CurrentAssets: 0.95, CurrentLiabilities: 0.08 }[
					concept
				];
				return share === undefined
					? apple.financials.annual.line(concept)
					: apple.financials.annual
							.line("Assets")
							.map((value) => (value === null ? null : value * share));
			},
		},
	},
};

/** Whether each row of a table draws its bar side by side. */
export function eachRowDrawsItsBar(table: HTMLElement): boolean {
	return (
		table.querySelectorAll('[data-part="side-by-side"]').length ===
		within(table).getAllByRole("row").length
	);
}

/**
 * Reads the table of what the company owes: whether each row draws its bar
 * side by side, and the labels that wrap past two lines.
 */
export async function owesLayout(
	canvasElement: HTMLElement,
): Promise<{ bars: boolean; pastTwoLines: string[] }> {
	const canvas = within(canvasElement);
	await userEvent.click(canvas.getByRole("button", { name: "Balance sheet" }));
	const owes = canvas.getByRole("table", {
		name: "What it owes, and the equity",
	});
	const lines = (header: HTMLElement) => {
		const style = getComputedStyle(header);
		const text =
			header.getBoundingClientRect().height -
			Number.parseFloat(style.paddingTop) -
			Number.parseFloat(style.paddingBottom);
		return Math.round(text / Number.parseFloat(style.lineHeight));
	};
	return {
		bars: eachRowDrawsItsBar(owes),
		pastTwoLines: within(owes)
			.getAllByRole("rowheader")
			.filter((header) => lines(header) > 2)
			.map((header) => header.textContent ?? ""),
	};
}

/** Opens the balance sheet and returns card 2.3. */
export async function openOwnsAndOwes(canvasElement: HTMLElement) {
	const canvas = within(canvasElement);
	await userEvent.click(canvas.getByRole("button", { name: "Balance sheet" }));
	return canvas.getByRole("region", { name: "2.3 What It Owns and Owes" });
}

/** Returns the keys of the blocks of card 2.3, top to bottom and left to right. */
export function blockKeys(card: HTMLElement): string[] {
	return [...card.querySelectorAll<HTMLElement>('[data-part="block"]')].map(
		(block) => block.dataset.key ?? "",
	);
}

/** Returns the block of `key` on card 2.3, or throws when it is missing. */
export function blockOf(card: HTMLElement, key: string): HTMLElement {
	const block = card.querySelector<HTMLElement>(
		`[data-part="block"][data-key="${key}"]`,
	);
	if (block === null) throw new Error(`No block of ${key}`);
	return block;
}

/** Clicks the block of card 2.3 whose key is `key`. */
export async function clickBlock(card: HTMLElement, key: string) {
	await userEvent.click(blockOf(card, key));
}

/** Presses the "Current ratio" chip of card 2.3. */
export async function pressCurrentRatio(card: HTMLElement) {
	await userEvent.click(
		within(card).getByRole("button", { name: /^Current ratio/ }),
	);
}

/** Returns the keys of the blocks of card 2.3 that draw in full color. */
export function keptKeys(card: HTMLElement): string[] {
	return [...card.querySelectorAll<HTMLElement>('[data-part="block"]')]
		.filter((block) => !block.classList.contains("opacity-40"))
		.map((block) => block.dataset.key ?? "");
}

/** Apple's file with no current liabilities in FY2024. */
export const appleWithoutCurrentLiabilitiesIn2024: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) => {
				const values = apple.financials.annual.line(concept);
				return concept === "CurrentLiabilities"
					? apple.financials.annual.periods.map(({ label }, index) =>
							label === "FY2024" ? null : (values[index] ?? null),
						)
					: values;
			},
		},
	},
};

/** Returns the keys of the blocks of card 2.3 that draw hatched. */
export function hatchedKeys(card: HTMLElement): string[] {
	return [...card.querySelectorAll<HTMLElement>('[data-part="block"]')]
		.filter((block) => block.classList.contains("bg-hatch"))
		.map((block) => block.dataset.key ?? "");
}

/** Apple's file with current liabilities at 99.5% of the current assets. */
export const appleWithEvenCurrentParts: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) => {
				const share = { CurrentAssets: 0.4, CurrentLiabilities: 0.398 }[
					concept
				];
				return share === undefined
					? apple.financials.annual.line(concept)
					: apple.financials.annual
							.line("Assets")
							.map((value) => (value === null ? null : value * share));
			},
		},
	},
};
