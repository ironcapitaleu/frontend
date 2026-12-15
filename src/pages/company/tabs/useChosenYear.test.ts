import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { latestYear } from "./capitalStructureCards";
import { useChosenYear } from "./useChosenYear";

/** Renders the hook with `first`, picks the oldest year, then gives it `second`. */
function pickOldestThenSwap(
	first: ReturnType<typeof parseCompanyFile>,
	second: ReturnType<typeof parseCompanyFile>,
) {
	const hook = renderHook(({ file }) => useChosenYear(file), {
		initialProps: { file: first },
	});
	act(() => hook.result.current[1](0));
	hook.rerender({ file: second });
	return hook;
}

describe("useChosenYear", () => {
	it("should start on the latest fiscal year when the file is new", () => {
		const file = parseCompanyFile(minimalCompanyFile());
		const expectedResult = latestYear(file);

		const { result } = renderHook(() => useChosenYear(file));

		expect(result.current[0]).toBe(expectedResult);
	});

	it("should keep the picked year when the same file renders again", () => {
		const file = parseCompanyFile(minimalCompanyFile());
		const expectedResult = 0;

		const { result } = pickOldestThenSwap(file, file);

		expect(result.current[0]).toBe(expectedResult);
	});

	it("should go back to the latest fiscal year when another file comes in", () => {
		const first = parseCompanyFile(minimalCompanyFile());
		const second = parseCompanyFile(minimalCompanyFile());
		const expectedResult = latestYear(second);

		const { result } = pickOldestThenSwap(first, second);

		expect(result.current[0]).toBe(expectedResult);
	});
});
