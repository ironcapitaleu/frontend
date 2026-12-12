import { describe, expect, it } from "vitest";

import { render, screen } from "../../test/render";
import NotFoundPage from "./NotFoundPage";

describe("NotFoundPage", () => {
	it("should render the 404 code when the page is missing", () => {
		render(<NotFoundPage />);

		const expectedResult = "404";

		const result = screen.getByText("404");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should offer a link back home when the page is missing", () => {
		render(<NotFoundPage />);

		const expectedResult = "/";

		const result = screen.getByRole("link", { name: "Home" });

		expect(result).toHaveAttribute("href", expectedResult);
	});
});
