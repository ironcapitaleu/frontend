import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, useLocation } from "react-router";
import type * as React from "react";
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
import { COMPANY_TABS, findTab } from "../../../lib/company/tabs";
import { tapHeights } from "../../../test/cardControls";
import { alphabetWithParts } from "../../../test/fixtures/company/alphabet-with-parts";
import { alwaysFailingValueOriginSource } from "../../../test/fixtures/company/always-failing";
import { appleWithProducts } from "../../../test/fixtures/company/apple-with-products";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	appleSegmentOriginSource,
	oneFilingOriginSource,
} from "../../../test/fixtures/company/segment-origins";
import {
	jpmorganCompanyFile,
	jpmorganWithSegments,
	travelersCompanyFile,
} from "../../../test/fixtures/company/template-company-files";
import {
	customerListSource,
	manyLargeCustomers,
	onlyDependentCompanies,
	onlyLargeCustomers,
	withDependentCompanies,
	withLargeCustomers,
} from "../../../test/fixtures/company/with-large-customers";
import { clippedLabels, overlappingLabels } from "../../../test/flowLabels";
import { ON_A_WIDE_TOUCH_SCREEN } from "../../../test/touchScreens";
import { savedImage } from "../../../test/savedImage";
import { NO_PRODUCT_INCOME } from "./segmentCards";
import { BACK_TO_SEGMENTS, NO_SEGMENTS, SegmentsPanel } from "./SegmentsPanel";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);
const bank = parseCompanyFile(jpmorganCompanyFile);
const bankWithSegments = parseCompanyFile(jpmorganWithSegments);
const insurer = parseCompanyFile(travelersCompanyFile);
const oneSegment: CompanyFile = {
	...appleWithProducts(),
	segments: {
		...appleWithProducts().segments,
		segments: appleWithProducts().segments.segments.filter(
			({ axis, name }) => axis === "product" || name === "Americas",
		),
	},
};
const LONG_SEGMENT_NAME =
	"Subscriptions, platforms, and devices, including hardware and content sales";
const longSegmentName: CompanyFile = {
	...apple,
	segments: {
		...apple.segments,
		segments: apple.segments.segments.map((segment) =>
			segment.name === "Americas"
				? { ...segment, name: LONG_SEGMENT_NAME }
				: segment,
		),
	},
};
const withoutSegments = parseCompanyFile({
	...minimalCompanyFile(),
	segments: { fiscal_year_ends: [], segments: [] },
});

/** The widths of DESIGN.md §8: a phone at 390 px and a desktop at 1280 px. A tablet at 1024 px is the narrowest screen with two columns. */
const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	tablet: {
		name: "Tablet",
		styles: { width: "1024px", height: "768px" },
		type: "tablet",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "phone", isRotated: false } };

/** The panel at the address that its switch opened, as on the company page. */
function PanelAtAddress(args: React.ComponentProps<typeof SegmentsPanel>) {
	const { pathname } = useLocation();
	// The story has no symbol in its address, so the part after the symbol starts at the tab.
	const opened = findTab(pathname.replace(/^.*(?=segments)/, ""));
	return (
		<SegmentsPanel
			{...args}
			tab={opened?.key === "segments" ? opened : args.tab}
		/>
	);
}

/**
 * Segments cards 3.1 to 3.5 on the gold company files, and cards 3.6 and 3.7 on made-up
 * customers. Apple reports five regions, Meta and Alphabet report segments that
 * lose money, and NVIDIA and Alphabet renamed their segments. Each company
 * shows in both themes at 1280 px and at 390 px.
 */
const meta: Meta<typeof SegmentsPanel> = {
	title: "Pages/CompanyPage/SegmentsPanel",
	component: SegmentsPanel,
	tags: ["autodocs"],
	args: {
		tab: COMPANY_TABS[2],
		file: apple,
		period: "annual",
	},
	render: (args) => <PanelAtAddress {...args} />,
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<CompanySourceProvider list={customerListSource}>
				<MemoryRouter>
					<div className="p-4">
						<Story />
					</div>
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SegmentsPanel>;

/**
 * Waits until the period axis of `card` prints `latest`, the latest period,
 * and returns its labels. The wait skips a render at an interim width.
 */
function periodLabels(card: HTMLElement, latest: string): Promise<string[]> {
	return waitFor(() => {
		const labels = [
			...card.querySelectorAll(".recharts-xAxis-tick-labels text"),
		].map((label) => label.textContent ?? "");
		if (labels.at(-1) !== latest) {
			throw new Error(`The period axis does not end on ${latest}`);
		}
		return labels;
	});
}

/** Returns the names of the rows of card 3.3. */
function tableRows(canvasElement: HTMLElement): string[] {
	const card = within(canvasElement).getByRole("region", {
		name: "3.3 Latest Fiscal Year by Segment",
	});
	return within(card)
		.getAllByRole("rowheader")
		.map((cell) => cell.textContent ?? "");
}

/** Play test: Apple at 1280 px, in the light theme. The card titles are those of DESIGN.md §8. */
export const Apple: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"3.1 Revenue by Segment",
			"3.2 Operating Income by Segment",
			"3.3 Latest Fiscal Year by Segment",
			"3.4 Operating Margin by Segment",
			"3.5 Revenue Flow by Segment",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the dark theme. "Geographic" swaps the five
 * business regions for the three countries of the file.
 */
export const AppleDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = ["Other Countries", "United States", "China"];

		await userEvent.click(canvas.getByRole("button", { name: "Geographic" }));
		const result = tableRows(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

const appleFacts = appleSegmentOriginSource();
const withAppleFacts: Story["decorators"] = [
	(Story) => (
		<CompanySourceProvider list={customerListSource} origins={appleFacts}>
			<Story />
		</CompanySourceProvider>
	),
];

/** Returns the value at the top of the view of the filed facts. */
function valueIn(sheet: HTMLElement) {
	return sheet.querySelector('[aria-live="polite"]')?.textContent;
}

/** Play test: a click on a bar of card 3.1 opens the filed fact of that segment and year, at 1280 px. */
export const FactsOfABar: Story = {
	globals: { ...desktop, theme: "light" },
	decorators: withAppleFacts,
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "3.1 Revenue by Segment",
		});
		const lastYear = apple.segments.fiscalYears.length - 1;

		const expectedResult = [
			"Business segments: Americas, Consolidation items: OperatingSegments",
			"$198,083,000,000",
		];

		const bar = await waitFor(() => {
			const mark = card.querySelector(
				`[data-mark][data-series="0"][data-period="${lastYear}"]`,
			);
			if (!mark) throw new Error("The bar has not drawn yet");
			return mark;
		});
		const { left, top, width, height } = bar.getBoundingClientRect();
		fireEvent.click(bar, {
			clientX: left + width / 2,
			clientY: top + height / 2,
		});
		const sheet = await screen.findByRole("dialog");
		const segment = await within(sheet).findByText(/^Business segments/);
		const result = [segment.textContent, valueIn(sheet)];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the "Facts" button of card 3.4 opens the latest margin of the first segment, at 390 px in the dark theme. */
export const FactsOfAMarginOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
	decorators: withAppleFacts,
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "3.4 Operating Margin by Segment",
		});

		const expectedResult = ["Americas, FY2026", "43.4%"];

		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const sheet = await screen.findByRole("dialog");
		await within(sheet).findAllByText("Facts that count");
		const title = within(sheet).getByRole("heading", { level: 2 });
		const result = [title.textContent, valueIn(sheet)];

		await expect(result).toEqual(expectedResult);
	},
};

