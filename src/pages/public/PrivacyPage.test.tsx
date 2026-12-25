import { describe, expect, it } from "vitest";

import { render, screen } from "../../test/render";
import PrivacyPage from "./PrivacyPage";

describe("PrivacyPage", () => {
	it("should render the Privacy Policy title", () => {
		render(<PrivacyPage />);

		const expectedResult = "Privacy Policy";

		const result = screen.getByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should link the contact form reference to the contact route", () => {
		render(<PrivacyPage />);

		const expectedResult = "/contact";

		const result = screen.getByRole("link", { name: "contact form" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should say that the contact form takes no messages when listing the collected data", () => {
		render(<PrivacyPage />);

		const expectedResult =
			"Our contact form takes no messages at the moment. Everything this policy says about the form applies from the day it takes messages. From that day, we collect the following personal data from it:";

		const result = screen.getByRole("link", { name: "contact form" });

		expect(result.parentElement).toHaveTextContent(expectedResult);
	});

	it("should link to the Resend privacy policy when listing processors", () => {
		render(<PrivacyPage />);

		const expectedResult = "https://resend.com/legal/privacy-policy";

		const result = screen.getByRole("link", { name: "Resend Privacy Policy" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should link to the Linear privacy policy when listing processors", () => {
		render(<PrivacyPage />);

		const expectedResult = "https://linear.app/privacy";

		const result = screen.getByRole("link", { name: "Linear Privacy Policy" });

		expect(result).toHaveAttribute("href", expectedResult);
	});

	it("should say what the visit statistics record when listing the collected data", () => {
		render(<PrivacyPage />);

		const expectedResult =
			"We also count the visits to this website. For each page view, Cloudflare Web Analytics records the address of the page, the website that led you to it, your country, your browser, operating system and type of device, and how fast the page loaded.";

		const result = screen.getByText(/^We also count the visits/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should name Cloudflare Web Analytics when listing processors", () => {
		render(<PrivacyPage />);

		const expectedResult = "Cloudflare Web Analytics";

		const result = screen.getByRole("heading", {
			level: 3,
			name: "Cloudflare Web Analytics",
		});

		expect(result).toHaveTextContent(expectedResult);
	});
});
