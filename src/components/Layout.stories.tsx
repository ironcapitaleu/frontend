import type { Meta, StoryObj } from "@storybook/react-vite";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AuthProvider } from "../contexts/AuthContext";
import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import { useScrollToHash } from "../hooks/useScrollToHash";
import { alwaysUnauthenticatedAuth } from "../test/fixtures/auth/always-unauthenticated";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "../test/fixtures/company/always-loaded";
import Layout from "./Layout";

const signedOut = alwaysUnauthenticatedAuth();
const companyList = alwaysLoadedCompanyListSource();
const companySource = alwaysLoadedCompanySource();

/** A page that is longer than the place the play tests scroll to. A link leads to the part of the second page. */
function LongPage({ text }: { text: string }) {
	useScrollToHash();
	return (
		<div className="h-[3000px] p-6">
			<p>{text}</p>
			<Link to="/privacy#part">Open the part</Link>
			<h2 id="part" tabIndex={-1} className="mt-[1000px]">
				Part
			</h2>
		</div>
	);
}

/** The frame of every page, with the header, the footer, and the Feedback button around a long page. */
const meta: Meta<typeof Layout> = {
	title: "Components/Layout",
	component: Layout,
	parameters: { layout: "fullscreen" },
	args: { errorFallback: () => null },
	decorators: [
		(Story) => (
			<ThemeProvider>
				<AuthProvider gateway={signedOut}>
					<CompanySourceProvider list={companyList} source={companySource}>
						<MemoryRouter initialEntries={["/about"]}>
							<Routes>
								<Route element={<Story />}>
									<Route
										path="/about"
										element={<LongPage text="First long page" />}
									/>
									<Route
										path="/privacy"
										element={<LongPage text="Second long page" />}
									/>
								</Route>
							</Routes>
						</MemoryRouter>
					</CompanySourceProvider>
				</AuthProvider>
			</ThemeProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof Layout>;

/** Play test: a link far down a long page opens the next long page at its top. */
export const OpensAPageAtItsTop: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		window.scrollTo({ top: 2000, behavior: "instant" });

		const expectedResult = { before: 2000, after: 0 };

		const before = window.scrollY;
		await userEvent.click(canvas.getByRole("link", { name: "Privacy Policy" }));
		await canvas.findByText("Second long page");
		const result = { before, after: window.scrollY };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a link with a `#` opens the next long page at the part that the `#` names. */
export const OpensAPageAtItsPart: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		window.scrollTo({ top: 2000, behavior: "instant" });

		const expectedResult = { page: "Second long page", distance: 0 };

		await userEvent.click(canvas.getByRole("link", { name: "Open the part" }));
		const page = await canvas.findByText("Second long page");
		const part = canvas.getByRole("heading", { name: "Part" });
		await waitFor(() => {
			if (document.activeElement !== part) throw new Error("no focus yet");
		});
		const result = {
			page: page.textContent,
			distance: Math.abs(Math.round(part.getBoundingClientRect().top)),
		};

		await expect(result).toEqual(expectedResult);
	},
};
