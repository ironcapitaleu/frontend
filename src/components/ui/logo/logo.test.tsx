import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo } from "./logo";

describe("Logo", () => {
	it("should keep the gap between mark and name when the caller passes a style", () => {
		render(<Logo arrangement="inline" size={40} style={{ opacity: 0.8 }} />);

		const expectedResult = "12px";

		const result = screen.getByRole("img", { name: "Arkadic" }).style.gap;

		expect(result).toBe(expectedResult);
	});

	it("should space the name by 14 % of the size when the name sits under the mark", () => {
		render(<Logo arrangement="stacked" size={100} />);

		const expectedResult = "14px";

		const result = screen.getByRole("img", { name: "Arkadic" }).style.gap;

		expect(result).toBe(expectedResult);
	});

	it("should leave out the gap when the mark stands alone", () => {
		render(<Logo arrangement="mark" />);

		const expectedResult = "";

		const result = screen.getByRole("img", { name: "Arkadic" }).style.gap;

		expect(result).toBe(expectedResult);
	});
});
