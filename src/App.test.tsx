import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { render, screen, within } from "./test/render";
import App from "./App";

describe("App", () => {
	it("should render the brand heading when the home page loads", async () => {
		render(<App />);

		const expectedResult = "Arkadic";

		const result = await screen.findByRole("heading", {
			name: /Arkadic/i,
		});

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render the product description when the home page loads", async () => {
		render(<App />);

		const expectedResult = "Research businesses.";

		const result = await screen.findByText(/Research businesses/i);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render the home navigation link when the home page loads", async () => {
		render(<App />);

		const expectedResult = "Arkadic home";

		const result = await screen.findByRole("link", {
			name: /Arkadic home/i,
		});

		expect(result).toHaveAccessibleName(expectedResult);
	});

	// The privacy policy says that the form takes no messages. If this test fails, update the policy.
	it("should keep the contact form disabled when the contact page loads", async () => {
		render(<App />, { initialEntries: ["/contact"] });

		const expectedResult = true;

		const message = await screen.findByRole("textbox", { name: "Message" });
		const result = message.matches(":disabled");

		expect(result).toBe(expectedResult);
	});

	it.each([
		"/login",
		"/auth/confirm",
		"/oauth/consent",
		"/account",
		"/account/profile",
	])(
		"should show the home page when a visitor opens %s and the site has no accounts",
		async (path) => {
			render(<App />, { hasAccounts: false, initialEntries: [path] });

			const expectedResult = "Research businesses.";

			const result = await screen.findByText(/Research businesses/i);

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it("should open the AAPL company page when the reader follows the screener preview link", async () => {
		const user = userEvent.setup();
		render(<App />, { initialEntries: ["/screener"] });

		const expectedResult = "APPLE INC.";

		await user.click(
			within(await screen.findByRole("table")).getByRole("button", {
				name: /^APPLE/,
			}),
		);
		await user.click(
			await screen.findByRole("link", { name: "Open company page" }),
		);
		const result = await screen.findByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should open the home page when the reader visits the old search URL", async () => {
		render(<App />, { initialEntries: ["/search"] });

		const expectedResult = "Research businesses.";

		const result = await screen.findByText(/Research businesses/i);

		expect(result).toHaveTextContent(expectedResult);
	});
});
