import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { FilingsPanel } from "./FilingsPanel";

/** The Filings tab, found by its key so a new tab does not shift it. */
const filingsTab = COMPANY_TABS.find(
	({ key }) => key === "filings",
) as (typeof COMPANY_TABS)[number];

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL);

/** Apple, with no period of report on its newest filing, the 10-K for FY2026. */
const appleWithoutPeriodOfReport: CompanyFile = {
	...apple,
	filings: apple.filings.map((filing) =>
		filing.accessionNumber === "0000320193-26-000026"
			? { ...filing, periodOfReport: null }
			: filing,
	),
};

/** Apple, with no filing in the file. */
const appleWithoutFilings: CompanyFile = { ...apple, filings: [] };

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

/** The forms of the body rows, top to bottom. */
function rowForms(canvasElement: HTMLElement): (string | null)[] {
	return [...canvasElement.querySelectorAll("tbody tr")].map((row) =>
		row.getAttribute("data-form"),
	);
}

/** Presses the chip whose accessible name is `name` and returns it. */
async function pressChip(
	canvasElement: HTMLElement,
	name: string,
): Promise<HTMLElement> {
	const chip = within(canvasElement).getByRole("button", { name });
	await userEvent.click(chip);
	return chip;
}

/**
 * Card 6.1 on the gold company files: the 10-K and 10-Q filings, newest
 * first, with a chip for each form and a link to SEC EDGAR on each accession
 * number. Each company shows in both themes at 1280 px and at 390 px.
 */
const meta: Meta<typeof FilingsPanel> = {
	title: "Pages/CompanyPage/FilingsPanel",
	component: FilingsPanel,
	tags: ["autodocs"],
	args: {
		tab: filingsTab,
		file: apple,
		period: "annual",
		periodSwitch: null,
	},
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof FilingsPanel>;

/** Play test: Apple at 1280 px, in the light theme. The card title follows DESIGN.md §8 "Filings". */
export const Apple: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "6.1 Filings We Read";

		const result = within(canvasElement).getByRole("heading", { level: 2 });

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the dark theme. Pressing the 10-K/A chip
 * leaves the one amendment, and the chip reads as pressed.
 */
export const AppleDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const chip = await pressChip(canvasElement, "10-K/A 1");

		const expectedResult = { rows: ["10-K/A"], pressed: "true" };

		const result = {
			rows: rowForms(canvasElement),
			pressed: chip.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple at 390 px, in the light theme. The chips sit in one row
 * that scrolls, each chip and each link is at least 44 px tall, and the page
 * does not scroll sideways.
 */
export const AppleOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const group = within(canvasElement).getByRole("group", {
			name: "Filter by form",
		});
		const chips = within(group).getAllByRole("button");
		const targets = [...chips, ...within(canvasElement).getAllByRole("link")];

		const expectedResult = {
			oneRow: true,
			tapTargets: true,
			pageScrolls: false,
		};

		const result = {
			oneRow: chips.every(
				(chip) =>
					chip.getBoundingClientRect().top ===
					chips[0].getBoundingClientRect().top,
			),
			tapTargets: targets.every(
				(target) => target.getBoundingClientRect().height >= 44,
			),
			pageScrolls: document.documentElement.scrollWidth > window.innerWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Apple at 390 px, in the dark theme. */
export const AppleOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Alphabet at 1280 px, in the light theme. Pressing the 10-K chip
 * leaves the eleven 10-Ks, and pressing it again shows every filing.
 */
export const Alphabet: Story = {
	args: { file: alphabet },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const chip = await pressChip(canvasElement, "10-K 11");
		const tenKs = rowForms(canvasElement);
		await userEvent.click(chip);

		const expectedResult = { tenKs: Array(11).fill("10-K"), all: 45 };

		const result = { tenKs, all: rowForms(canvasElement).length };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Alphabet at 1280 px, in the dark theme. After the 10-Q chip, the
 * "All" chip shows every filing again and reads as pressed.
 */
export const AlphabetDark: Story = {
	args: { file: alphabet },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		await pressChip(canvasElement, "10-Q 34");
		const all = await pressChip(canvasElement, "All 45");

		const expectedResult = { rows: 45, pressed: "true" };

		const result = {
			rows: rowForms(canvasElement).length,
			pressed: all.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Alphabet at 390 px, in the light theme. */
export const AlphabetOnPhone: Story = {
	args: { file: alphabet },
	globals: { ...phone, theme: "light" },
};

/** Alphabet at 390 px, in the dark theme. */
export const AlphabetOnPhoneDark: Story = {
	args: { file: alphabet },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: a filing with no period of report shows a dimmed `—` in that
 * column, which a screen reader reads as "no value".
 */
export const MissingPeriodOfReport: Story = {
	args: { file: appleWithoutPeriodOfReport },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const [firstRow] = within(canvasElement).getAllByRole("row").slice(1);
		const periodOfReport = within(firstRow).getAllByRole("cell")[1];

		const expectedResult = "—no value";

		const result = periodOfReport;

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** Play test: a company file with no filing shows one line that says so. */
export const NoFilings: Story = {
	args: { file: appleWithoutFilings },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "The company file lists no 10-K or 10-Q filing.";

		const result = within(canvasElement).getByText(/lists no/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};
