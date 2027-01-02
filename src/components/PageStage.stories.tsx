import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Logo } from "@/components/ui/logo";
import { CompanySourceProvider } from "@/contexts/CompanySourceContext";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import { BUILD_IN_PLAYED_KEY } from "@/lib/brand/buildIn";
import { pageOnDemand } from "@/lib/pages/pageOnDemand";
import type { ScreenerSource } from "@/lib/screener/source";
import HomePage from "@/pages/public/HomePage";
import StockScreener from "@/pages/public/StockScreener";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "@/test/fixtures/company/always-loaded";
import { alwaysLoadedScreenerSource } from "@/test/fixtures/screener/always-loaded";

import Footer from "./Footer";
import { PageStage } from "./PageStage";

const companySource = alwaysLoadedCompanySource();
const companyListSource = alwaysLoadedCompanyListSource();
const screenerSource = alwaysLoadedScreenerSource();

/** The frame of the site with the parts that the travel uses: the small mark, the links, the footer. */
function Frame() {
	return (
		<div className="flex min-h-screen flex-col">
			<header className="flex h-16 items-center gap-6 border-b border-border px-4">
				<Link to="/" aria-label="Arkadic home" data-travel="small-mark">
					<Logo size={36} motion="hover" />
				</Link>
				<Link to="/screener">Screener</Link>
				<Link to="/about">About</Link>
				<Link to="/slow">Slow page</Link>
			</header>
			<main className="flex flex-1 flex-col">
				<PageStage />
			</main>
			<Footer onSendFeedback={() => {}} />
		</div>
	);
}

/** A short page without the search. It names the address that it reads. */
function AboutPage() {
	const { pathname } = useLocation();
	return (
		<div className="flex flex-1 flex-col items-center justify-center">
			<h1>About</h1>
			<p data-testid="address">{pathname}</p>
		</div>
	);
}

/** Ends the wait for the code of `SlowPage`. */
let finishSlowPage = () => {};

/** Makes a page whose code arrives when the story calls `finishSlowPage`. */
function makeSlowPage() {
	return pageOnDemand<object>(
		() =>
			new Promise((resolve) => {
				finishSlowPage = () => resolve({ default: AboutPage });
			}),
	);
}

// The story makes the slow page, because the code of every other page is there before the first story.
let SlowPage: ComponentType = AboutPage;

/** The site with the home page, the screener, and a page without the search. */
function Stage({ source }: { source: ScreenerSource }) {
	return (
		<CompanySourceProvider source={companySource} list={companyListSource}>
			<ScreenerSourceProvider source={source}>
				<MemoryRouter>
					<Routes>
						<Route element={<Frame />}>
							<Route path="/" element={<HomePage />} />
							<Route path="/screener" element={<StockScreener />} />
							<Route path="/about" element={<AboutPage />} />
							<Route path="/slow" element={<SlowPage />} />
						</Route>
					</Routes>
				</MemoryRouter>
			</ScreenerSourceProvider>
		</CompanySourceProvider>
	);
}

/**
 * `PageStage` shows the page of the current route. The mark travels between the
 * home page and every other page. The search travels with it to the screener,
 * and fades on the way to a page without the search. Press "Screener" or
 * "About", then the mark in the header. A press on the way turns the travel
 * around, but a press from "Screener" to "About", or back, stops it.
 */
const meta = {
	title: "Components/PageStage",
	component: PageStage,
	// No docs page: each story is a full page, and a travel finds its parts in the whole document.
	parameters: { layout: "fullscreen" },
	// Each story is the first load of a visit, so the home page builds in.
	beforeEach: () => sessionStorage.removeItem(BUILD_IN_PLAYED_KEY),
	render: () => <Stage source={screenerSource} />,
} satisfies Meta<typeof PageStage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The home page at rest. Press "Screener" to start a travel. */
export const Playground: Story = {};

function press(root: HTMLElement, name: string): Promise<void> {
	return userEvent.click(
		within(root.querySelector("header") as HTMLElement).getByRole("link", {
			name,
		}),
	);
}

/** The pages on the screen, each with whether it takes input. */
function pagesOf(root: HTMLElement): Record<string, boolean> {
	return Object.fromEntries(
		[...root.querySelectorAll<HTMLElement>("[data-page]")].map((page) => [
			page.dataset.page,
			!page.inert,
		]),
	);
}

