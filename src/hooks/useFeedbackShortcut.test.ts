import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { isFeedbackShortcut, useFeedbackShortcut } from "./useFeedbackShortcut";

const PRESS = {
	key: "K",
	metaKey: false,
	ctrlKey: true,
	shiftKey: true,
	altKey: false,
};

describe("isFeedbackShortcut", () => {
	it("should match when the visitor presses Ctrl+Shift+K", () => {
		const expectedResult = true;

		const result = isFeedbackShortcut(PRESS);

		expect(result).toBe(expectedResult);
	});

	it("should match when the visitor presses Command+Shift+K", () => {
		const expectedResult = true;

		const result = isFeedbackShortcut({
			...PRESS,
			metaKey: true,
			ctrlKey: false,
		});

		expect(result).toBe(expectedResult);
	});

	it("should not match when the visitor leaves out Shift", () => {
		const expectedResult = false;

		const result = isFeedbackShortcut({ ...PRESS, shiftKey: false, key: "k" });

		expect(result).toBe(expectedResult);
	});

	it("should not match when the visitor also holds Alt", () => {
		const expectedResult = false;

		const result = isFeedbackShortcut({ ...PRESS, altKey: true });

		expect(result).toBe(expectedResult);
	});
});

describe("useFeedbackShortcut", () => {
	it("should call the handler when the visitor presses the shortcut", () => {
		const onShortcut = vi.fn();
		renderHook(() => useFeedbackShortcut(onShortcut));

		const expectedResult = 1;

		window.dispatchEvent(new KeyboardEvent("keydown", PRESS));
		const result = onShortcut.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
