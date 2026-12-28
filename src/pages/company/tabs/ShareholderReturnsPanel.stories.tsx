import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import { commaToDigitWidth } from "../../../test/commaWidth";
import { pointerAtMiddle } from "../../../test/pointerAtMiddle";
import { classesOnlyCompanyFile } from "../../../test/fixtures/company/classes-only-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { provenanceCompanyFile } from "../../../test/fixtures/company/provenance-company-file";
import { classShareOrigins } from "../../../test/fixtures/company/share-origins";
import { savedImage } from "../../../test/savedImage";
import { ShareholderReturnsPanel } from "./ShareholderReturnsPanel";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);
const snowflake = parseCompanyFile(provenanceCompanyFile());

/** A made-up company whose total ends two quarters before its two classes. */
const classesOnly = parseCompanyFile(
	classesOnlyCompanyFile(undefined, [1860, 1870]),
);
/** A made-up company that files one class and no total. */
const oneClassOnly = parseCompanyFile(
	classesOnlyCompanyFile({ "Class A": [560, 550, 540, 520] }),
);
/** The same company with a count from 1,000 to one million shares, so the count has a comma. */
const countWithAComma = parseCompanyFile(
	classesOnlyCompanyFile({ "Class A": [519_000, 518_000, 517_000, 515_835] }),
);
const LONG_CLASS_NAME =
	"Class A ordinary shares, including shares subject to possible redemption, private placement shares, and representative shares";
/** A made-up company with a class name that is wider than a phone. */
const longClassName = parseCompanyFile(
	classesOnlyCompanyFile({
		[LONG_CLASS_NAME]: [560, 550, 540, 520],
		"Class B": [60, 60, 50, 50],
	}),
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
 * Shareholder returns cards 4.1 to 4.4 on the gold company files of Apple,
 * Meta, and Amazon. Each company shows in both themes at 1280 px and at
 * 390 px. Snowflake shows the filed facts of cards 4.3 and 4.4. A
 * made-up company with two classes shows those of card 4.1.
 */
const meta: Meta<typeof ShareholderReturnsPanel> = {
	title: "Pages/CompanyPage/ShareholderReturnsPanel",
	component: ShareholderReturnsPanel,
	tags: ["autodocs"],
	args: {
		tab: COMPANY_TABS[3],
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
type Story = StoryObj<typeof ShareholderReturnsPanel>;

/** The title of card 4.1. */
const SHARE_COUNT = "4.1 Common Shares Outstanding";

/** Returns the two bar charts of card 4.1: the shares, then their change. */
async function shareCharts(canvasElement: HTMLElement) {
	const card = within(canvasElement).getByRole("region", { name: SHARE_COUNT });
	return waitFor(() => {
		const charts = [...card.querySelectorAll('[data-slot="period-bar-chart"]')];
		if (charts.some((chart) => !chart.querySelector("[data-mark]"))) {
			throw new Error("A chart of card 4.1 has drawn no bar yet");
		}
		return charts;
	});
}

/** Play test: Apple at 1280 px, in the light theme. The card titles are those of DESIGN.md §8. */
export const Apple: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			SHARE_COUNT,
			"4.2 Share Count Bridge",
			"4.3 Repurchases vs Stock-Based Compensation",
			"4.4 Free Cash Flow vs Cash Returned",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the dark theme. The pointer on the change of
 * the tenth quarter lights that quarter and the quarter before it in the
 * shares above, and the other bars fade.
 */
export const AppleDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const [levels, changes] = await shareCharts(canvasElement);
		mouseOn(changes, "pointermove", 10);

		const expectedResult = ["9", "10"];

		const result = await waitFor(() => {
			const lit = [...levels.querySelectorAll("[data-period]")]
				.filter((bar) => bar.getAttribute("opacity") === "1")
				.map((bar) => bar.getAttribute("data-period"));
			if (lit.length > 2) throw new Error("The bars have not faded yet");
			return lit;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Sends a mouse event of `type` to the middle of the bar of `period` in `chart`. */
function mouseOn(chart: Element, type: string, period: number) {
	const bar = chart.querySelector(`[data-period="${period}"]`);
	if (!bar) throw new Error(`No bar for period ${period}`);
	pointerAtMiddle(bar, type);
}

/**
 * Play test: Apple at 1280 px, in the light theme. A drag across the latest
 * three quarters of the shares sets card 4.2 to those quarters: a count, two
 * steps, and a count.
 */
export const AppleRange: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const [levels] = await shareCharts(canvasElement);
		const latest = levels.querySelectorAll("[data-period]").length - 1;
		mouseOn(levels, "pointerdown", latest - 2);
		mouseOn(levels, "pointermove", latest);
		mouseOn(levels, "pointerup", latest);
		const bridge = within(canvasElement).getByRole("region", {
			name: "4.2 Share Count Bridge",
		});

		const expectedResult = 4;

		const result = await waitFor(() => {
			const rows = within(bridge).getAllByRole("row").length;
			if (rows !== 4) throw new Error(`${rows} rows`);
			return rows;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Apple at 390 px, in the light theme. */
export const AppleOnPhone: Story = {
	globals: { ...phone, theme: "light" },
};

/** Apple at 390 px, in the dark theme. */
export const AppleOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Meta at 1280 px, in the light theme. A change needs the quarter
 * before it, so the first quarter draws no change bar.
 */
export const MetaPlatforms: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const [, changes] = await shareCharts(canvasElement);

		const expectedResult = false;

		const result = changes.querySelector('[data-period="0"]') !== null;

		await expect(result).toBe(expectedResult);
	},
};

/** Meta at 1280 px, in the dark theme. */
export const MetaPlatformsDark: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "dark" },
};

/** Meta at 390 px, in the light theme. */
export const MetaPlatformsOnPhone: Story = {
	args: { file: metaPlatforms },
	globals: { ...phone, theme: "light" },
};

/** Meta at 390 px, in the dark theme. */
export const MetaPlatformsOnPhoneDark: Story = {
	args: { file: metaPlatforms },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Amazon at 1280 px, in the light theme. Amazon reports no
 * repurchases in its latest fiscal year, so the legend of card 4.3 shows a
 * dash for them.
 */
export const Amazon: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "4.3 Repurchases vs Stock-Based Compensation",
		});

		const expectedResult = "Repurchases, —";

		const result = within(card).getByRole("button", {
			name: /^Repurchases/,
		}).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Amazon at 1280 px, in the dark theme. */
export const AmazonDark: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "dark" },
};

