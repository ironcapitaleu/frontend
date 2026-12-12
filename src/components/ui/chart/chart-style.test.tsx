import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChartStyle } from "./chart";

describe("ChartStyle", () => {
	it("should stop the dark colors at a light scope and at print when it writes the dark rule", () => {
		const { container } = render(
			<ChartStyle
				id="c1"
				config={{
					sales: { label: "Sales", theme: { light: "red", dark: "blue" } },
				}}
			/>,
		);

		const expectedResult =
			"@media screen {\n.dark [data-chart=c1]:not(.light [data-chart=c1]) {";

		const result = container.querySelector("style")?.textContent ?? "";

		expect(result).toContain(expectedResult);
	});
});