const oneFiling = oneFilingOriginSource(apple);
const withOneFiling: Story["decorators"] = [
	(Story) => (
		<CompanySourceProvider list={customerListSource} origins={oneFiling}>
			<Story />
		</CompanySourceProvider>
	),
];

/** Play test: "Save as image" of card 3.1 saves a PNG image 1600 pixels wide, at 1280 px in the light theme. */
export const SavedImage: Story = {
	globals: { ...desktop, theme: "light" },
	decorators: withOneFiling,
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-revenue-by-segment.png",
			type: "image/png",
			width: 1600,
			title: "Revenue by Segment · FY2015 to FY2026 · USD",
			source: "Source: 1 annual report (10-K) filed with the SEC in 2026",
		};

		const { name, type, width, title, source } = await savedImage(
			canvasElement,
			/^3\.1/,
		);
		const result = { name, type, width, title, source };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px in the dark theme, card 3.4 saves an image of the same width. */
export const SavedImageOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
	decorators: withOneFiling,
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-operating-margin-by-segment.png",
			type: "image/png",
			width: 1600,
			title:
				"Operating Margin by Segment · FY2015 to FY2026 · share of revenue",
			source: "Source: 1 annual report (10-K) filed with the SEC in 2026",
		};

		const { name, type, width, title, source } = await savedImage(
			canvasElement,
			/^3\.4/,
		);
		const result = { name, type, width, title, source };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: if the facts do not load, card 3.1 still saves its image, and the picture claims no count of filings. */
export const SavedImageWithoutFacts: Story = {
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story) => (
			<CompanySourceProvider
				list={customerListSource}
				origins={alwaysFailingValueOriginSource()}
			>
				<Story />
			</CompanySourceProvider>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-revenue-by-segment.png",
			type: "image/png",
			width: 1600,
			title: "Revenue by Segment · FY2015 to FY2026 · USD",
			source: "Source: SEC filings",
		};

		const { name, type, width, title, source } = await savedImage(
			canvasElement,
			/^3\.1/,
		);
		const result = { name, type, width, title, source };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: in the geographic view, the title and the file name of the image say so, at 1280 px. */
export const SavedImageOfGeographicSegments: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-revenue-by-geographic-segment.png",
			title: "Revenue by Geographic Segment · FY2024 to FY2026 · USD",
		};

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Geographic" }),
		);
		const { name, title } = await savedImage(canvasElement, /^3\.1/);
		const result = { name, title };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: in the view of the parts of Google Services, the title and the file name of the image name that segment, at 1280 px. */
