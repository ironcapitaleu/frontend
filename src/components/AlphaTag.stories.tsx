import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CompanySourceProvider } from "@/contexts/CompanySourceContext";
import AboutPage from "@/pages/public/AboutPage";
import HomePage from "@/pages/public/HomePage";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "@/test/fixtures/company/always-loaded";

import { AlphaTag } from "./AlphaTag";
import Footer from "./Footer";
import { PageStage } from "./PageStage";
import { Logo } from "./ui/logo";

const companySource = alwaysLoadedCompanySource();
const companyListSource = alwaysLoadedCompanyListSource();

/** The tag beside the brand mark, and the note that a press on it opens. */
const meta: Meta<typeof AlphaTag> = {
	title: "Components/AlphaTag",
	component: AlphaTag,
	render: () => (
		<MemoryRouter>
			<AlphaTag />
		</MemoryRouter>
	),
	tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof AlphaTag>;

/** At rest, only the tag shows. */
export const Closed: Story = {};

/** A press opens the note. */
export const OpensOnPress: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Arkadic is in alpha";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Alpha" }),
		);
		const result = await within(canvasElement.ownerDocument.body).findByRole(
			"dialog",
		);

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** On a phone, the note keeps clear of both edges of the screen. */
export const OpenOnPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = { clearOfLeft: true, clearOfRight: true };

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Alpha" }),
		);
		const note = await within(canvasElement.ownerDocument.body).findByRole(
			"dialog",
		);
		// The positioner around the note has no zoom motion, so its edges are final.
		const { left, right } = (
			note.parentElement as HTMLElement
		).getBoundingClientRect();
		const result = {
			clearOfLeft: left >= 16,
			clearOfRight: right <= window.innerWidth - 16,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The Escape key closes the note, and the focus returns to the tag. */
export const ClosesOnEscape: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = { noteIsOpen: false, focusIsOnTag: true };

		await userEvent.click(canvas.getByRole("button", { name: "Alpha" }));
		await page.findByRole("dialog");
		await userEvent.keyboard("{Escape}");

		await waitFor(() =>
			expect({
				noteIsOpen: page.queryByRole("dialog") !== null,
				// The first press puts the button of the note in place of the first button.
				focusIsOnTag:
					canvasElement.ownerDocument.activeElement ===
					canvas.queryByRole("button", { name: "Alpha" }),
			}).toEqual(expectedResult),
		);
	},
};

/** From the home page, the link waits for the travel to end, then shows what is still missing. */
export const FollowsLinkFromHome: Story = {
	parameters: { layout: "fullscreen" },
	render: () => (
		<CompanySourceProvider source={companySource} list={companyListSource}>
			<MemoryRouter>
				<Routes>
					<Route element={<Frame />}>
						<Route path="/" element={<HomePage />} />
						<Route path="/about" element={<AboutPage />} />
					</Route>
				</Routes>
			</MemoryRouter>
		</CompanySourceProvider>
	),
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = { sectionIsInView: true, focusIsOn: "missing" };

		await userEvent.click(page.getByRole("button", { name: "Alpha" }));
		await userEvent.click(
			await page.findByRole("link", { name: "What is still missing" }),
		);

		// Both pages are in the document only while the travel runs.
		await waitFor(() => {
			if (canvasElement.querySelectorAll("[data-page]").length !== 2)
				throw new Error("No travel started");
		});

		await waitFor(
			() => {
				const section = document.getElementById("missing") as HTMLElement;
				const { top } = section.getBoundingClientRect();
				expect({
					sectionIsInView: top >= -1 && top < window.innerHeight,
					focusIsOn: document.activeElement?.id,
				}).toEqual(expectedResult);
			},
			{ timeout: 5000 },
		);
	},
};

/** The parts of the site that the travel uses, with the tag: the small mark, the page, and the footer. */
function Frame() {
	return (
		<div className="flex min-h-screen flex-col">
			<header className="flex h-16 items-center gap-2.5 border-b border-border px-4">
				<span data-travel="small-mark">
					<Logo size={36} />
				</span>
				<AlphaTag />
			</header>
			<main className="flex flex-1 flex-col">
				<PageStage />
			</main>
			<Footer onSendFeedback={() => {}} />
		</div>
	);
}
