import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../../contexts/CompanySourceContext";
import { PageTravelContext } from "../../contexts/PageTravelContext";
import type {
	CompanySource,
	StatementLayoutSource,
} from "../../lib/company/source";
import { annualOnlyCompanyFile } from "../../test/fixtures/company/annual-only-company-file";
import { alwaysFailingCompanySource } from "../../test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanySource,
	alwaysLoadedStatementLayoutSource,
} from "../../test/fixtures/company/always-loaded";
import { alwaysMissingCompanySource } from "../../test/fixtures/company/always-missing";
import { goldCompanyFiles } from "../../test/fixtures/company/gold-company-files";
import { alwaysStillPage } from "../../test/fixtures/travel/always-still";
import { alwaysTravelingPage } from "../../test/fixtures/travel/always-traveling";
import {
	hitsAboveAndBelow,
	pinnedHeaders,
} from "../../test/financialsPanelStories";
import { ON_A_WIDE_TOUCH_SCREEN } from "../../test/touchScreens";
import CompanyPage from "./CompanyPage";

/** A source that never answers, so the page stays in its loading state. */
const neverAnsweringSource: CompanySource = {
	load: () => new Promise(() => {}),
};
const loadedSource = alwaysLoadedCompanySource();
const loadedLayouts = alwaysLoadedStatementLayoutSource();
/** Serves a company in EUR on form 20-F and one in CNY, both without quarters. */
const annualOnlySource = alwaysLoadedCompanySource([
	annualOnlyCompanyFile("EUR"),
	annualOnlyCompanyFile("CNY"),
]);
/** Serves a company in JPY whose latest fiscal year ended more than six years before the date of the data. */
const oldFiguresSource = alwaysLoadedCompanySource([
	{ ...annualOnlyCompanyFile("JPY"), as_of: "2032-12-28" },
]);
/** Serves Apple at a date at which its quarters are old and its fiscal years are not. */
const oldQuartersSource = alwaysLoadedCompanySource([
	{ ...(goldCompanyFiles.AAPL as object), as_of: "2027-07-15" },
]);
const missingSource = alwaysMissingCompanySource();
const failingSource = alwaysFailingCompanySource();

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile1", isRotated: false } };

/**
 * The company page shell on the gold fixtures: the masthead, the tab strip,
 * the Annual / Quarterly switch and the empty panel of each tab. Each story
 * sets the source and the URL in its `parameters`. The decorator mounts the
 * page on the two company routes, like `App`, and mirrors `Layout` (a
 * full-height flex column) so the centered states sit as in the running app.
 * Apple shows each tab at 1280 px in the light theme, and NVIDIA shows each
 * tab at 320 px in the dark theme.
 */
