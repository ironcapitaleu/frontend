import { act, render, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
	fadedKeys,
	liftedKeys,
	type SeriesFocus,
	SeriesFocusProvider,
	toggleFocus,
	useLinePress,
	useSeriesFocus,
} from "./series-focus";

const KEYS = ["apple", "microsoft", "nvidia"];

describe("toggleFocus", () => {
	it("should focus one series when the first entry is clicked", () => {
		const expectedResult = ["microsoft"];

		const result = toggleFocus([], "microsoft", KEYS);

		expect(result).toEqual(expectedResult);
	});

	it("should add a series in the order of the chart when a second entry is clicked", () => {
		const expectedResult = ["apple", "microsoft"];

		const result = toggleFocus(["microsoft"], "apple", KEYS);

		expect(result).toEqual(expectedResult);
	});

	it("should take a series out when its focused entry is clicked", () => {
		const expectedResult = ["apple"];

		const result = toggleFocus(["apple", "microsoft"], "microsoft", KEYS);

		expect(result).toEqual(expectedResult);
	});

	it("should clear the focus when the last focused entry is clicked", () => {
		const expectedResult: string[] = [];

		const result = toggleFocus(["apple"], "apple", KEYS);

		expect(result).toEqual(expectedResult);
	});

	it("should clear the focus when it would hold every series", () => {
		const expectedResult: string[] = [];

		const result = toggleFocus(["apple", "microsoft"], "nvidia", KEYS);

		expect(result).toEqual(expectedResult);
	});
});

describe("fadedKeys", () => {
	it("should fade nothing when no focus and no preview hold", () => {
		const expectedResult: string[] = [];

		const result = [...fadedKeys(KEYS, [], null)];

		expect(result).toEqual(expectedResult);
	});

	it("should fade every series outside the focus when a focus holds", () => {
		const expectedResult = ["microsoft", "nvidia"];

		const result = [...fadedKeys(KEYS, ["apple"], null)];

		expect(result).toEqual(expectedResult);
	});

	it("should keep the previewed series alone at full color when no focus holds", () => {
		const expectedResult = ["apple", "microsoft"];

		const result = [...fadedKeys(KEYS, [], "nvidia")];

		expect(result).toEqual(expectedResult);
	});

	it("should add the previewed series to the focus when a focus holds", () => {
		const expectedResult = ["microsoft"];

		const result = [...fadedKeys(KEYS, ["apple"], "nvidia")];

		expect(result).toEqual(expectedResult);
	});

	it("should fade nothing when the focus names no series of the chart", () => {
		const expectedResult: string[] = [];

		const result = [...fadedKeys(KEYS, ["meta"], null)];

		expect(result).toEqual(expectedResult);
	});

	it("should fade nothing when the focus names every series", () => {
		const expectedResult: string[] = [];

		const result = [...fadedKeys(KEYS, KEYS, null)];

		expect(result).toEqual(expectedResult);
	});
});

describe("liftedKeys", () => {
	it("should lift nothing when no focus and no preview hold", () => {
		const expectedResult: string[] = [];

		const result = [...liftedKeys(KEYS, [], null)];

		expect(result).toEqual(expectedResult);
	});

	it("should lift the focus and the previewed series when both hold", () => {
		const expectedResult = ["apple", "nvidia"];

		const result = [...liftedKeys(KEYS, ["apple"], "nvidia")];

		expect(result).toEqual(expectedResult);
	});

	it("should lift nothing when the focus names every series", () => {
		const expectedResult: string[] = [];

		const result = [...liftedKeys(KEYS, KEYS, null)];

		expect(result).toEqual(expectedResult);
	});

	it("should lift the preview alone when the focus names every series", () => {
		const expectedResult = ["nvidia"];

		const result = [...liftedKeys(KEYS, KEYS, "nvidia")];

		expect(result).toEqual(expectedResult);
	});

	it("should lift only the known series when the focus names one outside the chart", () => {
		const expectedResult = ["apple"];

		const result = [...liftedKeys(KEYS, ["apple", "meta"], null)];

		expect(result).toEqual(expectedResult);
	});

	it("should lift nothing when the chart has one series", () => {
		const expectedResult: string[] = [];

		const result = [...liftedKeys(["apple"], [], "apple")];

		expect(result).toEqual(expectedResult);
	});

	it("should lift nothing when the preview names no series of the chart", () => {
		const expectedResult: string[] = [];

		const result = [...liftedKeys(KEYS, [], "meta")];

		expect(result).toEqual(expectedResult);
	});
});

