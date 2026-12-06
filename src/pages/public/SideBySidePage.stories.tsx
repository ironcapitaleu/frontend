import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "../../contexts/CompanySourceContext";
import { FailedCompanyRequest } from "../../lib/company/errors";
import type { CompanySource } from "../../lib/company/source";
import { alwaysFailingCompanyListSource } from "../../test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "../../test/fixtures/company/always-loaded";
import SideBySidePage from "./SideBySidePage";

const loadedSource = alwaysLoadedCompanySource();
const listSource = alwaysLoadedCompanyListSource();

/** A source that never answers, so every chip reads "Loading". */
const pendingSource: CompanySource = { load: () => new Promise(() => {}) };

/** A source where the file of Meta fails, and the others load. */
const failingMetaSource: CompanySource = {
	load: (ticker) =>
		ticker.value === "META"
			? Promise.reject(new FailedCompanyRequest())
			: loadedSource.load(ticker),
};

const desktop = { viewport: { value: "desktop", isRotated: false } };

/** Prints the query string of the URL under the page, so a play test reads what the page wrote. */
function QueryProbe() {
	return (
		<output aria-label="Query" className="sr-only">
			{useLocation().search}
		</output>
	);
}

/**
 * The Side by Side page on the gold fixtures. Each story sets the URL and the
 * sources in its `parameters`. The decorator mounts the page on its route,
 * like `App`, under a probe of the URL.
 */
const meta: Meta<typeof SideBySidePage> = {
	title: "Pages/SideBySidePage",
	component: SideBySidePage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		companySource: loadedSource,
		companyListSource: listSource,
		path: "/side-by-side?companies=AAPL,MSFT,NVDA,AMZN,GOOGL",
	},
	globals: { ...desktop, theme: "light" },
	decorators: [
		(Story, { parameters }) => (
			<CompanySourceProvider
				source={parameters.companySource}
				list={parameters.companyListSource}
			>
				<MemoryRouter initialEntries={[parameters.path]}>
					<div className="flex min-h-screen flex-col">
						<Routes>
							<Route path="/side-by-side" element={<Story />} />
						</Routes>
						<QueryProbe />
					</div>
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SideBySidePage>;

/** Five companies on revenue, at 1280 px, in the light theme. */
export const FiveCompanies: Story = {};

/** Five companies on revenue, at 1280 px, in the dark theme. */
export const FiveCompaniesDark: Story = {
	globals: { ...desktop, theme: "dark" },
};

/** No company in the URL: the empty state with the example link. */
export const Empty: Story = {
	parameters: { path: "/side-by-side" },
};

/** The empty state in the dark theme. */
export const EmptyDark: Story = {
	...Empty,
	globals: { ...desktop, theme: "dark" },
};

/** The company files have not arrived: the chips read "Loading" and the chart shows its grid lines. */
export const Loading: Story = {
	parameters: {
		companySource: pendingSource,
		path: "/side-by-side?companies=AAPL,MSFT,NVDA",
	},
};

/** One company: one line, with the readout strip above it. */
export const OneCompany: Story = {
	parameters: {
		path: "/side-by-side?companies=NVDA&metric=operating-margin",
	},
};

/** The file of Meta fails: its chip keeps its slot and offers "Retry", and the others draw. */
export const FailedFile: Story = {
	parameters: {
		companySource: failingMetaSource,
		path: "/side-by-side?companies=AAPL,META,NVDA",
	},
};

/** ZZZZ matches no company: a dashed chip holds its slot and draws no line. */
export const UnknownTicker: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,ZZZZ,NVDA" },
};

/** `companies.json` fails: one line and "Retry", and no chips. */
export const ListFailed: Story = {
	parameters: { companyListSource: alwaysFailingCompanyListSource() },
};

/**
 * Play test: removing Microsoft frees slot 2. NVIDIA keeps the color of
 * slot 3, and the URL keeps the free slot.
 */
export const RemoveCompany: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Remove MICROSOFT CORP" }),
		);

		await step("the URL keeps the free slot", async () => {
			const expectedResult = "?companies=AAPL,,NVDA";

			const probe = canvas.getByRole("status", { name: "Query" });
			await waitFor(() => {
				if (probe.textContent !== expectedResult) throw new Error("waiting");
			});
			const result = probe.textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("NVIDIA keeps the color of slot 3", async () => {
			const expectedResult = "var(--chart-3)";

			const chip = canvas
				.getByRole("button", { name: "Remove NVIDIA CORP" })
				.closest('[data-slot="company-chip"]');
			const result = chip?.querySelector<HTMLElement>('[aria-hidden="true"]')
				?.style.backgroundColor;

			await expect(result).toBe(expectedResult);
		});
	},
};

/** A shared link with `focus=NVDA`: NVIDIA's chip is pressed, and the other companies fade. */
export const SharedFocus: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA&focus=NVDA" },
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const chip = await within(canvasElement).findByRole("button", {
			name: "NVIDIA CORP",
		});
		const result = chip.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on the chip of Microsoft focuses it, and the URL holds the focus. */
export const ChipClick: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = "?companies=AAPL,MSFT,NVDA&focus=MSFT";

		await userEvent.click(
			await canvas.findByRole("button", { name: "MICROSOFT CORP" }),
		);
		const probe = canvas.getByRole("status", { name: "Query" });
		await waitFor(() => {
			if (probe.textContent !== expectedResult) throw new Error("waiting");
		});
		const result = probe.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on NVIDIA in the readout strip presses its chip too. */
export const LegendClick: Story = {
	parameters: { path: "/side-by-side?companies=AAPL,MSFT,NVDA" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = "true";

		await userEvent.click(
			await canvas.findByRole("button", { name: /^NVIDIA CORP .*ended/ }),
		);
		const result = canvas
			.getByRole("button", { name: "NVIDIA CORP" })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};
