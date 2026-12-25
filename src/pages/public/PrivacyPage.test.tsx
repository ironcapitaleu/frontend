import { describe, expect, it } from "vitest";

import { render, screen, within } from "../../test/render";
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

	it("should list what a page view records when listing the collected data", () => {
		render(<PrivacyPage />);

		const expectedResult = [
			"the address of the page and of the first page of your visit, without the part after a question mark",
			"the page that led you here",
			"your country",
			"your browser, your operating system, and your type of device",
			"how fast the page loaded and reacted to you, how much its layout moved, and which parts of the page caused a delay or a movement",
			"how much memory the page used in your browser",
		];

		const list = screen.getByRole("list", { name: "Data of a page view" });
		const result = within(list)
			.getAllByRole("listitem")
			.map((item) => item.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should name the legal basis of the visit statistics when stating the purposes", () => {
		render(<PrivacyPage />);

		const expectedResult =
			"We count visits to learn which pages people use and how fast they load. The legal basis is our legitimate interest in improving this website (Art. 6(1)(f) GDPR and nDSG Art. 31).";

		const result = screen.getByText(/^We count visits to learn/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should say how long the visit statistics stay visible when stating the retention", () => {
		render(<PrivacyPage />);

		const expectedResult =
			"We can see the visit statistics of the last 6 months.";

		const result = screen.getByText(/^We can see the visit statistics/);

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
