import { describe, expect, it } from "vitest";

import { render, screen } from "../../test/render";
import HomePage from "./HomePage";

describe("HomePage", () => {
	it("should render the brand heading", () => {
		render(<HomePage />);

		const expectedResult = "Arkadic";

		const result = screen.getByRole("heading", { name: "Arkadic" });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render the brand heading at document level 1", () => {
		render(<HomePage />);

		const expectedResult = "Arkadic";

		const result = screen.getByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render the product tagline", () => {
		render(<HomePage />);

		const expectedResult = "Research businesses.";

		const result = screen.getByText("Research businesses.");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render the search field", () => {
		render(<HomePage />);

		const expectedResult = "Search by ticker or company";

		const result = screen.getByRole("combobox");

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