const meta: Meta<typeof CompanyPage> = {
	title: "Pages/CompanyPage",
	component: CompanyPage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		companySource: loadedSource,
		path: "/companies/AAPL",
		statementLayouts: loadedLayouts,
	},
	decorators: [
		(Story, { parameters }) => (
			<CompanySourceProvider
				source={parameters.companySource}
				layouts={parameters.statementLayouts}
			>
				<MemoryRouter initialEntries={[parameters.path]}>
					<div className="min-h-screen flex flex-col">
						<Routes>
							<Route path="/companies/:symbol" element={<Story />} />
							<Route path="/companies/:symbol/:tab" element={<Story />} />
						</Routes>
					</div>
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof CompanyPage>;

/** Apple's Overview at 1280 px, in the light theme. */
export const AppleOverview: Story = {
	globals: { ...desktop, theme: "light" },
};

/** Apple's Financials in the quarterly view, at 1280 px, in the light theme. */
export const AppleFinancialsQuarterly: Story = {
	parameters: { path: "/companies/AAPL/financials?period=quarterly" },
	globals: { ...desktop, theme: "light" },
};

/** A company in EUR without quarters: a line in place of the switch says that the figures are annual only. */
export const AnnualOnlyInEuro: Story = {
	parameters: { path: "/companies/EXEUR", companySource: annualOnlySource },
	globals: { ...desktop, theme: "light" },
};

/** The Financials of a company in CNY without quarters, at 320 px, in the dark theme. */
export const AnnualOnlyInYuanOnPhone: Story = {
	parameters: {
		path: "/companies/EXCNY/financials",
		companySource: annualOnlySource,
	},
	globals: { ...phone, theme: "dark" },
};

/** A company with old figures: a notice above the cards names the latest fiscal year. */
export const OldFigures: Story = {
	parameters: { path: "/companies/EXJPY", companySource: oldFiguresSource },
	globals: { ...desktop, theme: "light" },
};

/** The Segments of a company with old figures at 1280 px, in the dark theme. */
export const OldFiguresInDark: Story = {
	parameters: {
		path: "/companies/EXJPY/segments",
		companySource: oldFiguresSource,
	},
	globals: { ...desktop, theme: "dark" },
};

/** Apple with old quarters at 1280 px, in the light theme. The notice sits above the switch. */
export const OldQuarters: Story = {
	parameters: {
		path: "/companies/AAPL?period=quarterly",
		companySource: oldQuartersSource,
	},
	globals: { ...desktop, theme: "light" },
};

/** The company with old figures on a phone, in the light theme. */
export const OldFiguresOnPhone: Story = {
	parameters: { path: "/companies/EXJPY", companySource: oldFiguresSource },
	globals: { ...phone, theme: "light" },
};

/** The same company on a phone, in the dark theme. */
export const OldFiguresOnPhoneInDark: Story = {
	parameters: { path: "/companies/EXJPY", companySource: oldFiguresSource },
	globals: { ...phone, theme: "dark" },
};

/** The Shareholder returns of a company in EUR without quarters: a share count per year end, and changes against the year before. */
export const AnnualOnlyShareholderReturns: Story = {
	parameters: {
		path: "/companies/EXEUR/returns",
		companySource: annualOnlySource,
	},
	globals: { ...desktop, theme: "light" },
};

/**
 * Play test: the URL of a company in CNY asks for the quarterly view, and the
 * company has no quarters. The charts show fiscal years.
 */
export const AnnualOnlyIgnoresTheQuarterlyView: Story = {
	parameters: {
		path: "/companies/EXCNY?period=quarterly",
		companySource: annualOnlySource,
	},
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await within(canvasElement).findByRole("region", {
			name: /^1\.1/,
		});

		const expectedResult = true;

		const result = /FY2014 to FY2026/.test(card.textContent ?? "");

		await expect(result).toBe(expectedResult);
	},
};

/** The top padding of the bar with the switch, in pixels: 0.5rem at the root size of 18 px. */
const BAR_PADDING = 9;

/** The top of the Annual / Quarterly switch in the window, in pixels, after a scroll far down the cards. */
async function switchTopAfterScroll(canvasElement: HTMLElement, top = 1200) {
	const group = await within(canvasElement).findByRole("group", {
		name: "Period",
	});
	// The page grows when the cards load, so each try scrolls again.
	await waitFor(() => {
		window.scrollTo({ top, behavior: "instant" });
		expect(window.scrollY).toBe(top);
	});
	return group.getBoundingClientRect().top;
}

/**
 * Presses "Quarterly" after a scroll to `top`. Returns the pressed state, and
 * how far the card under the bar moved in the window, in pixels.
 */
async function pressAt(canvasElement: HTMLElement, top: number) {
	await switchTopAfterScroll(canvasElement, top);
	const page = within(canvasElement);
	const cardTops = () =>
		page
			.getAllByRole("region", { name: /^\d/ })
			.map((card) => card.getBoundingClientRect().top);
	const before = cardTops();
	const index = before.filter((cardTop) => cardTop <= 0).length - 1;
	const quarterly = page.getByRole("button", { name: "Quarterly" });
	await userEvent.click(quarterly);
	await waitFor(() =>
		expect(quarterly).toHaveAttribute("aria-pressed", "true"),
	);
	// Scroll anchoring can move the page in a later frame.
	await new Promise((resolve) => setTimeout(resolve, 200));
	return {
		pressed: quarterly.getAttribute("aria-pressed"),
		moved: Math.round(Math.abs(cardTops()[index] - before[index])),
	};
}

/**
 * Play test: Apple's Overview at 1280 px. The reader scrolls down the cards.
 * The Annual / Quarterly switch stays at the top of the window.
 */
export const SwitchStaysInView: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = BAR_PADDING;

		const result = await switchTopAfterScroll(canvasElement);

		await expect(result).toBeCloseTo(expectedResult, 0);
	},
};

