import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { render, screen } from "../test/render";
import Layout from "./Layout";

function BrokenPage(): never {
	throw new Error("Broken page");
}

const renderBrokenPage = () =>
	render(
		<Routes>
			<Route element={<Layout errorFallback={() => <p>Fallback</p>} />}>
				<Route index element={<BrokenPage />} />
			</Route>
		</Routes>,
	);

describe("Layout", () => {
	it("should render the routed page inside the outlet", () => {
		render(
			<Routes>
				<Route element={<Layout errorFallback={() => null} />}>
					<Route index element={<p>Routed page body</p>} />
				</Route>
			</Routes>,
		);

		const expectedResult = "Routed page body";

		const result = screen.getByText("Routed page body");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render the footer copyright alongside the routed page", () => {
		render(
			<Routes>
				<Route element={<Layout errorFallback={() => null} />}>
					<Route index element={<p>Routed page body</p>} />
				</Route>
			</Routes>,
		);

		const expectedResult = `© ${new Date().getFullYear()} Arkadic. All rights reserved.`;

		const result = screen.getByText(/All rights reserved/i);

		expect(result).toHaveTextContent(expectedResult);
	});

	describe("when a page throws", () => {
		beforeEach(() => {
			vi.spyOn(console, "error").mockImplementation(() => {});
		});

		afterEach(() => {
			vi.restoreAllMocks();
		});

		it("should show the error fallback when the routed page throws", () => {
			renderBrokenPage();

			const expectedResult = "Fallback";

			const result = screen.getByText("Fallback");

			expect(result).toHaveTextContent(expectedResult);
		});

		it("should keep the footer when the routed page throws", () => {
			renderBrokenPage();

			const expectedResult = `© ${new Date().getFullYear()} Arkadic. All rights reserved.`;

			const result = screen.getByText(/All rights reserved/i);

			expect(result).toHaveTextContent(expectedResult);
		});
	});

	it("should open the feedback panel when the visitor clicks the footer button", async () => {
		render(
			<Routes>
				<Route element={<Layout errorFallback={() => null} />}>
					<Route index element={<p>Routed page body</p>} />
				</Route>
			</Routes>,
		);
		const user = userEvent.setup();

		const expectedResult = "Send feedback";

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
		const result = await screen.findByRole("dialog", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});
});
