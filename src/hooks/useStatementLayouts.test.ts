import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import type { StatementLayoutSource } from "../lib/company/source";
import type { StatementLayouts } from "../lib/company/statementLayouts";
import { alwaysFailingStatementLayoutSource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedStatementLayoutSource } from "../test/fixtures/company/always-loaded";
import { useStatementLayouts } from "./useStatementLayouts";

/** A call that throws instead of rejecting. */
const throwing = (): never => {
	throw new TypeError("Cannot read the answer");
};

function renderLayouts(layouts: StatementLayoutSource) {
	return renderHook(() => useStatementLayouts(), {
		wrapper: ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { layouts, children }),
	}).result;
}

/** Renders the hook with a source that `change` replaces. */
function renderChangingLayouts(first: StatementLayoutSource) {
	let layouts = first;
	const { result, rerender } = renderHook(() => useStatementLayouts(), {
		wrapper: ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { layouts, children }),
	});
	return {
		hook: result,
		change: (next: StatementLayoutSource) => {
			layouts = next;
			rerender();
		},
	};
}

describe("useStatementLayouts", () => {
	it("should be loading when the source has not answered", () => {
		const layouts: StatementLayoutSource = {
			layouts: () => new Promise(() => {}),
		};

		const expectedResult = "loading";

		const result = renderLayouts(layouts).current.status;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["loaded", "serves the layouts", alwaysLoadedStatementLayoutSource()],
		["failed", "rejects the file", alwaysFailingStatementLayoutSource()],
		["failed", "throws instead of rejecting", { layouts: throwing }],
	])("should be %s when the source %s", async (status, _, source) => {
		const hook = renderLayouts(source);

		const expectedResult = status;

		const result = await waitFor(() => {
			if (hook.current.status === "loading") throw new Error("loading");
			return hook.current.status;
		});

		expect(result).toBe(expectedResult);
	});

	it("should return to loading when a new source has not answered", async () => {
		const { hook, change } = renderChangingLayouts(
			alwaysLoadedStatementLayoutSource(),
		);
		await waitFor(() => {
			if (hook.current.status === "loading") throw new Error("loading");
		});

		const expectedResult = "loading";

		change({ layouts: () => new Promise(() => {}) });
		const result = hook.current.status;

		expect(result).toBe(expectedResult);
	});

	it("should ignore the layouts of the old source when they arrive after the new source failed", async () => {
		let resolve: (layouts: StatementLayouts) => void = () => {};
		const late = new Promise<StatementLayouts>((settle) => {
			resolve = settle;
		});
		const { hook, change } = renderChangingLayouts({ layouts: () => late });
		change(alwaysFailingStatementLayoutSource());
		await waitFor(() => {
			if (hook.current.status === "loading") throw new Error("loading");
		});

		const expectedResult = "failed";

		await act(async () =>
			resolve(await alwaysLoadedStatementLayoutSource().layouts()),
		);
		const result = hook.current.status;

		expect(result).toBe(expectedResult);
	});
});
