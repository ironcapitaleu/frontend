import userEvent from "@testing-library/user-event";
import { Link, useNavigate } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { render, screen } from "../test/render";
import { useScrollToTop } from "./useScrollToTop";

/** A frame that calls the hook, with a link to `to` and a Back button. */
function Frame({ to }: { to: string }) {
	const navigate = useNavigate();
	useScrollToTop();
	return (
		<>
			<Link to={to}>Open</Link>
			<button type="button" onClick={() => navigate(-1)}>
				Back
			</button>
		</>
	);
}

describe("useScrollToTop", () => {
	beforeEach(() => {
		vi.mocked(window.scrollTo).mockClear();
	});

	it("should scroll to the top when a link opens another page", async () => {
		const user = userEvent.setup();
		render(<Frame to="/companies/AAPL" />, { initialEntries: ["/companies"] });

		const expectedResult = [[{ top: 0, behavior: "instant" }]];

		await user.click(screen.getByRole("link", { name: "Open" }));
		const result = vi.mocked(window.scrollTo).mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should scroll to the top when a link opens another company", async () => {
		const user = userEvent.setup();
		render(<Frame to="/companies/MSFT" />, {
			initialEntries: ["/companies/AAPL"],
		});

		const expectedResult = 1;

		await user.click(screen.getByRole("link", { name: "Open" }));
		const result = vi.mocked(window.scrollTo).mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the place when a link opens another tab of the same company", async () => {
		const user = userEvent.setup();
		render(<Frame to="/companies/AAPL/segments" />, {
			initialEntries: ["/companies/AAPL"],
		});

		const expectedResult = 0;

		await user.click(screen.getByRole("link", { name: "Open" }));
		const result = vi.mocked(window.scrollTo).mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the place when the visitor goes back", async () => {
		const user = userEvent.setup();
		render(<Frame to="/about" />, {
			initialEntries: ["/companies", "/companies/AAPL"],
		});

		const expectedResult = 0;

		await user.click(screen.getByRole("button", { name: "Back" }));
		const result = vi.mocked(window.scrollTo).mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