export const SavedImageOfBusinessLines: Story = {
	args: { file: alphabetWithParts() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "GOOGL-revenue-by-business-line-of-google-services.png",
			title: "Revenue by Business Line of Google Services",
		};

		await userEvent.click(
			within(canvasElement).getByRole("button", {
				name: "4 business lines of Google Services",
			}),
		);
		const { name, title } = await savedImage(canvasElement, /^3\.1/);
		const result = { name, title: title?.split(" · ")[0] };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: cards 3.1, 3.2, 3.4, and 3.5 show "Save as image" with the chart, and keep it with the table. */
export const SaveButtonOnEachChart: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const cardsWithButton = () =>
			canvas
				.getAllByRole("region")
				.filter((card) =>
					within(card).queryByRole("button", { name: "Save as image" }),
				)
				.map((card) => within(card).getByRole("heading").textContent);
		const cards = [
			"3.1 Revenue by Segment",
			"3.2 Operating Income by Segment",
			"3.4 Operating Margin by Segment",
			"3.5 Revenue Flow by Segment",
		];

		const expectedResult = { withChart: cards, withTable: cards };

		const withChart = cardsWithButton();
		for (const button of canvas.getAllByRole("button", { name: "Data" })) {
			await userEvent.click(button);
		}
		const result = { withChart, withTable: cardsWithButton() };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on the "Product" axis, the cards without values show no "Save as image", at 1280 px. */
export const NoSaveButtonWithoutValues: Story = {
	args: { file: appleWithProducts() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = [
			"3.1 Revenue by Product",
			"3.5 Revenue Flow by Product",
		];

		await userEvent.click(canvas.getByRole("button", { name: "Product" }));
		const result = canvas
			.getAllByRole("region")
			.filter((card) =>
				within(card).queryByRole("button", { name: "Save as image" }),
			)
			.map((card) => within(card).getByRole("heading").textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: in two columns at 1024 px, the titles of cards 3.1 and 3.2 keep one line, so their charts start at the same height. */
export const ChartsLevelInTwoNarrowColumns: Story = {
	globals: {
		viewport: { value: "tablet", isRotated: false },
		theme: "light",
	},
	play: async ({ canvasElement }) => {
		const topsOfTitleAndChart = (name: RegExp) => {
			const card = within(canvasElement).getByRole("region", { name });
			const chart = card.querySelector(".recharts-wrapper");
			if (chart === null) throw new Error("The chart has not drawn yet");
			return {
				titleHeight: within(card).getByRole("heading").offsetHeight,
				chartTop: Math.round(chart.getBoundingClientRect().top),
			};
		};

		const expectedResult = await waitFor(() => topsOfTitleAndChart(/^3\.1/));

		const result = await waitFor(() => topsOfTitleAndChart(/^3\.2/));

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: after a press on "Geographic", "Facts" of card 3.1 opens the latest revenue of the first geographic segment, at 1280 px. */
export const FactsOfAGeographicSegment: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = ["Other Countries, FY2026", "$228,710,000,000"];

		await userEvent.click(canvas.getByRole("button", { name: "Geographic" }));
		const card = canvas.getByRole("region", {
			name: "3.1 Revenue by Segment",
		});
		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const sheet = await screen.findByRole("dialog");
		const title = within(sheet).getByRole("heading", { level: 2 });
		const result = [title.textContent, valueIn(sheet)];

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: "Facts" of card 3.1 opens the latest revenue of the first business line of Google Services, at 1280 px. */
export const FactsOfABusinessLine: Story = {
	args: { file: alphabetWithParts() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "$220,000,000,000";

		await userEvent.click(
			canvas.getByRole("button", {
				name: "4 business lines of Google Services",
			}),
		);
		const card = canvas.getByRole("region", {
			name: "3.1 Revenue by Business Line",
		});
		await userEvent.click(within(card).getByRole("button", { name: "Facts" }));
		const result = valueIn(await screen.findByRole("dialog"));

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: Meta with made-up customers at 1280 px, in the light theme. Card 3.6 follows the flow. */
export const LargeCustomers: Story = {
	args: { file: manyLargeCustomers() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "3.6 Large Customers";

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.at(-1)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a company with a flow and without large customers, at 1280 px. The numbers have no gap. */
export const DependentCompaniesWithoutCustomers: Story = {
	args: { file: withDependentCompanies() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"3.5 Revenue Flow by Segment",
			"3.6 Companies That Rely on EXAMPLE CORP",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.slice(-2)
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a bank with made-up customers and no segments, at 1280 px. The customers follow the flow. */
export const BankWithCustomers: Story = {
	args: {
		file: { ...bank, largeCustomers: withLargeCustomers().largeCustomers },
	},
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"3.1 Revenue Flow by Source",
			"3.2 Large Customers",
		];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a segment with an operating income alone and made-up customers, at 1280 px. It has no flow, so the customers are card 3.5. */
export const CustomersWithoutFlow: Story = {
	args: {
		file: {
			...withLargeCustomers(),
			segments: {
				...apple.segments,
				segments: apple.segments.segments
					.filter(({ axis }) => axis === "business")
					.slice(0, 1)
					.map((segment) => ({
						...segment,
						revenue: segment.revenue.map(() => null),
					})),
			},
		},
	},
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "3.5 Large Customers";

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.at(-1)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: made-up companies that name a company without segments, at 1280 px. Their card is the first one. */
export const DependentCompaniesWithoutSegments: Story = {
	args: { file: onlyDependentCompanies() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["3.1 Companies That Rely on EXAMPLE CORP"];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a company with made-up customers and no segments at 390 px, in the dark theme. */
export const LargeCustomersWithoutSegmentsDark: Story = {
	args: { file: onlyLargeCustomers() },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["3.1 Large Customers"];

		const result = within(canvasElement)
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple with made-up products at 1280 px, in the light theme.
 * "Product" titles the cards by product, and cards 3.2, 3.3, and 3.4 note that
 * companies report no operating income per product.
 */
export const AppleProducts: Story = {
	args: { file: appleWithProducts() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = {
			headings: [
				"3.1 Revenue by Product",
				"3.2 Operating Income by Product",
				"3.3 Latest Fiscal Year by Product",
				"3.4 Operating Margin by Product",
				"3.5 Revenue Flow by Product",
			],
			notes: 3,
			columns: ["Product", "Revenue"],
		};

		await userEvent.click(canvas.getByRole("button", { name: "Product" }));
		const result = {
			headings: canvas
				.getAllByRole("heading", { level: 2 })
				.map((heading) => heading.textContent),
			notes: canvas.getAllByText(NO_PRODUCT_INCOME).length,
			columns: canvas
				.getAllByRole("columnheader")
				.map((header) => header.textContent),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple with made-up products at 390 px, in the dark theme. "Product" shows the cards of the products. */
export const AppleProductsOnPhoneDark: Story = {
	args: { file: appleWithProducts() },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "3.1 Revenue by Product";

		await userEvent.click(canvas.getByRole("button", { name: "Product" }));
		const result = canvas.getAllByRole("heading", { level: 2 })[0].textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Alphabet with made-up parts of Google Services at 1280 px, in the
 * light theme. "4 business lines" in card 3.3 opens the cards of the parts of Google
 * Services without cards 3.6 and 3.7, and the back button returns to the business segments.
 */
export const AlphabetParts: Story = {
	args: {
		file: {
			...alphabetWithParts(),
			largeCustomers: withLargeCustomers().largeCustomers,
			dependentCompanies: withDependentCompanies().dependentCompanies,
		},
	},
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);

		await step("open the parts of Google Services", async () => {
			const expectedResult = [
				"Business lines of Google Services",
				"3.1 Revenue by Business Line",
				"3.2 Operating Income by Business Line",
				"3.3 Latest Fiscal Year by Business Line",
				"3.4 Operating Margin by Business Line",
				"3.5 Revenue Flow by Business Line",
			];

			await userEvent.click(
				canvas.getByRole("button", {
					name: "4 business lines of Google Services",
				}),
			);
			const result = canvas
				.getAllByRole("heading", { level: 2 })
				.map((heading) => heading.textContent);

			await expect(result).toEqual(expectedResult);
		});

		await step("focus the title of the parts", async () => {
			const expectedResult = canvas.getByRole("heading", {
				level: 2,
				name: "Business lines of Google Services",
			});

			const result = document.activeElement;

			await expect(result).toBe(expectedResult);
		});

		await step("return to the business segments", async () => {
			const expectedResult = [
				"3.1 Revenue by Segment",
				"3.6 Large Customers",
				"3.7 Companies That Rely on ALPHABET INC.",
			];

			await userEvent.click(
				canvas.getByRole("button", { name: BACK_TO_SEGMENTS }),
			);
			const headings = canvas
				.getAllByRole("heading", { level: 2 })
				.map((heading) => heading.textContent);
			const result = [headings[0], ...headings.slice(-2)];

			await expect(result).toEqual(expectedResult);
		});

		await step("focus the button of the segment that was left", async () => {
			const expectedResult = canvas.getByRole("button", {
				name: "4 business lines of Google Services",
			});

			const result = document.activeElement;

			await expect(result).toBe(expectedResult);
		});
	},
};

/**
 * Play test: Alphabet with made-up parts at 1280 px, in the dark theme. Two
 * presses of "Revenue" sort card 3.3 ascending, and the parts of Google
 * Services open with no sort.
 */
export const AlphabetPartsResetSort: Story = {
	args: { file: alphabetWithParts() },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);

		await step("sort by revenue, smallest first", async () => {
			const expectedResult = "ascending";

			const sortHead = within(
				canvas.getByRole("columnheader", { name: "Revenue" }),
			).getByRole("button");
			await userEvent.click(sortHead);
			await userEvent.click(sortHead);
			const result = canvas
				.getByRole("columnheader", { name: "Revenue" })
				.getAttribute("aria-sort");

			await expect(result).toBe(expectedResult);
		});

		await step("open the parts with no sort", async () => {
			const expectedResult = null;

			await userEvent.click(
				canvas.getByRole("button", {
					name: "4 business lines of Google Services",
				}),
			);
			const result = canvas
				.getByRole("columnheader", { name: "Revenue" })
				.getAttribute("aria-sort");

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Play test: Alphabet with made-up parts at 390 px, in the dark theme. The parts of Google Services open. */
export const AlphabetPartsOnPhoneDark: Story = {
	args: { file: alphabetWithParts() },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "Business lines of Google Services";

		await userEvent.click(
			canvas.getByRole("button", {
				name: "4 business lines of Google Services",
			}),
		);
		const result = canvas.getAllByRole("heading", { level: 2 })[0].textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px, in the light theme. "Operating margin" sorts
 * card 3.3 by margin, largest first, and marks the column as descending. A
 * switch to Geographic and back to Business resets the sort.
 */
export const AppleSortedByMargin: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);

		await step("sort by margin, largest first", async () => {
			const expectedResult = [
				"Japan",
				"Rest of Asia Pacific",
				"Europe",
				"Americas",
				"Greater China",
			];

			await userEvent.click(
				canvas.getByRole("button", { name: "Operating margin" }),
			);
			const result = tableRows(canvasElement);

			await expect(result).toEqual(expectedResult);
		});

		await step("mark the sorted column", async () => {
			const expectedResult = "descending";

			const result = canvas
				.getByRole("columnheader", { name: "Operating margin" })
				.getAttribute("aria-sort");

			await expect(result).toBe(expectedResult);
		});

		await step("reset the sort on a switch of the axis", async () => {
			const expectedResult = null;

			await userEvent.click(canvas.getByRole("button", { name: "Geographic" }));
			await userEvent.click(canvas.getByRole("button", { name: "Business" }));
			const result = canvas
				.getByRole("columnheader", { name: "Operating margin" })
				.getAttribute("aria-sort");

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Apple at 390 px, in the light theme. */
export const AppleOnPhone: Story = {
	globals: { ...phone, theme: "light" },
};

/** Play test: the picker of the fiscal year is at least 44 px tall at 390 px. */
export const PickerOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const picker = await within(canvasElement).findByRole("combobox", {
			name: "Fiscal year of the flow",
		});

		const expectedResult = true;

		const result = picker.getBoundingClientRect().height >= 44;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a long segment name, at 390 px. The row label of card 3.3 wraps, so it leaves room for the figures. */
export const LeavesRoomForTheFigures: Story = {
	args: { file: longSegmentName },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const card = within(
			await within(canvasElement).findByRole("region", {
				name: "3.3 Latest Fiscal Year by Segment",
			}),
		);
		const label = card.getByRole("rowheader", { name: LONG_SEGMENT_NAME });
		const result =
			label.getBoundingClientRect().width < (window.innerWidth * 2) / 3;

		await expect(result).toBe(expectedResult);
	},
};

/** Apple at 390 px, in the dark theme. */
export const AppleOnPhoneDark: Story = {
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Meta at 1280 px, in the light theme. Reality Labs loses money,
 * so its margin in card 3.3 is negative.
 */
export const MetaPlatforms: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "3.3 Latest Fiscal Year by Segment",
		});

		const expectedResult = "−869.6%";

		const row = within(card).getByRole("rowheader", { name: "Reality Labs" })
			.parentElement as HTMLElement;
		const result = within(row).getAllByRole("cell")[2].textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Meta at 1280 px, in the light theme. Card 3.4 draws Reality
 * Labs on the lower bound of its axis, and the legend names the bound.
 */
export const MetaPlatformsBoundedMargins: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "3.4 Operating Margin by Segment",
		});

		const expectedResult = true;

		const result = await waitFor(() => {
			if (card.querySelector('[data-marker="below"]') === null) {
				throw new Error("No off-scale marker has drawn yet");
			}
			return within(card).queryByText(/^Below −100%$/) !== null;
		});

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
 * Play test: NVIDIA at 1280 px, in the light theme. The segments of FY2019
 * and later come first, and card 3.3 lists only the two that report in
 * FY2026.
 */
export const Nvidia: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["Compute & Networking", "Graphics"];

		const result = tableRows(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** NVIDIA at 1280 px, in the dark theme. */
export const NvidiaDark: Story = {
	args: { file: nvidia },
	globals: { ...desktop, theme: "dark" },
};

/** NVIDIA at 390 px, in the light theme. */
export const NvidiaOnPhone: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "light" },
};

/** NVIDIA at 390 px, in the dark theme. */
export const NvidiaOnPhoneDark: Story = {
	args: { file: nvidia },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Alphabet at 1280 px, in the light theme. Other Bets loses money
 * every year, and Google split into Google Services and Google Cloud in
 * FY2018, so the legend of card 3.1 names four segments.
 */
export const Alphabet: Story = {
	args: { file: alphabet },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "3.1 Revenue by Segment",
		});

		const expectedResult = [
			"Google Services",
			"Google Cloud",
			"Other Bets",
			"Google",
		];

		const result = [
			...(card.querySelector('[data-slot="series-legend"]')?.children ?? []),
		].map((entry) => entry.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Alphabet at 390 px, in the light theme. Eleven fiscal years do
 * not fit under card 3.2 on a phone, so its axis prints every second year,
 * evenly, and ends on the latest year.
 */
export const AlphabetPeriodLabels: Story = {
	args: { file: alphabet },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", {
			name: "3.2 Operating Income by Segment",
		});

		const expectedResult = ["FY15", "FY17", "FY19", "FY21", "FY23", "FY25"];

		const result = await periodLabels(card, "FY25");

		await expect(result).toEqual(expectedResult);
	},
};

/** Alphabet at 1280 px, in the dark theme. */
export const AlphabetDark: Story = {
	args: { file: alphabet },
	globals: { ...desktop, theme: "dark" },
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

/** Waits until the card of the flow draws it, and returns the card. */
function flowCard(canvasElement: HTMLElement): Promise<HTMLElement> {
	return waitFor(() => {
		const card = within(canvasElement).getByRole("region", {
			name: /^3\.\d .*Flow /,
		});
		if (card.querySelector("[data-flow-item]") === null) {
			throw new Error("The card of the flow has not drawn it");
		}
		return card;
	});
}

/** Returns the row headers and the first figures of the "Data" table of card 3.5. */
function flowTable(card: HTMLElement): (string | null)[][] {
	return within(card)
		.getAllByRole("rowheader")
		.map((header) => [
			header.textContent,
			header.nextElementSibling?.textContent ?? null,
		]);
}

/**
 * Play test: Amazon at 1280 px, in the light theme. "Data" on card 3.5 lists
 * each node and where its amount goes. The segments and the lines of the
 * income statement come from the same fiscal year.
 */
export const Amazon: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = [
			"North America",
			"International",
			"AWS",
			"Total revenue",
			"to Gross profit",
			"to Cost of revenue",
			"Gross profit",
			"to Operating income",
			"to Operating expenses",
			"Other income, net",
			"Operating income",
			"to Income tax",
			"to Net income",
			"Operating expenses",
			"Cost of revenue",
			"Net income",
			"Income tax",
		];

		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const result = flowTable(card).map(([name]) => name);
		await userEvent.click(within(card).getByRole("button", { name: "Chart" }));

		await expect(result).toEqual(expectedResult);
	},
};

/** Amazon at 1280 px, in the dark theme. */
export const AmazonDark: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "dark" },
};

/** Play test: Amazon at 390 px, in the light theme. On a phone, card 3.5 leaves out the gross profit. */
export const AmazonOnPhone: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = [
			"North America",
			"International",
			"AWS",
			"Total revenue",
			"Other income, net",
			"Operating income",
			"Operating expenses",
			"Cost of revenue",
			"Net income",
			"Income tax",
		];

		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const result = flowTable(card).flatMap(([name]) =>
			name?.startsWith("to ") ? [] : [name],
		);
		await userEvent.click(within(card).getByRole("button", { name: "Chart" }));

		await expect(result).toEqual(expectedResult);
	},
};

/** Amazon without its "International" segment, as a file that misses a segment. */
const withMissingSegment: CompanyFile = {
	...amazon,
	segments: {
		...amazon.segments,
		segments: amazon.segments.segments.filter(
			({ name }) => name !== "International",
		),
	},
};

/** Play test: card 3.5 at 1280 px names the revenue that no segment holds, and a note says why. */
export const UnassignedRevenue: Story = {
	args: { file: withMissingSegment },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult =
			/"Unassigned revenue" holds the difference\. The file can miss a segment/;

		const result = card.textContent;

		await expect(result).toMatch(expectedResult);
	},
};

/** The lines of a made-up year in which Amazon makes an operating loss and a net loss. */
const LOSS_LINES: Readonly<Record<string, number>> = {
	OperatingIncome: -120e9,
	PretaxIncome: -100e9,
	IncomeTaxExpense: 10e9,
	NetIncome: -110e9,
};

/** Returns `file` with the amounts of `lines` in every year of the annual lines they name. */
function withLines(
	file: CompanyFile,
	lines: Readonly<Record<string, number>>,
): CompanyFile {
	const { annual } = file.financials;
	return {
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				line: (concept) =>
					annual.line(concept).map((value) => lines[concept] ?? value),
			},
		},
	};
}

const withLoss = withLines(amazon, LOSS_LINES);

/** Play test: a year with an operating loss, a tax, and a net loss at 1280 px. No two labels overlap. */
export const LossYear: Story = {
	args: { file: withLoss },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = { overlaps: [], drawsNetLoss: true };

		const result = {
			overlaps: overlappingLabels(card),
			drawsNetLoss: within(card).queryByText("Net loss") !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the same loss year at 390 px, in the dark theme. */
export const LossYearOnPhoneDark: Story = {
	...LossYear,
	globals: { ...phone, theme: "dark" },
};

/** The two lines that split the operating expenses of the loss year. */
const SPLIT_LINES: Readonly<Record<string, number>> = {
	ResearchDevelopment: 150e9,
	SellingGeneralAdmin: 100e9,
};

/** The same loss year with an R&D and an SG&A. */
const withLossAndSplit = withLines(withLoss, SPLIT_LINES);

/** Play test: a loss year with split operating expenses at 1280 px. No two labels overlap, and none runs past the plot. */
export const LossYearWithSplitExpenses: Story = {
	args: { file: withLossAndSplit },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = { overlaps: [], clipped: [], drawsResearch: true };

		const result = {
			overlaps: overlappingLabels(card),
			clipped: clippedLabels(card),
			drawsResearch: within(card).queryByText("R&D") !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the same split loss year at 390 px, in the dark theme. */
export const LossYearWithSplitExpensesOnPhoneDark: Story = {
	...LossYearWithSplitExpenses,
	globals: { ...phone, theme: "dark" },
};

/** The two lines of a made-up year in which other expenses turn an operating income into a net loss. */
const NET_LOSS_LINES: Readonly<Record<string, number>> = {
	PretaxIncome: -40e9,
	NetIncome: -60e9,
};

/** Play test: Apple with a net loss under an operating income at 1280 px. No two labels overlap, and none runs past the plot. */
export const NetLossWithSplitExpenses: Story = {
	...LossYearWithSplitExpenses,
	args: { file: withLines(apple, NET_LOSS_LINES) },
};

/** Play test: the same net loss at 390 px, in the dark theme. */
export const NetLossWithSplitExpensesOnPhoneDark: Story = {
	...NetLossWithSplitExpenses,
	globals: { ...phone, theme: "dark" },
};

/** Play test: Apple at 1280 px, in the light theme. The operating expenses split into R&D and SG&A. No two labels overlap, and none runs past the plot. */
export const SplitExpenses: Story = {
	...LossYearWithSplitExpenses,
	args: { file: apple },
};

/** Play test: Meta at 390 px, in the dark theme. The file holds no SG&A, so "SG&A and other" holds the rest. No two labels overlap. */
export const SplitExpensesOnPhoneDark: Story = {
	args: { file: metaPlatforms },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			overlaps: [],
			rows: ["Operating expenses", "to R&D", "to SG&A and other"],
		};

		const overlaps = overlappingLabels(card);
		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const names = flowTable(card).map(([name]) => name);
		await userEvent.click(within(card).getByRole("button", { name: "Chart" }));
		const start = names.indexOf("Operating expenses");
		const result = { overlaps, rows: names.slice(start, start + 3) };

		await expect(result).toEqual(expectedResult);
	},
};

/** Presses "Operating income" on card 3.5, and returns the card when its flow draws. */
async function incomeFlowCard(canvasElement: HTMLElement) {
	const card = await flowCard(canvasElement);
	await userEvent.click(
		within(card).getByRole("button", { name: "Operating income" }),
	);
	return flowCard(canvasElement);
}

/**
 * Play test: Meta at 1280 px, in the light theme. "Operating income" on card
 * 3.5 shows the loss of Reality Labs as an outflow of the segment profit.
 */
export const OperatingIncomeFlow: Story = {
	args: { file: metaPlatforms },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await incomeFlowCard(canvasElement);

		const expectedResult = {
			overlaps: [],
			title: "3.5 Operating Income Flow by Segment",
			drawsLoss: true,
		};

		const result = {
			overlaps: overlappingLabels(card),
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			// A narrow chart wraps the label, so the spaces do not count.
			drawsLoss: [...card.querySelectorAll("svg text")].some((label) =>
				label.textContent?.replace(/\s/g, "").includes("RealityLabsloss"),
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the same flow at 390 px, in the dark theme. No two labels overlap. */
export const OperatingIncomeFlowOnPhoneDark: Story = {
	...OperatingIncomeFlow,
	globals: { ...phone, theme: "dark" },
};

/** Play test: Apple at 1280 px, in the dark theme. A node holds the costs that no segment carries, and a note says so. */
export const OperatingIncomeFlowWithCostsOutside: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await incomeFlowCard(canvasElement);

		const expectedResult = /"Costs outside the segments" holds the difference/;

		const result = card.textContent;

		await expect(result).toMatch(expectedResult);
	},
};

/** Play test: a year with an operating loss at 1280 px. The costs outside the segments exceed the segment profit, and no two labels overlap. */
export const OperatingIncomeFlowInLossYear: Story = {
	args: { file: withLoss },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await incomeFlowCard(canvasElement);

		const expectedResult = {
			title: "3.5 Operating Income Flow by Segment",
			overlaps: [],
		};

		const result = {
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			overlaps: overlappingLabels(card),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: segments with operating incomes and no revenue. Card 3.5 shows the operating income flow with no switch. */
export const OperatingIncomeWithoutRevenue: Story = {
	args: {
		file: {
			...apple,
			segments: {
				...apple.segments,
				segments: apple.segments.segments.map((segment) => ({
					...segment,
					revenue: segment.revenue.map(() => null),
				})),
			},
		},
	},
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			title: "3.5 Operating Income Flow by Segment",
			hasSwitch: false,
		};

		const result = {
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			hasSwitch:
				within(card).queryByRole("group", { name: "Flow of" }) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple at 1280 px. The operating income flow returns when the reader comes back from "Geographic", which has none. */
export const KeepsTheChosenFlow: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await incomeFlowCard(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Geographic" }));
		await userEvent.click(canvas.getByRole("button", { name: "Business" }));

		const expectedResult = "3.5 Operating Income Flow by Segment";

		const card = await flowCard(canvasElement);
		const result = within(card).getByRole("heading", { level: 2 }).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple at 1280 px. The geographic segments hold no operating
 * income, so card 3.5 shows the revenue flow and hides its switch.
 */
export const GeographicHidesTheFlowSwitch: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await incomeFlowCard(canvasElement);
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Geographic" }),
		);

		const expectedResult = {
			title: "3.5 Revenue Flow by Segment",
			hasSwitch: false,
		};

		const card = await flowCard(canvasElement);
		const result = {
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			hasSwitch:
				within(card).queryByRole("group", { name: "Flow of" }) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Amazon at 390 px, in the dark theme. */
export const AmazonOnPhoneDark: Story = {
	args: { file: amazon },
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: Amazon at 1280 px, in the light theme. The picker of card 3.5
 * shows FY2023, and the year stays when the reader switches to "Geographic".
 */
export const AmazonFlowOfAnEarlierYear: Story = {
	args: { file: amazon },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		await step("show FY2023", async () => {
			const expectedResult = "Revenue flow by segment, FY2023";

			const card = await flowCard(canvasElement);
			await userEvent.click(
				within(card).getByRole("combobox", {
					name: "Fiscal year of the flow",
				}),
			);
			await userEvent.click(
				await page.findByRole("option", { name: "FY2023" }),
			);
			const result = within(card)
				.getByRole("application")
				.getAttribute("aria-label");

			await expect(result).toBe(expectedResult);
		});

		await step("keep FY2023 on another axis", async () => {
			const expectedResult = {
				label: "Revenue flow by segment, FY2023",
				isGeographic: true,
			};

			await userEvent.click(canvas.getByRole("button", { name: "Geographic" }));
			const card = await flowCard(canvasElement);
			const result = {
				label: within(card).getByRole("application").getAttribute("aria-label"),
				isGeographic: within(card).queryByText("Germany") !== null,
			};

			await expect(result).toEqual(expectedResult);
		});
	},
};

/**
 * Play test: a company with one business segment at 1280 px, in the light
 * theme. Card 3.5 names the reason and the view that has a flow, and it has no
 * "Data" button.
 */
export const OneSegment: Story = {
	args: { file: oneSegment },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("region", { name: /^3\.5 / });

		const expectedResult = { reason: true, data: null };

		const result = {
			reason:
				within(card).queryByText(
					/This chart needs two or more\. Press "Product" above/,
				) !== null,
			data: within(card).queryByRole("button", { name: "Data" }),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A company with one business segment at 390 px, in the dark theme. */
export const OneSegmentOnPhoneDark: Story = {
	args: { file: oneSegment },
	globals: { ...phone, theme: "dark" },
};

/** Play test: a company that reports no segments shows one line that says so, and no card. */
export const NoSegments: Story = {
	args: { file: withoutSegments },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { line: true, cards: 0 };

		const result = {
			line: canvas.queryByText(NO_SEGMENTS) !== null,
			cards: canvas.queryAllByRole("region").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: JPMorgan Chase, a bank, at 1280 px. The file of this story holds
 * no segments, so the tab shows the flow alone, as card 3.1, from the interest income to
 * the net income. No two labels overlap, and none runs past the plot.
 */
export const Bank: Story = {
	args: { file: bank },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			title: "3.1 Revenue Flow by Source",
			drawsProvision: true,
			overlaps: [],
			clipped: [],
		};

		const result = {
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			drawsProvision: within(card).queryAllByText(/^Provision/).length > 0,
			overlaps: overlappingLabels(card),
			clipped: clippedLabels(card),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the same bank at 1280 px, in the dark theme. */
export const BankDark: Story = {
	...Bank,
	globals: { ...desktop, theme: "dark" },
};

/** Play test: the same bank at 390 px, in the light theme. The flow starts at the net interest income. */
export const BankOnPhone: Story = {
	args: { file: bank },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			first: "Net interest income",
			overlaps: [],
			clipped: [],
		};

		const labels = {
			overlaps: overlappingLabels(card),
			clipped: clippedLabels(card),
		};
		await userEvent.click(within(card).getByRole("button", { name: "Data" }));
		const result = { first: flowTable(card)[0]?.[0], ...labels };
		await userEvent.click(within(card).getByRole("button", { name: "Chart" }));

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the same bank at 390 px, in the dark theme. */
export const BankOnPhoneDark: Story = {
	...BankOnPhone,
	globals: { ...phone, theme: "dark" },
};

/** Play test: Travelers, an insurer, at 1280 px. No two labels overlap, and none runs past the plot. */
export const Insurer: Story = {
	args: { file: insurer },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			title: "3.1 Revenue Flow by Source",
			drawsPremiums: true,
			overlaps: [],
			clipped: [],
		};

		const result = {
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			drawsPremiums: within(card).queryAllByText(/^Premiums/).length > 0,
			overlaps: overlappingLabels(card),
			clipped: clippedLabels(card),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the same insurer at 1280 px, in the dark theme. */
export const InsurerDark: Story = {
	...Insurer,
	globals: { ...desktop, theme: "dark" },
};

/** Play test: the same insurer at 390 px, in the light theme. */
export const InsurerOnPhone: Story = {
	...Insurer,
	globals: { ...phone, theme: "light" },
};

/** Play test: the same insurer at 390 px, in the dark theme. */
export const InsurerOnPhoneDark: Story = {
	...Insurer,
	globals: { ...phone, theme: "dark" },
};

/**
 * Play test: JPMorgan Chase with its three business segments at 1280 px. Card
 * 3.5 opens with the segments, and its switch shows the revenue sources.
 */
export const BankWithSegments: Story = {
	args: { file: bankWithSegments },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const title = (card: HTMLElement) =>
			within(card).getByRole("heading", { level: 2 }).textContent;

		const expectedResult = [
			"3.5 Revenue Flow by Segment",
			"3.5 Revenue Flow by Source",
		];

		const opened = title(await flowCard(canvasElement));
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Sources" }),
		);
		const result = [opened, title(await flowCard(canvasElement))];

		await expect(result).toEqual(expectedResult);
	},
};

/** The same bank with one segment, as a file that misses the others. */
const bankWithOneSegment: CompanyFile = {
	...bankWithSegments,
	segments: {
		...bankWithSegments.segments,
		segments: bankWithSegments.segments.segments.slice(0, 1),
	},
};

/** Play test: a bank with one segment at 1280 px. Card 3.5 opens with the revenue sources and keeps its switch. */
export const BankWithOneSegment: Story = {
	args: { file: bankWithOneSegment },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			title: "3.5 Revenue Flow by Source",
			options: ["Segments", "Sources"],
		};

		const result = {
			title: within(card).getByRole("heading", { level: 2 }).textContent,
			options: within(within(card).getByRole("group", { name: "Flow of" }))
				.getAllByRole("button")
				.map((button) => button.textContent),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The same bank with segments that end one fiscal year before its statements. */
const bankWithOldSegments: CompanyFile = {
	...bankWithSegments,
	segments: {
		...bankWithSegments.segments,
		fiscalYears: bankWithSegments.segments.fiscalYears.slice(0, -1),
		segments: bankWithSegments.segments.segments.map((one) => ({
			...one,
			revenue: one.revenue.slice(0, -1),
			operatingIncome: one.operatingIncome.slice(0, -1),
		})),
	},
};

/** Play test: a bank whose segments end in FY2024 at 1280 px. Card 3.5 opens with the revenue sources of FY2025. */
export const BankWithOldSegments: Story = {
	args: { file: bankWithOldSegments },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = "Revenue flow by source, FY2025";

		const result = within(card)
			.queryByRole("application", { name: /^Revenue flow/ })
			?.getAttribute("aria-label");

		await expect(result).toBe(expectedResult);
	},
};

/** The same bank with an operating income for each segment, so that the switch of card 3.5 has three options. */
const bankWithSegmentIncome: CompanyFile = {
	...bankWithSegments,
	segments: {
		...bankWithSegments.segments,
		segments: bankWithSegments.segments.segments.map((one) => ({
			...one,
			operatingIncome: one.revenue.map((value) => (value ?? 0) / 4),
		})),
	},
};

/** Play test: a bank with three flows at 390 px. The switch shows all three options inside the card. */
export const BankWithThreeFlowsOnPhone: Story = {
	args: { file: bankWithSegmentIncome },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await flowCard(canvasElement);

		const expectedResult = {
			options: ["Segments", "Sources", "Operating income"],
			outside: [],
		};

		const options = within(
			within(card).getByRole("group", { name: "Flow of" }),
		).getAllByRole("button");
		const edge = card.getBoundingClientRect().right;
		const result = {
			options: options.map((option) => option.textContent),
			outside: options
				.filter((option) => option.getBoundingClientRect().right > edge + 1)
				.map((option) => option.textContent),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a wide touch screen, the button back to the segments and the select of card 3.5 are at least 44 px tall. */
export const TallControlsOnTouchScreen: Story = {
	...ON_A_WIDE_TOUCH_SCREEN,
	args: { file: alphabetWithParts() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", {
				name: "4 business lines of Google Services",
			}),
		);

		const expectedResult = [
			{ name: BACK_TO_SEGMENTS, isTall: true },
			{ name: "Fiscal year of the flow", isTall: true },
		];

		const result = tapHeights(canvasElement).filter(
			({ name }) =>
				name === BACK_TO_SEGMENTS || name === "Fiscal year of the flow",
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: on a phone in the dark theme, the flow card saves the flow of a desktop, with the gross profit, for the fiscal year of its select. */
export const SavedImageOfTheFlowOnPhoneDark: Story = {
	args: { file: apple },
	globals: { viewport: { value: "phone", isRotated: false }, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-revenue-flow-by-segment-fy2026.png",
			title: "Revenue Flow by Segment · FY2026 · USD",
			source: "Source: SEC filings",
			note: "Arkadic calculated some of the values from the filings.",
			drawsGrossProfit: true,
		};

		const { name, title, source, note, text } = await savedImage(
			canvasElement,
			/^3\.\d Revenue Flow/,
		);
		const result = {
			name,
			title,
			source,
			note,
			drawsGrossProfit: /Gross\s*profit/.test(text ?? ""),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: in the geographic view, the title and the file name of the image of the flow say so, at 1280 px. */
export const SavedImageOfTheGeographicFlow: Story = {
	args: { file: apple },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			name: "AAPL-revenue-flow-by-geographic-segment-fy2026.png",
			title: "Revenue Flow by Geographic Segment · FY2026 · USD",
		};

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Geographic" }),
		);
		const { name, title } = await savedImage(
			canvasElement,
			/^3\.\d Revenue Flow/,
		);
		const result = { name, title };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: in the view of the parts of Google Services, the title of the image of the flow names that segment, at 1280 px. */
export const SavedImageOfTheFlowOfBusinessLines: Story = {
	args: { file: alphabetWithParts() },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = "Revenue Flow by Business Line of Google Services";

		await userEvent.click(
			within(canvasElement).getByRole("button", {
				name: "4 business lines of Google Services",
			}),
		);
		const { title } = await savedImage(canvasElement, /^3\.\d Revenue Flow/);
		const result = title?.split(" · ")[0];

		await expect(result).toBe(expectedResult);
	},
};
