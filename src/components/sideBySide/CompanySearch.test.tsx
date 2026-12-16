import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { CompanyListing } from "@/lib/company/source";
import { CompanySearch } from "./CompanySearch";

const LISTINGS: readonly CompanyListing[] = [
	{ cik: "0000320193", name: "APPLE INC.", tickers: ["AAPL"] },
	{ cik: "0001018724", name: "AMAZON COM INC", tickers: ["AMZN"] },
	{
		cik: "0001326801",
		name: "META PLATFORMS, INC.",
		tickers: ["META", "METAM"],
	},
	{ cik: "0000000001", name: "ACME WITHOUT TICKER", tickers: [] },
	{ cik: "0000000002", name: "ACME BAD TICKER", tickers: ["$$$", "ACME"] },
];

/** Renders the search and types `text` into its field. */
async function typeInto(
	text: string,
	props: Partial<Parameters<typeof CompanySearch>[0]> = {},
) {
	const user = userEvent.setup();
	render(
		<CompanySearch
			listings={LISTINGS}
			chosen={[]}
			onPick={() => {}}
			{...props}
		/>,
	);
	await user.type(screen.getByRole("combobox"), text);
}

describe("CompanySearch", () => {
	it("should show no no-match line when the query is only a prefix", async () => {
		await typeInto("cik:");

		const expectedResult = null;

		const result = screen.queryByText(/No company to add matches/);

		expect(result).toBe(expectedResult);
	});

	it("should describe the field with the footer when a prefix is set", async () => {
		await typeInto("name:apple");

		const expectedResult = "Searching names only.";

		const result = screen.getByRole("combobox");

		expect(result).toHaveAccessibleDescription(expectedResult);
	});

	it("should write the prefix of a chip into the field when the chip is clicked", async () => {
		await typeInto("apple");

		const expectedResult = "name:apple";

		await userEvent.click(screen.getByRole("button", { name: "Names" }));

		const result = screen.getByRole("combobox");

		expect(result).toHaveValue(expectedResult);
	});

	it("should keep the focus in the field when a chip is clicked", async () => {
		const onBlur = vi.fn();
		await typeInto("apple", { onBlur });

		const expectedResult = 0;

		await userEvent.click(screen.getByRole("button", { name: "Names" }));

		const result = onBlur.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should name the prefixes in the description when no prefix is set", async () => {
		await typeInto("apple");

		const expectedResult =
			"Start with ticker:, cik:, or name: to search one field.";

		const result = screen.getByRole("combobox");

		expect(result).toHaveAccessibleDescription(expectedResult);
	});

	it("should ask for the text in the description when the query is only a prefix", async () => {
		await typeInto("ticker:");

		const expectedResult =
			"Searching tickers only. Type a ticker, such as brk-b.";

		const result = screen.getByRole("combobox");

		expect(result).toHaveAccessibleDescription(expectedResult);
	});

	it("should leave out a chosen company when its name matches", async () => {
		await typeInto("a", { chosen: ["AAPL"] });

		const expectedResult = ["AMZNAMAZON COM INC", "METAMETA PLATFORMS, INC."];

		const result = screen
			.getAllByRole("option")
			.map((option) => option.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a company without a ticker when its name matches", async () => {
		await typeInto("acme");

		const expectedResult = "No company to add matches “acme”.";

		const result = screen.getByRole("status").textContent;

		expect(result).toBe(expectedResult);
	});

	it("should pick the main ticker of the second match when the down arrow moves to it", async () => {
		const onPick = vi.fn();
		await typeInto("a{ArrowDown}{ArrowDown}{Enter}", { onPick });

		const expectedResult = [["AMZN"]];

		const result = onPick.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should pick the main ticker when a second ticker of the company matches", async () => {
		const onPick = vi.fn();
		await typeInto("metam{Enter}", { onPick });

		const expectedResult = [["META"]];

		const result = onPick.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should call onEscape when Escape is pressed", async () => {
		const onEscape = vi.fn();
		await typeInto("a{Escape}", { onEscape });

		const expectedResult = 1;

		const result = onEscape.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should empty the field when Escape is pressed", async () => {
		await typeInto("a{Escape}");

		const expectedResult = "";

		const result = (screen.getByRole("combobox") as HTMLInputElement).value;

		expect(result).toBe(expectedResult);
	});

	it("should leave out a company whose first ticker is not valid when its name matches", async () => {
		await typeInto("acme bad");

		const expectedResult = "No company to add matches “acme bad”.";

		const result = screen.getByRole("status").textContent;

		expect(result).toBe(expectedResult);
	});

	it("should pick the last match when the up arrow is pressed first", async () => {
		const onPick = vi.fn();
		await typeInto("a{ArrowUp}{Enter}", { onPick });

		const expectedResult = [["META"]];

		const result = onPick.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should pick a match when it is clicked", async () => {
		const onPick = vi.fn();
		const user = userEvent.setup();
		render(<CompanySearch listings={LISTINGS} chosen={[]} onPick={onPick} />);
		await user.type(screen.getByRole("combobox"), "amaz");
		await user.click(screen.getByRole("option"));

		const expectedResult = [["AMZN"]];

		const result = onPick.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should call onBlur when the field loses the focus", async () => {
		const onBlur = vi.fn();
		const user = userEvent.setup();
		render(
			<CompanySearch
				listings={LISTINGS}
				chosen={[]}
				onPick={() => {}}
				onBlur={onBlur}
				autoFocus
			/>,
		);
		await user.tab();

		const expectedResult = 1;

		const result = onBlur.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
