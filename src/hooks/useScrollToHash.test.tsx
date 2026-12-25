import { MemoryRouter, useNavigate } from "react-router";
import { describe, expect, it } from "vitest";

import { act, renderHook } from "@testing-library/react";

import { useScrollToHash } from "./useScrollToHash";

/** Renders the hook at `path`, beside a part with the `id` `m`. Returns the function that navigates. */
function renderAt(path: string) {
	const { result } = renderHook(
		() => {
			useScrollToHash();
			return useNavigate();
		},
		{
			wrapper: ({ children }) => (
				<MemoryRouter initialEntries={[path]}>
					<h2 id="m" tabIndex={-1}>
						M
					</h2>
					<a href="/other">Other</a>
					{children}
				</MemoryRouter>
			),
		},
	);
	return result;
}

describe("useScrollToHash", () => {
	it("should move the focus to the part when a visit starts at its address", () => {
		renderAt("/#m");

		const expectedResult = "m";

		const result = document.activeElement?.id;

		expect(result).toBe(expectedResult);
	});

	it("should move the focus to the part when a link leads to it", () => {
		const navigate = renderAt("/");

		const expectedResult = "m";

		act(() => void navigate.current("/#m"));
		const result = document.activeElement?.id;

		expect(result).toBe(expectedResult);
	});

	it("should leave the focus where it is when the visitor goes back to the address", () => {
		const navigate = renderAt("/");
		act(() => void navigate.current("/#m"));
		act(() => void navigate.current("/other"));
		const link = document.querySelector("a");
		link?.focus();

		const expectedResult = link;

		act(() => void navigate.current(-1));
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});
});