describe("useSeriesFocus", () => {
	it("should keep its own focus when no provider holds one", () => {
		const expectedResult = ["nvidia"];

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS));
		act(() => hook.current.toggle("nvidia"));
		const result = hook.current.focus;

		expect(result).toEqual(expectedResult);
	});

	it("should call the change callback when a provider follows a focus from outside", () => {
		const changes: string[][] = [];
		const expectedResult = [["apple", "nvidia"]];

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS), {
			wrapper: ({ children }) => (
				<SeriesFocusProvider
					keys={KEYS}
					focus={["apple"]}
					onFocusChange={(focus) => changes.push(focus)}
				>
					{children}
				</SeriesFocusProvider>
			),
		});
		act(() => hook.current.toggle("nvidia"));
		const result = changes;

		expect(result).toEqual(expectedResult);
	});

	it("should name only the known series in the focus when a focus from outside names others", () => {
		const expectedResult = ["apple"];

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS), {
			wrapper: ({ children }) => (
				<SeriesFocusProvider keys={KEYS} focus={["meta", "apple"]}>
					{children}
				</SeriesFocusProvider>
			),
		});
		const result = hook.current.focus;

		expect(result).toEqual(expectedResult);
	});

	it("should name every series as pressed when a focus from outside names every series", () => {
		const expectedResult = KEYS;

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS), {
			wrapper: ({ children }) => (
				<SeriesFocusProvider
					keys={KEYS}
					focus={["nvidia", "apple", "microsoft"]}
				>
					{children}
				</SeriesFocusProvider>
			),
		});
		const result = hook.current.named;

		expect(result).toEqual(expectedResult);
	});

	it("should clear the focus when clear is called", () => {
		const expectedResult: string[] = [];

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS));
		act(() => hook.current.toggle("nvidia"));
		act(() => hook.current.clear());
		const result = hook.current.focus;

		expect(result).toEqual(expectedResult);
	});
});

describe("useLinePress", () => {
	/** Renders the focus of `KEYS` with the press of its lines, and previews `nvidia`. */
	function renderPreviewedPress() {
		const { result: hook } = renderHook(() => {
			const focus = useSeriesFocus(KEYS);
			return { focus, linePress: useLinePress(focus) };
		});
		act(() => hook.current.focus.setPreview("nvidia"));
		return hook;
	}

	it("should draw a lifted line flat when the mouse presses it", () => {
		const expectedResult = false;

		const hook = renderPreviewedPress();
		act(() => hook.current.linePress.press("nvidia"));
		const result = hook.current.linePress.isLifted("nvidia");

		expect(result).toBe(expectedResult);
	});

	it("should lift the line again when the press ends", () => {
		const expectedResult = true;

		const hook = renderPreviewedPress();
		act(() => hook.current.linePress.press("nvidia"));
		act(() => hook.current.linePress.press(null));
		const result = hook.current.linePress.isLifted("nvidia");

		expect(result).toBe(expectedResult);
	});

	it("should keep a lifted line lifted when the mouse presses another line", () => {
		const expectedResult = true;

		const hook = renderPreviewedPress();
		act(() => hook.current.linePress.press("apple"));
		const result = hook.current.linePress.isLifted("nvidia");

		expect(result).toBe(expectedResult);
	});
});

describe("SeriesFocusProvider", () => {
	it("should pass the outer focus through when it gets no focus of its own", () => {
		const expectedResult = ["apple"];

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS), {
			wrapper: ({ children }) => (
				<SeriesFocusProvider keys={KEYS} focus={["apple"]}>
					<SeriesFocusProvider keys={KEYS}>{children}</SeriesFocusProvider>
				</SeriesFocusProvider>
			),
		});
		const result = hook.current.focus;

		expect(result).toEqual(expectedResult);
	});

	it("should keep its own focus when it gets a change callback inside another provider", () => {
		const expectedResult: string[] = [];

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS), {
			wrapper: ({ children }) => (
				<SeriesFocusProvider keys={KEYS} focus={["apple"]}>
					<SeriesFocusProvider keys={KEYS} onFocusChange={() => {}}>
						{children}
					</SeriesFocusProvider>
				</SeriesFocusProvider>
			),
		});
		const result = hook.current.focus;

		expect(result).toEqual(expectedResult);
	});

	it("should share one focus between two cards when one outer provider holds it", () => {
		const cards: Record<string, SeriesFocus> = {};
		const expectedResult = ["nvidia"];

		render(
			<SeriesFocusProvider keys={KEYS}>
				<Card name="first" cards={cards} />
				<Card name="second" cards={cards} />
			</SeriesFocusProvider>,
		);
		act(() => cards.first.toggle("nvidia"));
		const result = cards.second.focus;

		expect(result).toEqual(expectedResult);
	});

	it("should end the preview when the focus clears", () => {
		const expectedResult = null;

		const { result: hook } = renderHook(() => useSeriesFocus(KEYS));
		act(() => hook.current.setPreview("apple"));
		act(() => hook.current.clear());
		const result = hook.current.preview;

		expect(result).toBe(expectedResult);
	});
});

/** A card: its own provider, as `ChartCard` places one, around a reader of the focus. */
function Card({
	name,
	cards,
}: {
	name: string;
	cards: Record<string, SeriesFocus>;
}) {
	return (
		<SeriesFocusProvider keys={KEYS}>
			<FocusReader name={name} cards={cards} />
		</SeriesFocusProvider>
	);
}

/** Stores the focus that the card reads under its name. */
function FocusReader({
	name,
	cards,
}: {
	name: string;
	cards: Record<string, SeriesFocus>;
}) {
	cards[name] = useSeriesFocus(KEYS);
	return null;
}
