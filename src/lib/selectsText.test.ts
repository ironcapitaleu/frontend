import { afterEach, describe, expect, it } from "vitest";

import { selectsText } from "./selectsText";

afterEach(() => {
	window.getSelection()?.removeAllRanges();
	document.body.replaceChildren();
});

describe("selectsText", () => {
	it("should return true when the reader has text selected", () => {
		document.body.append("$133.7B");
		window.getSelection()?.selectAllChildren(document.body);

		const expectedResult = true;

		const result = selectsText();

		expect(result).toBe(expectedResult);
	});

	it("should return false when no text is selected", () => {
		const expectedResult = false;

		const result = selectsText();

		expect(result).toBe(expectedResult);
	});
});