/** Play test: NVIDIA's Financials at 320 px, in the dark theme. The switch stays at the top of the window here too. */
export const SwitchStaysInViewOnPhone: Story = {
	parameters: { path: "/companies/NVDA/financials" },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = BAR_PADDING;

		const result = await switchTopAfterScroll(canvasElement);

		await expect(result).toBeCloseTo(expectedResult, 0);
	},
};

/**
 * Play test: Apple's Overview, scrolled far down. A press on "Quarterly" sets
 * the quarterly view, and the card under the switch keeps its place.
 */
export const SwitchKeepsThePlace: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { pressed: "true", moved: 0 };

		const result = await pressAt(canvasElement, 1200);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the same press in the statement table of Apple's Financials. The
 * card keeps its place. The table gets a note at its end, so the cards below it
 * move down by the height of that note.
 */
export const SwitchKeepsThePlaceOnFinancials: Story = {
	parameters: { path: "/companies/AAPL/financials" },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { pressed: "true", moved: 0 };

		const result = await pressAt(canvasElement, 600);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a touch screen, each item of the switch has a tap target 44 px tall. */
export const SwitchHasTallTapTargets: Story = {
	...ON_A_WIDE_TOUCH_SCREEN,
	parameters: {
		...ON_A_WIDE_TOUCH_SCREEN.parameters,
		path: "/companies/AAPL",
	},
	play: async ({ canvasElement }) => {
		const group = await within(canvasElement).findByRole("group", {
			name: "Period",
		});

		const expectedResult = [true, true];

		const result = within(group).getAllByRole("button").map(hitsAboveAndBelow);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's Financials with FY2025 pinned. The reader presses
 * "Quarterly" and "Annual". Escape clears the pin while the focus is still on
 * the switch.
 */
export const EscapeOnTheSwitchClearsThePin: Story = {
	parameters: { path: "/companies/AAPL/financials" },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.click(await page.findByRole("button", { name: /^FY2025/ }));
		await userEvent.click(page.getByRole("button", { name: "Quarterly" }));
		await userEvent.click(page.getByRole("button", { name: "Annual" }));
		await page.findByRole("button", { name: /^FY2025/ });
		const pinned = pinnedHeaders(canvasElement).length;

		const expectedResult = { pinned: 1, afterEscape: 0 };

		await userEvent.keyboard("{Escape}");
		const result = {
			pinned,
			afterEscape: pinnedHeaders(canvasElement).length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple's Financials with FY2025 pinned. Escape on a link outside the tab leaves the pin. */
export const EscapeOutsideTheTabKeepsThePin: Story = {
	parameters: { path: "/companies/AAPL/financials" },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.click(await page.findByRole("button", { name: /^FY2025/ }));
		page.getByRole("link", { name: "Overview" }).focus();

		const expectedResult = 1;

		await userEvent.keyboard("{Escape}");
		const result = pinnedHeaders(canvasElement).length;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a "Data" button under the switch takes the focus. The page
 * scrolls until the switch no longer covers it (WCAG 2.4.11, Focus Not
 * Obscured).
 */
export const FocusClearsTheSwitch: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await switchTopAfterScroll(canvasElement);
		const bar = within(canvasElement).getByRole("group", { name: "Period" })
			.parentElement as HTMLElement;
		const covered = within(canvasElement).getAllByRole("button", {
			name: /data/i,
		})[2];
		window.scrollBy({
			top: covered.getBoundingClientRect().top - 5,
			behavior: "instant",
		});

		const expectedResult = true;

		covered.focus();
		const result =
			covered.getBoundingClientRect().top >= bar.getBoundingClientRect().bottom;

		await expect(result).toBe(expectedResult);
	},
};

/** Apple's Segments at 1280 px, in the light theme. Segments shows no switch. */
export const AppleSegments: Story = {
	parameters: { path: "/companies/AAPL/segments" },
	globals: { ...desktop, theme: "light" },
};

/** Apple's Shareholder returns at 1280 px, in the light theme. */
export const AppleShareholderReturns: Story = {
	parameters: { path: "/companies/AAPL/returns" },
	globals: { ...desktop, theme: "light" },
};

/** Apple's Filings at 1280 px, in the light theme. */
export const AppleFilings: Story = {
	parameters: { path: "/companies/AAPL/filings" },
	globals: { ...desktop, theme: "light" },
};

/** Apple's Overview at 1280 px, in the dark theme. */
export const AppleOverviewDark: Story = {
	globals: { ...desktop, theme: "dark" },
};

/** Apple's Overview at 320 px, in the light theme. */
export const AppleOverviewOnPhone: Story = {
	globals: { ...phone, theme: "light" },
};

/** NVIDIA's Overview at 320 px, in the dark theme. */
export const NvidiaOverviewOnPhone: Story = {
	parameters: { path: "/companies/NVDA" },
	globals: { ...phone, theme: "dark" },
};

/** NVIDIA's Financials at 320 px, in the dark theme. */
export const NvidiaFinancialsOnPhone: Story = {
	parameters: { path: "/companies/NVDA/financials" },
	globals: { ...phone, theme: "dark" },
};

/** NVIDIA's Segments at 320 px, in the dark theme. */
export const NvidiaSegmentsOnPhone: Story = {
	parameters: { path: "/companies/NVDA/segments" },
	globals: { ...phone, theme: "dark" },
};

/** NVIDIA's Shareholder returns at 320 px, in the dark theme. */
export const NvidiaShareholderReturnsOnPhone: Story = {
	parameters: { path: "/companies/NVDA/returns" },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: NVIDIA's Filings at 320 px, in the dark theme. The page does not
 * scroll sideways, because the tab strip scrolls inside itself.
 */
export const NvidiaFilingsOnPhone: Story = {
	parameters: { path: "/companies/NVDA/filings" },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		await within(canvasElement).findByRole("heading", { level: 1 });

		const expectedResult = false;

		const result = document.documentElement.scrollWidth > window.innerWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** NVIDIA's Overview at 1280 px, in the light theme. */
export const NvidiaOverview: Story = {
	parameters: { path: "/companies/NVDA" },
	globals: { ...desktop, theme: "light" },
};

/** A source that never answers, so Financials stays in its loading state. */
const neverAnsweringLayouts: StatementLayoutSource = {
	layouts: () => new Promise(() => {}),
};

/** Holds the room of the footer, so a state that fills only the free space is shorter than the window. */
const withFooterRoom: Decorator = (Story) => (
	<>
		<Story />
		<div className="h-32 shrink-0" />
	</>
);

/** Returns whether the loading state is at least as tall as the window. */
function loadingFillsTheWindow(canvasElement: HTMLElement): boolean {
	const state = within(canvasElement).getByRole("status").parentElement;
	return (
		(state?.getBoundingClientRect().height ?? 0) >=
		document.documentElement.clientHeight
	);
}

/**
 * The company file is still loading, and no mark travels. The state is as tall as the window,
 * so the footer of the site starts below it and does not jump when the company shows.
 */
export const Loading: Story = {
	parameters: { companySource: neverAnsweringSource },
	decorators: [withFooterRoom],
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const result = loadingFillsTheWindow(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** The company file is still loading, at 320 px in the dark theme. */
export const LoadingOnPhone: Story = {
	...Loading,
	globals: { ...phone, theme: "dark" },
};

/**
 * The company file is still loading while the mark travels from the home page. The state fills only the
 * free space, so the travel measures the footer where the visitor sees it.
 */
export const LoadingWhileTraveling: Story = {
	parameters: { companySource: neverAnsweringSource },
	decorators: [
		withFooterRoom,
		(Story) => (
			<PageTravelContext value={alwaysTravelingPage()}>
				<Story />
			</PageTravelContext>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = false;

		const result = loadingFillsTheWindow(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Starts with a running travel, and ends it on a press. */
function EndingTravel({ children }: { children: ReactNode }) {
	const [travel, setTravel] = useState(alwaysTravelingPage);
	return (
		<PageTravelContext value={travel}>
			<button type="button" onClick={() => setTravel(alwaysStillPage())}>
				End the travel
			</button>
			{children}
		</PageTravelContext>
	);
}

/**
 * The company file is still loading after the travel of the mark ends. The state keeps its height, so
 * the mark stays where it landed.
 */
export const LoadingAfterTravel: Story = {
	parameters: { companySource: neverAnsweringSource },
	decorators: [
		withFooterRoom,
		(Story) => (
			<EndingTravel>
				<Story />
			</EndingTravel>
		),
	],
	play: async ({ canvasElement }) => {
		const end = within(canvasElement).getByRole("button", {
			name: "End the travel",
		});

		const expectedResult = false;

		await userEvent.click(end);
		const result = loadingFillsTheWindow(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * The company is there, and the statements of Financials still load. The page stays as tall as the
 * window, so the footer of the site does not show for a moment and jump away.
 */
export const LoadingStatements: Story = {
	parameters: {
		path: "/companies/AAPL/financials",
		statementLayouts: neverAnsweringLayouts,
	},
	globals: desktop,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("status", { name: "Loading statements" });
		const page = canvas.getByRole("region", {
			name: "Financials",
		}).parentElement;

		const expectedResult = true;

		const result =
			(page?.getBoundingClientRect().height ?? 0) >=
			document.documentElement.clientHeight;

		await expect(result).toBe(expectedResult);
	},
};

/** `companies.json` does not list the ticker. */
export const Missing: Story = {
	parameters: { companySource: missingSource },
};

/** The missing state at 320 px. */
export const MissingOnPhone: Story = {
	parameters: { companySource: missingSource },
	globals: phone,
};

/** A title that wraps on a phone has room between its lines. */
export const WrappedTitleHasRoom: Story = {
	parameters: { companySource: missingSource },
	globals: phone,
	play: async ({ canvasElement }) => {
		const expectedResult = 1.25;

		const title = await within(canvasElement).findByRole("heading", {
			level: 1,
		});
		const { lineHeight, fontSize } = getComputedStyle(title);
		const result = Number.parseFloat(lineHeight) / Number.parseFloat(fontSize);

		await expect(result).toBeCloseTo(expectedResult);
	},
};

/** The symbol is not a valid ticker, so the page shows the missing state without a load. */
export const InvalidSymbol: Story = {
	parameters: { path: "/companies/AA..PL" },
};

/**
 * The ticker is valid but the address names no tab of the page. The state
 * links to the company's Overview and does not blame the ticker.
 */
export const MissingTab: Story = {
	parameters: { path: "/companies/AAPL/news" },
};

/** The company file did not load. */
export const Failed: Story = {
	parameters: { companySource: failingSource },
};
