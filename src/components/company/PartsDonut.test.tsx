import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { type DonutPart, PartsDonut } from "./PartsDonut";

/** Two sides that open, and two parts that do not. */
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

		const expectedResult = "Debt$6015.0%";

		await userEvent.click(debt);
		leave(debt);
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should show the whole when a pinned part is clicked again and the pointer leaves", async () => {
		renderDonut();
		const debt = row("Debt");

		const expectedResult = "$400";

		await userEvent.click(debt);
		await userEvent.click(debt);
		leave(debt);
		const result = hole();

		expect(result).toBe(expectedResult);
	});

	it("should move the pin when another part is clicked", async () => {
		renderDonut();

		const expectedResult = "Other$4010.0%";

		await userEvent.click(row("Debt"));
		await userEvent.click(row("Other"));
		leave(row("Other"));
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

		const expectedResult = "Liabilities$30075.0%";

		await userEvent.click(liabilities);
		leave(liabilities);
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

	it("should read a part that opens when it is tapped after a pin on another part", () => {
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

		const expectedResult = "Gap—";

		await userEvent.click(gap);
		leave(gap);
		const result = hole();

		expect(result).toBe(expectedResult);
	});
});