/** Amazon at 390 px, in the light theme. */
export const AmazonOnPhone: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "light" },
};

/** Amazon at 390 px, in the dark theme. */
export const AmazonOnPhoneDark: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "dark" },
};

const classAFacts = {
	origins: async () => classShareOrigins("Class A", "2025-09-30"),
};

/** Play test: at 390 px in the dark theme, "Facts" of card 4.1 opens the count of the class that the reader picked. */
export const FactsOfAClassOnPhoneDark: Story = {
	args: { file: classesOnly },
	globals: { ...phone, theme: "dark" },
	decorators: [
		(Story) => (
			<CompanySourceProvider origins={classAFacts}>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: SHARE_COUNT,
		});

		const expectedResult = [
			"Shares outstanding of Class A, Q3 FY2025",
			"520",
			"Statement class of stock: Class A",
		];

		await userEvent.click(
			within(card).getByRole("button", { name: "Class A" }),
		);
		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const dialog = await screen.findByRole("dialog");
		const result = [
			within(dialog).getByRole("heading", { level: 2 }).textContent,
			dialog.querySelector('[aria-live="polite"]')?.textContent,
			(await within(dialog).findByText(/^Statement class/)).textContent,
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px, "Facts" of card 4.3 opens the latest repurchases. */
export const FactsOfCard43: Story = {
	args: { file: snowflake },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "4.3 Repurchases vs Stock-Based Compensation",
		});

		const expectedResult = ["Repurchases, FY2026", "$873,537,000"];

		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const dialog = await screen.findByRole("dialog");
		const result = [
			within(dialog).getByRole("heading", { level: 2 }).textContent,
			dialog.querySelector('[aria-live="polite"]')?.textContent,
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: "Facts" of card 4.4 opens the latest free cash flow, and its select opens the cash returned. */
export const FactsOfCard44: Story = {
	args: { file: snowflake },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "4.4 Free Cash Flow vs Cash Returned",
		});

		const expectedResult = {
			latest: ["Free cash flow, FY2026", "$1,120,314,000"],
			returned: ["Cash returned, FY2026", "$873,537,000"],
		};

		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const dialog = await screen.findByRole("dialog");
		const shown = () => [
			within(dialog).getByRole("heading", { level: 2 }).textContent,
			dialog.querySelector('[aria-live="polite"]')?.textContent,
		];
		const latest = shown();
		await userEvent.click(
			within(dialog).getByRole("combobox", { name: "Figure" }),
		);
		await userEvent.click(
			await screen.findByRole("option", { name: "Cash returned" }),
		);
		const returned = await waitFor(() => {
			const now = shown();
			if (now[0] === latest[0]) throw new Error("Not yet");
			return now;
		});
		const result = { latest, returned };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a company that files no total for the latest quarter, at 1280 px. A press on "Class A" moves cards 4.1 and 4.2 to that class. */
export const PicksAClass: Story = {
	args: { file: classesOnly },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = [1, "Q4 FY2024 to Q3 FY2025 · shares of Class A"];

		await userEvent.click(canvas.getByRole("button", { name: "Class A" }));
		const result = [
			canvas.getAllByLabelText(
				"Shares outstanding of Class A, Q4 FY2024 to Q3 FY2025",
			).length,
			within(
				canvas.getByRole("region", { name: "4.2 Share Count Bridge" }),
			).getByText(/shares of Class A$/).textContent,
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the comma of a count below one million is narrower than a digit, so it does not split the number. */
export const LatestCountWithANarrowComma: Story = {
	args: { file: countWithAComma },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await document.fonts.ready;

		const expectedResult = 0.5;

		const result = commaToDigitWidth(
			within(canvasElement).getByText("515,835", { selector: "p > span" }),
		);

		await expect(result).toBeLessThan(expectedResult);
	},
};

/** Play test: a company with one class and no total, at 1280 px. A line names the class, and no button shows. */
export const NamesTheOneClass: Story = {
	args: { file: oneClassOnly },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"The company files no total for the latest quarter, so the card shows its one class, Class A.",
			null,
		];

		const canvas = within(canvasElement);
		const result = [
			canvas.getByText(/^The company files no total/).textContent,
			canvas.queryByRole("button", { name: "Class A" }),
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the class picker at 390 px, in the dark theme. Each button is at least 44 px tall. */
export const PicksAClassOnPhoneDark: Story = {
	args: { file: classesOnly },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const picker = within(canvasElement).getByRole("group", {
			name: "Class of shares",
		});

		const expectedResult = true;

		const result = within(picker)
			.getAllByRole("button")
			.every((button) => button.getBoundingClientRect().height >= 44);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a company with a long class name, at 390 px. The button wraps its text, holds all lines, and stays inside the screen. */
export const WrapsALongClassName: Story = {
	args: { file: longClassName },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { insideScreen: true, holdsItsText: true };

		const canvas = within(canvasElement);
		const button = canvas.getByRole("button", { name: LONG_CLASS_NAME });
		const result = {
			insideScreen: button.getBoundingClientRect().right <= window.innerWidth,
			holdsItsText: button.scrollHeight <= button.clientHeight,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a company with a long class name, at 390 px. The row label of the "Data" table of card 4.1 wraps, so it leaves room for the figures. */
export const LeavesRoomForTheFigures: Story = {
	args: { file: longClassName },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const card = within(
			within(canvasElement).getByRole("region", {
				name: "4.1 Common Shares Outstanding",
			}),
		);
		await userEvent.click(card.getByRole("button", { name: "Data" }));
		const label = await card.findByRole("rowheader", {
			name: `Shares outstanding of ${LONG_CLASS_NAME}`,
		});
		const result =
			label.getBoundingClientRect().width < (window.innerWidth * 2) / 3;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: with a chosen class of shares, the title and the file name of the image of card 4.1 name the class, at 1280 px. */
export const SavedImageOfAClass: Story = {
	args: { file: classesOnly },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Common Shares Outstanding of Class B",
			name: "common-shares-outstanding-of-class-b.png",
		};

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Class B" }),
		);
		const { name, title } = await savedImage(canvasElement, /^4\.1/);
		const result = {
			title: title?.split(" · ")[0],
			name: name.slice(name.indexOf("-") + 1),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a phone in the dark theme, card 4.4 saves an image. Its values have no known facts, so the picture claims no count of filings. */
export const SavedImageOfCashReturnedOnPhoneDark: Story = {
	args: { file: apple },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Free Cash Flow vs Cash Returned",
			source: "Source: SEC filings",
		};

		const { title, source } = await savedImage(canvasElement, /^4\.4/);
		const result = { title: title?.split(" · ")[0], source };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: card 4.2 saves its bridge, and the note says that we calculated the changes. */
export const SavedImageOfTheShareBridge: Story = {
	args: { file: apple },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			source: "Source: SEC filings",
			note: "Arkadic calculated some of the values from the filings.",
		};

		const { source, note } = await savedImage(canvasElement, /^4\.2/);
		const result = { source, note };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: with a chosen class of shares, the file name of the image of card 4.2 names the class. */
export const SavedImageOfTheBridgeOfAClass: Story = {
	args: { file: classesOnly },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Class B" }),
		);

		const expectedResult = true;

		const { name } = await savedImage(canvasElement, /^4\.2/);
		const result = name.includes("shares-of-class-b");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the legend of card 4.3 has no figures in the image, where no text names their year. */
export const SavedImageWithoutTheFigures: Story = {
	args: { file: apple },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "RepurchasesStock-based compensation";

		const { legend } = await savedImage(canvasElement, /^4\.3/);
		const result = legend;

		await expect(result).toBe(expectedResult);
	},
};
