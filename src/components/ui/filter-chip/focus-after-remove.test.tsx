import { fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";

import { FilterChip } from "./filter-chip";
import {
	CHIP_REMOVE_SLOT,
	focusAfterRemove,
	useFocusAfterRemove,
} from "./focus-after-remove";

/** Builds a scope with one remove button per name in `chips`, then a control named "Chart". */
function scopeWith(chips: readonly string[]): HTMLElement {
	const scope = document.createElement("div");
	for (const name of chips) {
		const remove = document.createElement("button");
		remove.dataset.slot = CHIP_REMOVE_SLOT;
		remove.textContent = name;
		scope.append(remove);
	}
	const control = document.createElement("button");
	control.textContent = "Chart";
	scope.append(control);
	document.body.replaceChildren(scope);
	return scope;
}

/** The text of the focused control, or `null` when focus sits on the page body. */
function focusedText(): string | null {
	const active = document.activeElement;
	return active === null || active === document.body
		? null
		: active.textContent;
}

describe("focusAfterRemove", () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	it("should focus the remove button that takes the place of the removed chip when one follows it", () => {
		const scope = scopeWith(["Liabilities", "Equity"]);

		const expectedResult = "Equity";

		focusAfterRemove(scope, 1);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});

	it("should focus the last remove button when the removed chip was the last of the row", () => {
		const scope = scopeWith(["Liabilities"]);

		const expectedResult = "Liabilities";

		focusAfterRemove(scope, 1);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});

	it("should focus the first control after the row when no chip is left", () => {
		const scope = scopeWith([]);

		const expectedResult = "Chart";

		focusAfterRemove(scope, 0);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});

	it("should skip a hidden control when no chip is left", () => {
		const scope = scopeWith([]);
		const hidden = document.createElement("button");
		hidden.textContent = "Hidden";
		hidden.checkVisibility = () => false;
		scope.prepend(hidden);

		const expectedResult = "Chart";

		focusAfterRemove(scope, 0);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});

	it("should skip a disabled control with a tabindex when no chip is left", () => {
		const scope = scopeWith([]);
		const disabled = document.createElement("input");
		disabled.disabled = true;
		disabled.tabIndex = 0;
		scope.prepend(disabled);

		const expectedResult = "Chart";

		focusAfterRemove(scope, 0);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});

	it("should skip a control in a disabled fieldset when no chip is left", () => {
		const scope = scopeWith([]);
		const fieldset = document.createElement("fieldset");
		fieldset.disabled = true;
		const inside = document.createElement("button");
		inside.textContent = "Inside";
		fieldset.append(inside);
		scope.prepend(fieldset);

		const expectedResult = "Chart";

		focusAfterRemove(scope, 0);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});

	it("should skip a link with tabindex -1 when no chip is left", () => {
		const scope = scopeWith([]);
		const link = document.createElement("a");
		link.href = "#skipped";
		link.tabIndex = -1;
		link.textContent = "Skipped";
		scope.prepend(link);

		const expectedResult = "Chart";

		focusAfterRemove(scope, 0);
		const result = focusedText();

		expect(result).toBe(expectedResult);
	});
});

/** A text field, then a row of chips A and B whose × removes the chip with the hook. */
function FieldThenChips() {
	const [chips, setChips] = React.useState(["A", "B"]);
	const { scopeRef, removing } = useFocusAfterRemove<HTMLDivElement>();
	return (
		<>
			<input aria-label="Outside" />
			<div ref={scopeRef}>
				{chips.map((chip, index) => (
					<FilterChip
						key={chip}
						label={chip}
						onRemove={() => {
							removing(index);
							setChips((all) => all.filter((one) => one !== chip));
						}}
					/>
				))}
			</div>
		</>
	);
}

describe("useFocusAfterRemove", () => {
	it("should leave focus in place when focus did not fall to the page body", () => {
		render(<FieldThenChips />);
		const outside = screen.getByRole("textbox", { name: "Outside" });
		outside.focus();

		const expectedResult = outside;

		// A user-event click focuses the ×, and its removal drops focus to the body.
		// `fireEvent` leaves focus in the field, which is the case under test.
		fireEvent.click(screen.getByRole("button", { name: "Remove A filter" }));
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});
});
