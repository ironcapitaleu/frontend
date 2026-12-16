import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { FADED_PART_OPACITY } from "@/components/ui/chart";
import { type DonutPart, PartsDonut } from "./PartsDonut";

/** A side that opens, and two parts that do not. */
const PARTS: readonly DonutPart[] = [
	{
		key: "liabilities",
		name: "Liabilities",
		value: 300,
		color: "red",
		opens: true,
	},
	{ key: "debt", name: "Debt", value: 60, color: "blue" },
	{ key: "other", name: "Other", value: 40, color: "green" },
];

/** `PARTS` and a third part that does not open, so two pins leave one part unpinned. */
const FOUR_PARTS: readonly DonutPart[] = [
	...PARTS,
	{ key: "cash", name: "Cash", value: 100, color: "teal" },
];

/** Renders the ring with `PARTS`, a whole of 400 and `props` on top. */
function renderDonut(props: Partial<ComponentProps<typeof PartsDonut>> = {}) {
	return render(
		<PartsDonut
			parts={PARTS}
			format={(value) => `$${value}`}
			total="$400"
			label="Test ring"
			onPartClick={vi.fn()}
			{...props}
		/>,
	);
}

/** The legend row of the part whose name starts with `name`. */
function row(name: string): HTMLElement {
	return screen.getByRole("button", { name: new RegExp(`^${name}`) });
}

/** The text in the hole of the ring. */
function hole(): string | null | undefined {
	return document.querySelector('[data-slot="donut-hole"]')?.textContent;
}

/** Replays the events of a real tap: `pointerdown`, `focus`, then `click`. */
function tap(target: HTMLElement) {
	fireEvent.pointerDown(target, { pointerType: "touch" });
	target.focus();
	fireEvent.click(target, { detail: 1 });
}

/** Replays a tap that takes no focus, as a tap on a slice of the ring does. */
function tapWithoutFocus(target: HTMLElement) {
	fireEvent.pointerDown(target, { pointerType: "touch" });
	fireEvent.click(target, { detail: 1 });
}

/** Moves the pointer and the focus off `target`. */
function leave(target: HTMLElement) {
	fireEvent.mouseLeave(target);
	target.blur();
}

