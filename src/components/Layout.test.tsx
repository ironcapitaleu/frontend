import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { act, fireEvent, render, screen, waitFor } from "../test/render";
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

const renderPage = () =>
	render(
		<Routes>
			<Route element={<Layout errorFallback={() => null} />}>
				<Route index element={<p>Routed page body</p>} />
			</Route>
		</Routes>,
	);

describe("Layout", () => {
	afterEach(() => {
		toast.dismiss();
	});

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

	it("should set the title of the document when the frame shows a page", () => {
		render(
			<Routes>
				<Route element={<Layout errorFallback={() => null} />}>
					<Route path="/about" element={<p>Routed page body</p>} />
				</Route>
			</Routes>,
			{ initialEntries: ["/about"] },
		);

		const expectedResult = "About | Arkadic";

		const result = document.title;

		expect(result).toBe(expectedResult);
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

		const expectedResult = "Your feedback summary";

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
		const result = await screen.findByRole("dialog", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});

	it("should start feedback mode when the visitor presses the Feedback button", async () => {
		renderPage();
		const user = userEvent.setup();

		const expectedResult = "Feedback mode";

		await user.click(screen.getByRole("button", { name: "Feedback" }));
		const result = await screen.findByRole("region", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});

	it("should show a toast when it comes before the first use of the page", async () => {
		renderPage();
		toast("Early message");

		const expectedResult = "Early message";

		fireEvent.click(document.body);
		const result = await screen.findByText(expectedResult);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show a toast when the code of the toasts loads only at the second use of the page", async () => {
		const actual = await vi.importActual<object>("./ui/sonner");
		let loads = 0;
		vi.doMock("./ui/sonner", () => {
			loads += 1;
			return loads === 1 ? Promise.reject(new Error("offline")) : actual;
		});
		renderPage();
		toast("Late message");

		const expectedResult = "Late message";

		fireEvent.click(document.body);
		await vi.waitFor(() => {
			if (loads === 0) throw new Error("The code has not loaded yet");
		});
		await act(async () => {});
		fireEvent.click(document.body);
		const result = await screen.findByText(expectedResult);
		vi.doUnmock("./ui/sonner");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should request the code of the toasts once when it does not load and the pointer moves on", async () => {
		let loads = 0;
		vi.doMock("./ui/sonner", () => {
			loads += 1;
			return Promise.reject(new Error("404"));
		});
		renderPage();

		const expectedResult = 1;

		for (let move = 0; move < 3; move += 1) {
			fireEvent.pointerMove(document.body);
			await act(async () => void (await vi.dynamicImportSettled()));
		}
		const result = loads;
		vi.doUnmock("./ui/sonner");

		expect(result).toBe(expectedResult);
	});

	it("should hide the Feedback button when feedback mode is on", async () => {
		renderPage();
		const user = userEvent.setup();

		const expectedResult = null;

		await user.click(screen.getByRole("button", { name: "Feedback" }));
		await screen.findByRole("region", { name: "Feedback mode" });
		// Queries by title, as the panel test does.
		const result = screen.queryByTitle("Feedback (M)");

		expect(result).toBe(expectedResult);
	});

	it("should hide the Feedback button when the feedback panel is open", async () => {
		renderPage();
		const user = userEvent.setup();

		const expectedResult = null;

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
		await screen.findByRole("dialog", { name: "Your feedback summary" });
		// The open panel makes the rest of the page inert, which hides it from role queries.
		const result = screen.queryByTitle("Feedback (M)");

		expect(result).toBe(expectedResult);
	});

	it("should move focus into the feedback bar when the visitor starts feedback mode with the keyboard", async () => {
		renderPage();
		const user = userEvent.setup();

		const expectedResult = "Feedback mode";

		screen.getByRole("button", { name: "Feedback" }).focus();
		await user.keyboard("{Enter}");
		await screen.findByRole("region", { name: expectedResult });
		const result = document.activeElement
			?.closest("section")
			?.getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});

	it("should move focus into the feedback bar when the visitor starts feedback mode from the feedback panel", async () => {
		renderPage();
		const user = userEvent.setup();

		const expectedResult = "Feedback mode";

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
		await user.click(
			await screen.findByRole("button", { name: "Mark the page" }),
		);
		await screen.findByRole("region", { name: expectedResult });
		await waitFor(() => {
			if (screen.queryByRole("dialog") !== null) {
				throw new Error("The feedback panel is still open");
			}
		});
		const result = document.activeElement
			?.closest("section")
			?.getAttribute("aria-label");

		expect(result).toBe(expectedResult);
	});
});
