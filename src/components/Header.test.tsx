import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { render, screen, within } from "../test/render";
import Header from "./Header";

describe("Header", () => {
	it("should link the brand mark to the home route", () => {
		render(<Header />);

		const expectedResult = "/";

		const result = screen.getByRole("link", { name: "Arkadic home" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should point the About item to the about route within the main navigation", () => {
		render(<Header />);

		const expectedResult = "/about";

		const mainNav = screen.getByRole("navigation", { name: "Main navigation" });
		const result = within(mainNav).getByRole("link", { name: "About" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should render no API item after the dead route was removed", () => {
		render(<Header />);

		const expectedResult = null;

		const result = screen.queryByRole("link", { name: "API" });

		expect(result).toBe(expectedResult);
	});

	it("should label the hamburger control 'Open menu' when the mobile menu is closed", () => {
		render(<Header />);

		const expectedResult = "Open menu";

		const result = screen.getByRole("button", { name: "Open menu" });

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it("should relabel the hamburger control 'Close menu' when it is opened", async () => {
		render(<Header />);
		const user = userEvent.setup();

		const expectedResult = "Close menu";

		await user.click(screen.getByRole("button", { name: "Open menu" }));
		const result = screen.getByRole("button", { name: "Close menu" });

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it("should close the mobile menu when the reader taps outside it", async () => {
		render(
			<>
				<Header />
				<p>Page</p>
			</>,
		);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Open menu" }));

		const expectedResult = "false";

		await user.click(screen.getByText("Page"));
		const result = screen
			.getByRole("button", { name: "Open menu" })
			.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should keep the mobile menu open when a tap inside it removes its own target", async () => {
		render(<Header />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Open menu" }));
		// The hamburger icon swaps from the menu glyph to the X during the tap
		// that opens the menu, so the target of that click leaves the page
		// before the click reaches the document.
		const glyph = document.createElement("span");
		glyph.textContent = "Glyph";
		screen.getByRole("banner").append(glyph);
		glyph.addEventListener("click", () => glyph.remove());

		const expectedResult = "true";

		await user.click(glyph);
		const result = screen
			.getByRole("button", { name: "Close menu" })
			.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should keep the mobile menu open when the reader taps inside it", async () => {
		render(<Header />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Open menu" }));

		const expectedResult = "true";

		await user.click(screen.getByText("Theme"));
		const result = screen
			.getByRole("button", { name: "Close menu" })
			.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should keep the mobile menu open when the reader picks a theme", async () => {
		render(<Header />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Open menu" }));
		const mobileMenu = screen.getByRole("navigation", {
			name: "Mobile navigation",
		});
		await user.click(
			within(mobileMenu).getByRole("button", { name: /theme/i }),
		);

		const expectedResult = "true";

		await user.click(
			await screen.findByRole("menuitemradio", { name: /dark/i }),
		);
		const result = screen
			.getByRole("button", { name: "Close menu" })
			.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should keep the mobile menu open when a tap outside closes the theme menu", async () => {
		render(
			<>
				<Header />
				<p>Page</p>
			</>,
		);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Open menu" }));
		const mobileMenu = screen.getByRole("navigation", {
			name: "Mobile navigation",
		});
		await user.click(
			within(mobileMenu).getByRole("button", { name: /theme/i }),
		);
		await screen.findByRole("menu");

		const expectedResult = "true";

		await user.click(screen.getByText("Page"));
		const result = screen
			.getByRole("button", { name: "Close menu" })
			.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	describe("with motion", () => {
		// jsdom has no Web Animations, so the header takes its motion for blocked.
		beforeEach(() => {
			Element.prototype.animate = vi.fn();
		});
		afterEach(() => {
			Reflect.deleteProperty(Element.prototype, "animate");
		});

		it.each([
			["/", "Screener", false],
			["/", "About", false],
			["/about", "Home", false],
			["/about", "Contact", true],
		])(
			"should answer whether the menu still shows when the reader on %s just pressed %s",
			async (path, name, expectedResult) => {
				const user = userEvent.setup();
				render(<Header />, { initialEntries: [path] });

				await user.click(screen.getByRole("button", { name: "Open menu" }));
				await user.click(
					within(
						screen.getByRole("navigation", { name: "Mobile navigation" }),
					).getByRole("link", { name }),
				);
				const result =
					screen.queryByRole("button", { name: "Close menu" }) !== null;

				expect(result).toBe(expectedResult);
			},
		);
	});
});
