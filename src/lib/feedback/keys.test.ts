import { afterEach, describe, expect, it } from "vitest";

import { isShortcut } from "./keys";

function pressOn(html: string, init: KeyboardEventInit): KeyboardEvent {
	document.body.innerHTML = html;
	const event = new KeyboardEvent("keydown", { bubbles: true, ...init });
	(document.body.firstElementChild ?? document.body).dispatchEvent(event);
	return event;
}

afterEach(() => {
	document.body.innerHTML = "";
});

describe("isShortcut", () => {
	it.each([
		["the page holds the focus", "<p>Text</p>", { key: "m" }, "m", true],
		["Caps Lock is on", "<p>Text</p>", { key: "M" }, "m", true],
		["a button holds the focus", "<button></button>", { key: "m" }, "m", true],
		["another key is pressed", "<p>Text</p>", { key: "n" }, "m", false],
		["Ctrl is held", "<p>Text</p>", { key: "m", ctrlKey: true }, "m", false],
		[
			"the command key is held",
			"<p></p>",
			{ key: "m", metaKey: true },
			"m",
			false,
		],
		["Alt is held", "<p>Text</p>", { key: "m", altKey: true }, "m", false],
		["the key repeats", "<p>Text</p>", { key: "x", repeat: true }, "x", false],
		["a field holds the focus", "<input />", { key: "x" }, "x", false],
		[
			"a note holds the focus",
			"<textarea></textarea>",
			{ key: "x" },
			"x",
			false,
		],
		[
			"a list holds the focus",
			'<div role="listbox"></div>',
			{ key: "m" },
			"m",
			false,
		],
		["Enter lands on the page", "<p>Text</p>", { key: "Enter" }, "Enter", true],
		[
			"Enter lands on a button",
			"<button></button>",
			{ key: "Enter" },
			"Enter",
			false,
		],
		[
			"Enter lands on a link",
			'<a href="/"></a>',
			{ key: "Enter" },
			"Enter",
			false,
		],
	])(
		"should tell a shortcut from a key of the page when %s",
		(_case, html, init, key, expectedResult) => {
			const event = pressOn(html, init);

			const result = isShortcut(event, key);

			expect(result).toBe(expectedResult);
		},
	);

	it("should leave Enter to the page when a chart already used it", () => {
		const event = new KeyboardEvent("keydown", {
			key: "Enter",
			cancelable: true,
		});
		event.preventDefault();

		const expectedResult = false;

		const result = isShortcut(event, "Enter");

		expect(result).toBe(expectedResult);
	});
});