/** Waits until the travel ended and one page is left. */
async function travelEnded(root: HTMLElement): Promise<void> {
	await waitFor(
		() => {
			if (Object.keys(pagesOf(root)).length !== 1) throw new Error("travels");
		},
		{ timeout: 5000 },
	);
}

/** Holds a running travel at 500 ms. */
async function holdTravel(mark: Element): Promise<void> {
	// The travel starts after two frames, and a hold before that does not last.
	await waitFor(() => {
		if (mark.getAnimations()[0]?.playState !== "running")
			throw new Error("waits");
	});
	for (const animation of document.getAnimations()) {
		animation.pause();
		animation.currentTime = 500;
	}
}

/** On the way, both pages show, and only the one the visitor goes to takes input. */
export const TravelsToTheScreener: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = {
			onTheWay: { "/": false, "/screener": true },
			after: { "/screener": true },
		};

		await press(canvasElement, "Screener");
		const onTheWay = pagesOf(canvasElement);
		await travelEnded(canvasElement);
		const result = { onTheWay, after: pagesOf(canvasElement) };

		await expect(result).toEqual(expectedResult);
	},
};

/** The place of an element, in whole pixels. */
function placeOf(element: Element | null | undefined) {
	const { x, y, width } = (element as Element).getBoundingClientRect();
	return [x, y, width].map(Math.round);
}

