import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import type { StatementLayoutSource } from "../lib/company/source";
import { alwaysFailingStatementLayoutSource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedStatementLayoutSource } from "../test/fixtures/company/always-loaded";
import { useStatementLayouts } from "./useStatementLayouts";

function renderLayouts(layouts: StatementLayoutSource) {
	return renderHook(() => useStatementLayouts(), {
		wrapper: ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { layouts, children }),
	}).result;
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
	])("should be %s when the source %s", async (status, _, source) => {
		const hook = renderLayouts(source);

		const expectedResult = status;

		const result = await waitFor(() => {
			if (hook.current.status === "loading") throw new Error("loading");
			return hook.current.status;
		});

		expect(result).toBe(expectedResult);
	});
});
