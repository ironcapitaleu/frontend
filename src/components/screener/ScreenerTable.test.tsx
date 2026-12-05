import { describe, expect, it } from "vitest";

import { GOLD_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";
import { render, screen, within } from "@/test/render";

import { ScreenerTable } from "./ScreenerTable";

describe("ScreenerTable", () => {
	it("should hold the visible header in the name of every sort button when the table renders", () => {
		render(
			<ScreenerTable
				rows={GOLD_SCREENER_ROWS}
				sortConfig={null}
				onSort={() => {}}
				onSelect={() => {}}
			/>,
		);
		const header = screen.getAllByRole("rowgroup")[0];

		const expectedResult: string[] = [];

		const buttons = within(header).getAllByRole("button");
		const result = buttons
			.filter((button) => {
				const visible = (button.textContent ?? "").toLowerCase();
				const named = within(header).queryAllByRole("button", {
					name: (name) => name.toLowerCase().includes(visible),
				});
				return !named.includes(button);
			})
			.map((button) => button.textContent);

		expect(result).toEqual(expectedResult);
	});
});