/** The large mark and the search end on the exact places of the small mark and of the search of the screener. */
export const LandsOnTheScreener: Story = {
	play: async ({ canvasElement }) => {
		await press(canvasElement, "Screener");
		for (const animation of document.getAnimations()) animation.finish();
		const search = '[data-slot="home-search"]';

		const expectedResult = {
			mark: placeOf(
				canvasElement.querySelector('[data-travel="small-mark"] svg'),
			),
			search: placeOf(
				canvasElement.querySelector(`[data-page="/screener"] ${search}`),
			),
		};

		const result = {
			mark: placeOf(canvasElement.querySelector('[data-travel="mark"]')),
			search: placeOf(canvasElement.querySelector(`[data-page="/"] ${search}`)),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The same places hold on a phone. */
export const LandsOnTheScreenerOnAPhone: Story = {
	...LandsOnTheScreener,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The large mark and the search do not move when the travel home ends, and the small mark is back. */
export const LandsOnTheHomePage: Story = {
	play: async ({ canvasElement }) => {
		await press(canvasElement, "Screener");
		await travelEnded(canvasElement);
		const placesAtHome = () =>
			['[data-travel="mark"]', '[data-page="/"] [data-slot="home-search"]'].map(
				(part) => placeOf(canvasElement.querySelector(part)),
			);

		await press(canvasElement, "Arkadic home");
		const onTheWay = pagesOf(canvasElement);
		for (const animation of document.getAnimations()) animation.finish();
		const landed = placesAtHome();
		await travelEnded(canvasElement);

		const expectedResult = {
			onTheWay: { "/": true, "/screener": false },
			landed: placesAtHome(),
			smallMark: "1",
		};

		const result = {
			onTheWay,
			landed,
			smallMark: getComputedStyle(
				canvasElement.querySelector(
					'[data-travel="small-mark"] svg',
				) as Element,
			).opacity,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The way home lands on a phone too. */
export const LandsOnTheHomePageOnAPhone: Story = {
	...LandsOnTheHomePage,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** On the way to a page without the search, the mark lands in the header, the search is gone, and the footer stays. */
export const TravelsToAPageWithoutTheSearch: Story = {
	play: async ({ canvasElement }) => {
		const heading = () =>
			canvasElement.querySelector('[data-page="/about"] h1');
		const opacityOf = (part: string) =>
			getComputedStyle(canvasElement.querySelector(part) as Element).opacity;

		await press(canvasElement, "About");
		const onTheWay = pagesOf(canvasElement);
		for (const animation of document.getAnimations()) animation.finish();
		const landed = {
			mark: placeOf(canvasElement.querySelector('[data-travel="mark"]')),
			search: opacityOf('[data-page="/"] [data-slot="home-search"]'),
			footer: placeOf(canvasElement.querySelector("footer")),
			footerOpacity: opacityOf("footer"),
			heading: placeOf(heading()),
		};
		const smallMark = placeOf(
			canvasElement.querySelector('[data-travel="small-mark"] svg'),
		);
		await travelEnded(canvasElement);

		const expectedResult = {
			onTheWay: { "/": false, "/about": true },
			landed: {
				mark: smallMark,
				search: "0",
				footer: placeOf(canvasElement.querySelector("footer")),
				footerOpacity: "1",
				heading: placeOf(heading()),
			},
		};

		const result = { onTheWay, landed };

		await expect(result).toEqual(expectedResult);
	},
};

/** The same places hold on a phone. */
export const TravelsToAPageWithoutTheSearchOnAPhone: Story = {
	...TravelsToAPageWithoutTheSearch,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** On the way home, the page the visitor left still reads its own address, so it changes nothing. */
export const KeepsTheAddressOfTheLeavingPage: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = {
			onTheWay: { "/": true, "/about": false },
			address: "/about",
			after: { "/": true },
		};

		await press(canvasElement, "About");
		await travelEnded(canvasElement);
		await press(canvasElement, "Arkadic home");
		const onTheWay = pagesOf(canvasElement);
		const address = within(canvasElement).getByTestId("address").textContent;
		await travelEnded(canvasElement);
		const result = { onTheWay, address, after: pagesOf(canvasElement) };

		await expect(result).toEqual(expectedResult);
	},
};

/** A press on the way turns the travel around from the place it is at, and the home page keeps its state. */
export const TurnsAround: Story = {
	play: async ({ canvasElement }) => {
		const field = canvasElement.querySelector("input");
		const mark = canvasElement.querySelector('[data-travel="mark"]') as Element;
		const widthOfMark = () => mark.getBoundingClientRect().width;

		const expectedResult = {
			onTheWay: { "/": true, "/screener": false },
			startsWhereItWas: true,
			after: { "/": true },
			keepsField: true,
		};

		await press(canvasElement, "Screener");
		await holdTravel(mark);
		const before = widthOfMark();
		await press(canvasElement, "Arkadic home");
		const startsWhereItWas = Math.abs(widthOfMark() - before) < 8;
		const onTheWay = pagesOf(canvasElement);
		await travelEnded(canvasElement);
		const result = {
			onTheWay,
			startsWhereItWas,
			after: pagesOf(canvasElement),
			keepsField: canvasElement.querySelector("input") === field,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The pages on the screen when the source starts to read its file. */
let pagesAtRead: string[] = [];

/** The screener reads its file only after the travel ends, so the read takes no frame of it. */
export const ReadsTheFileAfterTheTravel: Story = {
	render: () => (
		<Stage
			source={{
				load: async (options) => {
					await options?.beforeRead?.();
					pagesAtRead = Object.keys(pagesOf(document.body));
					return screenerSource.load();
				},
			}}
		/>
	),
	play: async ({ canvasElement }) => {
		pagesAtRead = [];

		const expectedResult = ["/screener"];

		await press(canvasElement, "Screener");
		await travelEnded(canvasElement);
		await waitFor(() => {
			if (pagesAtRead.length === 0) throw new Error("waits");
		});
		const result = pagesAtRead;

		await expect(result).toEqual(expectedResult);
	},
};

/** A change of page that leaves the focus in the search, such as the Back button, travels too. */
export const TravelsWithAFocusedSearch: Story = {
	play: async ({ canvasElement }) => {
		const header = within(canvasElement.querySelector("header") as HTMLElement);

		const expectedResult = {
			onTheWay: { "/": false, "/screener": true },
			after: { "/screener": true },
		};

		canvasElement.querySelector("input")?.focus();
		// The ring of the search starts to move in the next frame.
		await new Promise((resolve) => setTimeout(resolve, 100));
		// Like the Back button, `click` moves no focus.
		header.getByRole("link", { name: "Screener" }).click();
		await waitFor(() => {
			if (!pagesOf(canvasElement)["/screener"]) throw new Error("waits");
		});
		const onTheWay = pagesOf(canvasElement);
		await travelEnded(canvasElement);
		const result = { onTheWay, after: pagesOf(canvasElement) };

		await expect(result).toEqual(expectedResult);
	},
};

/** If a sheet is open, the Back button changes the page at once, because the sheet covers the travel. */
export const ChangesAtOnceWithAnOpenSheet: Story = {
	play: async ({ canvasElement }) => {
		const header = within(canvasElement.querySelector("header") as HTMLElement);

		const expectedResult = { pages: { "/": true }, sheets: 0 };

		await press(canvasElement, "Screener");
		await travelEnded(canvasElement);
		await userEvent.click(
			(await within(canvasElement).findAllByText(/microsoft/i))[0],
		);
		await within(document.body).findByRole("dialog");
		// Like the Back button, `click` reaches the page behind the sheet.
		header.getByRole("link", { name: "Arkadic home", hidden: true }).click();
		await waitFor(() => {
			if (!pagesOf(canvasElement)["/"]) throw new Error("waits");
		});
		const result = {
			pages: pagesOf(canvasElement),
			sheets: document.querySelectorAll('[role="dialog"]').length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A press on the mark closes an open filter menu, and the travel runs. */
export const TravelsWhenAPressClosesAMenu: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { "/": true, "/screener": false };

		await press(canvasElement, "Screener");
		await travelEnded(canvasElement);
		await within(canvasElement).findAllByText(/microsoft/i);
		const filters = within(canvasElement).getByRole("group", {
			name: "Filters",
		});
		await userEvent.click(
			within(filters).getByRole("button", { name: "Net debt" }),
		);
		await within(document.body).findByRole("dialog");
		await press(canvasElement, "Arkadic home");
		await waitFor(() => {
			if (!pagesOf(canvasElement)["/"]) throw new Error("waits");
		});
		const result = pagesOf(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** A press right after the first one, before the travel starts, turns it around too. */
export const TurnsAroundAtOnce: Story = {
	play: async ({ canvasElement }) => {
		const header = within(canvasElement.querySelector("header") as HTMLElement);
		const presses = [
			["Screener", "/screener"],
			["Arkadic home", "/"],
			["Screener", "/screener"],
		];

		const expectedResult = { "/screener": true };

		for (const [name, path] of presses) {
			header.getByRole("link", { name }).click();
			// Waits for the page only, so the next press comes before the travel starts.
			while (!pagesOf(canvasElement)[path])
				await new Promise((resolve) => setTimeout(resolve, 0));
		}
		await travelEnded(canvasElement);
		const result = pagesOf(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** On the way home, a press that leads to a third page turns the travel around to that page. */
export const TurnsAroundToAThirdPage: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = {
			onTheWay: { "/": false, "/about": true },
			startsWhereItWas: true,
			after: { "/about": true },
		};

		await press(canvasElement, "Screener");
		await travelEnded(canvasElement);
		await press(canvasElement, "Arkadic home");
		const mark = canvasElement.querySelector('[data-travel="mark"]') as Element;
		const widthOfMark = () => mark.getBoundingClientRect().width;
		await holdTravel(mark);
		const before = widthOfMark();
		await press(canvasElement, "About");
		const startsWhereItWas = Math.abs(widthOfMark() - before) < 8;
		const onTheWay = pagesOf(canvasElement);
		await travelEnded(canvasElement);
		const result = {
			onTheWay,
			startsWhereItWas,
			after: pagesOf(canvasElement),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** On the way from the home page, a press that leads to a third page stops the travel, and the header and the footer rest. */
export const StopsForAnotherPage: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { pages: { "/about": true }, opacity: ["1", "1"] };

		await press(canvasElement, "Screener");
		await new Promise((resolve) => setTimeout(resolve, 300));
		await press(canvasElement, "About");
		await waitFor(() =>
			within(canvasElement).getByText("About", { selector: "h1" }),
		);
		const result = {
			pages: pagesOf(canvasElement),
			opacity: ['[data-travel="small-mark"] svg', "footer"].map(
				(part) =>
					getComputedStyle(canvasElement.querySelector(part) as Element)
						.opacity,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * The home page stays alone on the screen while the browser loads the code of the next page. The
 * travel starts when the code is there.
 */
export const WaitsForTheCodeOfThePage: Story = {
	// A page keeps its code, so each run needs a new page.
	beforeEach: () => {
		SlowPage = makeSlowPage();
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { during: { "/": true }, after: { "/slow": true } };

		// `userEvent` runs in `act`, and React then never renders the page that waited for its code.
		within(canvasElement).getByRole("link", { name: "Slow page" }).click();
		await new Promise((resolve) => setTimeout(resolve, 300));
		const during = pagesOf(canvasElement);
		finishSlowPage();
		await within(canvasElement).findByTestId("address");
		await travelEnded(canvasElement);
		const result = { during, after: pagesOf(canvasElement) };

		await expect(result).toEqual(expectedResult);
	},
};
