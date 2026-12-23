import { StrictMode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { PageTravelContext } from "../../contexts/PageTravelContext";
import { render, screen } from "../../test/render";
import { BUILD_IN_PLAYED_KEY } from "../../lib/brand/buildIn";
import HomePage from "./HomePage";

describe("HomePage", () => {
	beforeEach(() => {
		sessionStorage.clear();
	});

	it("should build in the mark when the visit has not played it", () => {
		render(<HomePage />);

		const expectedResult = true;

		const result = screen
			.getByRole("heading", { level: 1 })
			.classList.contains("apex-build");

		expect(result).toBe(expectedResult);
	});

	it("should build in the mark when the page renders in StrictMode", () => {
		render(
			<StrictMode>
				<HomePage />
			</StrictMode>,
		);

		const expectedResult = true;

		const result = screen
			.getByRole("heading", { level: 1 })
			.classList.contains("apex-build");

		expect(result).toBe(expectedResult);
	});

	it("should not build in the mark when the visit already played it", () => {
		sessionStorage.setItem(BUILD_IN_PLAYED_KEY, "1");
		render(<HomePage />);

		const expectedResult = false;

		const result = screen
			.getByRole("heading", { level: 1 })
			.classList.contains("apex-build");

		expect(result).toBe(expectedResult);
	});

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

	it("should not build in the mark when the visitor arrives by the travel of the mark", () => {
		render(
			<PageTravelContext
				value={{ isTraveling: true, whenStill: () => Promise.resolve() }}
			>
				<HomePage />
			</PageTravelContext>,
		);

		const expectedResult = { builds: false, played: "1" };

		const result = {
			builds: screen
				.getByRole("heading", { level: 1 })
				.classList.contains("apex-build"),
			played: sessionStorage.getItem(BUILD_IN_PLAYED_KEY),
		};

		expect(result).toEqual(expectedResult);
	});
});