describe("PartsDonut", () => {
	it("should keep a part in the hole when it was clicked and the pointer leaves", async () => {
		renderDonut();
		const debt = row("Debt");
		await userEvent.click(debt);
		leave(debt);

		const expectedResult = "Debt$6015.0%";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should show the whole when a pinned part is clicked again and the pointer leaves", async () => {
		renderDonut();
		const debt = row("Debt");
		await userEvent.click(debt);
		await userEvent.click(debt);
		leave(debt);

		const expectedResult = "$400";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should name the count, the sum and the share in the hole when two parts are pinned", async () => {
		renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = "2 parts$10020.0%";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should fade the row of an unpinned part when two parts are pinned", async () => {
		renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = String(FADED_PART_OPACITY);

		const result = row("Cash").style.opacity;

		expect(result).toBe(expectedResult);
	});

	it("should keep the row of the first pin lit when a second part is pinned", async () => {
		renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = "1";

		const result = row("Debt").style.opacity;

		expect(result).toBe(expectedResult);
	});

	it("should keep the row of the second pin lit when two parts are pinned", async () => {
		renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = "1";

		const result = row("Other").style.opacity;

		expect(result).toBe(expectedResult);
	});

	it("should pin a part when it is the only part that does not open", async () => {
		renderDonut({ parts: PARTS.slice(0, 2) });
		const debt = row("Debt");
		await userEvent.click(debt);
		leave(debt);

		const expectedResult = "Debt$6016.7%";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should clear the pins when a change of parts leaves every part that does not open pinned", async () => {
		const view = renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = "$400";

		view.rerender(
			<PartsDonut
				parts={FOUR_PARTS.filter(({ key }) => key !== "cash")}
				format={(value) => `$${value}`}
				total="$400"
				label="Test ring"
				onPartClick={vi.fn()}
			/>,
		);
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should keep the other pin when one of two pinned parts is clicked again", async () => {
		renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		await userEvent.click(row("Debt"));
		leave(row("Debt"));

		const expectedResult = "Other$408.0%";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should clear every pin when a click would pin every part that does not open", async () => {
		renderDonut();
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = "$400";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should name only the hovered part when the pointer rests on a part while two are pinned", async () => {
		renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));

		const expectedResult = "Cash$10020.0%";

		await userEvent.hover(row("Cash"));
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should sum only the values that are there when a pinned part has no value", async () => {
		renderDonut({
			parts: [
				...FOUR_PARTS,
				{ key: "gap", name: "Gap", value: null, color: "grey" },
			],
		});
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Gap"));
		leave(row("Gap"));

		const expectedResult = "2 parts$6012.0%";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should keep the pin whose part stays when the other pinned part leaves the ring", async () => {
		const view = renderDonut({ parts: FOUR_PARTS });
		await userEvent.click(row("Debt"));
		await userEvent.click(row("Cash"));
		leave(row("Cash"));

		const expectedResult = "Debt$6015.0%";

		view.rerender(
			<PartsDonut
				parts={FOUR_PARTS.filter(({ key }) => key !== "cash")}
				format={(value) => `$${value}`}
				total="$400"
				label="Test ring"
				onPartClick={vi.fn()}
			/>,
		);
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should mark the pinned row as pressed when its part is pinned", async () => {
		renderDonut();

		const expectedResult = "true";

		await userEvent.click(row("Debt"));
		const result = row("Debt").getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should give a row that opens no pressed state when it opens its part", () => {
		renderDonut();

		const expectedResult = null;

		const result = row("Liabilities").getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should call onPartClick with the index when a part that opens is clicked", async () => {
		const onPartClick = vi.fn();
		renderDonut({ onPartClick });

		const expectedResult = [[0]];

		await userEvent.click(row("Liabilities"));
		const result = onPartClick.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should pin a part that opens when no onPartClick is given", async () => {
		renderDonut({ onPartClick: undefined });
		const liabilities = row("Liabilities");
		await userEvent.click(liabilities);
		leave(liabilities);

		const expectedResult = "Liabilities$30075.0%";

		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should not open a part when the first tap lands on it", () => {
		const onPartClick = vi.fn();
		renderDonut({ onPartClick });

		const expectedResult = 0;

		tap(row("Liabilities"));
		const result = onPartClick.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should open a part when the second tap lands on it", () => {
		const onPartClick = vi.fn();
		renderDonut({ onPartClick });

		const expectedResult = [[0]];

		tap(row("Liabilities"));
		tap(row("Liabilities"));
		const result = onPartClick.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should not open a part when it is tapped after a pin on another part", () => {
		const onPartClick = vi.fn();
		renderDonut({ onPartClick });

		const expectedResult = 0;

		tapWithoutFocus(row("Liabilities"));
		tapWithoutFocus(row("Debt"));
		tapWithoutFocus(row("Liabilities"));
		const result = onPartClick.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should show the whole when a pinned part is tapped again", () => {
		renderDonut();

		const expectedResult = "$400";

		tap(row("Debt"));
		tap(row("Debt"));
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should drop the pin when the pinned part leaves the ring", async () => {
		const view = renderDonut();
		await userEvent.click(row("Debt"));
		leave(row("Debt"));

		const expectedResult = "$400";

		view.rerender(
			<PartsDonut
				parts={PARTS.filter(({ key }) => key !== "debt")}
				format={(value) => `$${value}`}
				total="$400"
				label="Test ring"
			/>,
		);
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should keep the pin when the other parts change", async () => {
		const view = renderDonut();
		await userEvent.click(row("Debt"));
		leave(row("Debt"));

		const expectedResult = "Debt$6016.7%";

		view.rerender(
			<PartsDonut
				parts={PARTS.filter(({ key }) => key !== "other")}
				format={(value) => `$${value}`}
				total="$400"
				label="Test ring"
			/>,
		);
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should give no share when the whole is missing", () => {
		renderDonut({ whole: null });

		const expectedResult = "";

		const result = row("Debt").querySelector("[data-part=share]")?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should give the share of the whole when the whole is given", () => {
		renderDonut({ whole: 600 });

		const expectedResult = "10.0%";

		const result = row("Debt").querySelector("[data-part=share]")?.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should write a dash in the hole when the pinned part has no value", async () => {
		renderDonut({
			parts: [
				...PARTS,
				{ key: "gap", name: "Gap", value: null, color: "grey" },
			],
		});
		const gap = row("Gap");
		await userEvent.click(gap);
		leave(gap);

		const expectedResult = "Gap—";

		const result = hole();

		expect(result).toBe(expectedResult);
	});
});
