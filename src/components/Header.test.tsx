import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { alwaysAuthenticatedAuth } from "../test/fixtures/auth/always-authenticated";
import { alwaysFailingAuth } from "../test/fixtures/auth/always-failing";
import { signedInUntilSignOutAuth } from "../test/fixtures/auth/signed-in-until-sign-out";
import { fakeUser } from "../test/fixtures/auth/user";
import { act, fireEvent, render, screen, within } from "../test/render";
import Header from "./Header";
import { Toaster, toast } from "./ui/sonner";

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

	describe("right after a press on a menu link", () => {
		const press = (name: string) =>
			fireEvent.click(screen.getByRole("button", { name }));

		/** Opens the menu and presses "About" the given number of times. */
		const renderPressed = (presses: number) => {
			const { unmount } = render(<Header />);
			vi.useFakeTimers();
			press("Open menu");
			const menu = screen.getByRole("navigation", {
				name: "Mobile navigation",
			});
			for (let count = 0; count < presses; count += 1) {
				fireEvent.click(within(menu).getByRole("link", { name: "About" }));
			}
			return { unmount };
		};

		afterEach(() => {
			vi.useRealTimers();
		});

		it.each([
			["one press", 1],
			["two presses", 2],
		])("should leave no timer when it goes away after %s", (_, presses) => {
			const { unmount } = renderPressed(presses);

			const expectedResult = 0;

			unmount();
			const result = vi.getTimerCount();

			expect(result).toBe(expectedResult);
		});

		it("should keep the menu open when the reader opens it again", () => {
			renderPressed(1);

			const expectedResult = "true";

			press("Close menu");
			press("Open menu");
			act(() => {
				vi.advanceTimersByTime(300);
			});
			const result = screen
				.getByRole("button", { name: /^(Open|Close) menu$/ })
				.getAttribute("aria-expanded");

			expect(result).toBe(expectedResult);
		});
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

	describe("account", () => {
		afterEach(() => {
			act(() => toast.dismiss());
		});

		it("should link to the sign-in page when the visitor is signed out", async () => {
			render(<Header />);

			const expectedResult = "/login";

			const mainNav = screen.getByRole("navigation", {
				name: "Main navigation",
			});
			const result = await within(mainNav).findByRole("link", {
				name: "Sign in",
			});

			expect(result).toHaveAttribute("href", expectedResult);
		});

		it("should show neither the link nor the menu when the first lookup of the user runs", () => {
			render(<Header />, {
				gateway: {
					...alwaysAuthenticatedAuth(),
					getCurrentUser: () => new Promise(() => {}),
				},
			});

			const expectedResult = [null, null];

			const result = [
				screen.queryByRole("link", { name: "Sign in" }),
				screen.queryByRole("button", { name: "Account" }),
			];

			expect(result).toEqual(expectedResult);
		});

		it("should show no sign-in link when the site has no accounts", () => {
			render(<Header />, { hasAccounts: false });

			const expectedResult: HTMLElement[] = [];

			const result = screen.queryAllByText("Sign in");

			expect(result).toEqual(expectedResult);
		});

		it("should show no sign-in link when the user is signed in", async () => {
			render(<Header />, { gateway: alwaysAuthenticatedAuth() });

			const expectedResult = null;

			await screen.findByRole("button", { name: "Account" });
			const result = screen.queryByRole("link", { name: "Sign in" });

			expect(result).toBe(expectedResult);
		});

		it.each([
			["the account menu", "Account", "menuitem"],
			["the mobile menu", "Open menu", "button"],
		])(
			"should show the sign-in link when the user picks Sign out in %s",
			async (_place, opener, role) => {
				render(<Header />, { gateway: signedInUntilSignOutAuth() });
				const user = userEvent.setup();

				const expectedResult = "/login";

				await screen.findByRole("button", { name: "Account" });
				await user.click(screen.getByRole("button", { name: opener }));
				await user.click(await screen.findByRole(role, { name: "Sign out" }));
				const mainNav = screen.getByRole("navigation", {
					name: "Main navigation",
				});
				const result = await within(mainNav).findByRole("link", {
					name: "Sign in",
				});

				expect(result).toHaveAttribute("href", expectedResult);
			},
		);

		it("should close the mobile menu when the user signs out there", async () => {
			render(<Header />, { gateway: signedInUntilSignOutAuth() });
			const user = userEvent.setup();

			const expectedResult = "false";

			await screen.findByRole("button", { name: "Account" });
			await user.click(screen.getByRole("button", { name: "Open menu" }));
			await user.click(screen.getByRole("button", { name: "Sign out" }));
			const result = screen
				.getByRole("button", { name: "Open menu" })
				.getAttribute("aria-expanded");

			expect(result).toBe(expectedResult);
		});

		it.each([
			["succeeds", alwaysAuthenticatedAuth(), "You are signed out."],
			[
				"fails",
				{ ...alwaysFailingAuth(), getCurrentUser: async () => fakeUser },
				"The sign-out did not work. Try again.",
			],
		])(
			"should report the outcome when the sign-out %s",
			async (_outcome, gateway, expectedResult) => {
				render(
					<>
						<Header />
						<Toaster />
					</>,
					{ gateway },
				);
				const user = userEvent.setup();

				await user.click(
					await screen.findByRole("button", { name: "Account" }),
				);
				await user.click(
					await screen.findByRole("menuitem", { name: "Sign out" }),
				);
				const result = await screen.findByText(expectedResult);

				expect(result).toBeInTheDocument();
			},
		);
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
