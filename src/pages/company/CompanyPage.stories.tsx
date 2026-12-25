import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../../contexts/CompanySourceContext";
import type { CompanySource } from "../../lib/company/source";
import { alwaysFailingCompanySource } from "../../test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanySource,
	alwaysLoadedStatementLayoutSource,
} from "../../test/fixtures/company/always-loaded";
import { alwaysMissingCompanySource } from "../../test/fixtures/company/always-missing";
import CompanyPage from "./CompanyPage";

/** A source that never answers, so the page stays in its loading state. */
const neverAnsweringSource: CompanySource = {
	load: () => new Promise(() => {}),
};
const loadedSource = alwaysLoadedCompanySource();
const loadedLayouts = alwaysLoadedStatementLayoutSource();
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
	},
	decorators: [
		(Story, { parameters }) => (
			<CompanySourceProvider
				source={parameters.companySource}
				layouts={loadedLayouts}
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

/** The top of the Annual / Quarterly switch in the window, in pixels, after a scroll far down the cards. */
async function switchTopAfterScroll(canvasElement: HTMLElement) {
	const page = within(canvasElement);
	const group = await page.findByRole("group", { name: "Period" });
	await page.findAllByRole("region");
	window.scrollTo({ top: 1500, behavior: "instant" });
	await waitFor(() => expect(window.scrollY).toBeGreaterThan(1000));
	return group.getBoundingClientRect().top;
}

/**
 * Play test: Apple's Overview at 1280 px. The reader scrolls down the cards.
 * The Annual / Quarterly switch stays at the top of the window.
 */
export const SwitchStaysInView: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = 9;

		const result = await switchTopAfterScroll(canvasElement);

		await expect(result).toBeCloseTo(expectedResult, 0);
	},
};

/** Play test: NVIDIA's Financials at 320 px, in the dark theme. The switch stays at the top of the window here too. */
export const SwitchStaysInViewOnPhone: Story = {
	parameters: { path: "/companies/NVDA/financials" },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = 9;

		const result = await switchTopAfterScroll(canvasElement);

		await expect(result).toBeCloseTo(expectedResult, 0);
	},
};

/**
 * Play test: Apple's Overview, scrolled far down. A press on "Quarterly" sets
 * the quarterly view, and the page keeps its place.
 */
export const SwitchKeepsThePlace: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await switchTopAfterScroll(canvasElement);
		const before = window.scrollY;
		const quarterly = within(canvasElement).getByRole("button", {
			name: "Quarterly",
		});

		const expectedResult = { pressed: "true", moved: false };

		await userEvent.click(quarterly);
		await waitFor(() =>
			expect(quarterly).toHaveAttribute("aria-pressed", "true"),
		);
		const result = {
			pressed: quarterly.getAttribute("aria-pressed"),
			moved: Math.abs(window.scrollY - before) > 1,
		};

		await expect(result).toEqual(expectedResult);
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

/** The company file is still loading. */
export const Loading: Story = {
	parameters: { companySource: neverAnsweringSource },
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
