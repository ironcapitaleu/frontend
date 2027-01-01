import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { render, screen } from "../test/render";
import Footer from "./Footer";

describe("Footer", () => {
	it("should display the current year in the copyright notice when a visitor reads the footer", () => {
		render(<Footer onSendFeedback={() => {}} />);

		const expectedResult = `© ${new Date().getFullYear()} Arkadic. All rights reserved.`;

		const result = screen.getByText(/All rights reserved/i);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should link to the list of every company when a visitor reads the footer", () => {
		render(<Footer onSendFeedback={() => {}} />);

		const expectedResult = "/companies";

		const result = screen.getByRole("link", { name: "Companies" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should link to the privacy policy when a visitor reads the footer", () => {
		render(<Footer onSendFeedback={() => {}} />);

		const expectedResult = "/privacy";

		const result = screen.getByRole("link", { name: "Privacy Policy" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should link to the sitemap when a visitor reads the footer", () => {
		render(<Footer onSendFeedback={() => {}} />);

		const expectedResult = "/sitemap";

		const result = screen.getByRole("link", { name: "Sitemap" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should open the feedback panel when the visitor clicks Send feedback", async () => {
		const onSendFeedback = vi.fn();
		render(<Footer onSendFeedback={onSendFeedback} />);
		const user = userEvent.setup();

		const expectedResult = 1;

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
		const result = onSendFeedback.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
