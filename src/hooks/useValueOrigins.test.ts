import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { NO_ORIGINS, parseCompanyFile } from "../lib/company/parseCompanyFile";
import type { ValueOriginSource } from "../lib/company/source";
import { alwaysFailingValueOriginSource } from "../test/fixtures/company/always-failing";
import { alwaysLoadedValueOriginSource } from "../test/fixtures/company/always-loaded";
import { failingOnceValueOriginSource } from "../test/fixtures/company/failing-once";
import { minimalCompanyFile } from "../test/fixtures/company/minimal-company-file";
import { useValueOrigins } from "./useValueOrigins";

const FILE = parseCompanyFile(minimalCompanyFile());

function renderOrigins(origins: ValueOriginSource, wanted = true) {
	return renderHook(() => useValueOrigins(FILE, wanted), {
		wrapper: ({ children }: { children: ReactNode }) =>
			createElement(CompanySourceProvider, { origins, children }),
	}).result;
}

/** Waits until the load ends, and returns its status. */
function ended(hook: ReturnType<typeof renderOrigins>) {
	return waitFor(() => {
		if (hook.current.state.status === "loading") throw new Error("loading");
		return hook.current.state.status;
	});
}

describe("useValueOrigins", () => {
	it("should be loading when the source has not answered", async () => {
		const source: ValueOriginSource = { origins: () => new Promise(() => {}) };

		const expectedResult = "loading";

		const hook = renderOrigins(source);
		await act(async () => {});
		const result = hook.current.state.status;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["loaded", "serves the origins", alwaysLoadedValueOriginSource()],
		["failed", "rejects the file", alwaysFailingValueOriginSource()],
	])("should be %s when the source %s", async (status, _, source) => {
		const hook = renderOrigins(source);

		const expectedResult = status;

		const result = await ended(hook);

		expect(result).toBe(expectedResult);
	});

	it("should ask for nothing when the origins are not wanted", async () => {
		const requested: unknown[] = [];
		const source: ValueOriginSource = {
			origins: async (file) => {
				requested.push(file);
				return NO_ORIGINS;
			},
		};

		const expectedResult: unknown[] = [];

		renderOrigins(source, false);
		await act(async () => {});
		const result = requested;

		expect(result).toEqual(expectedResult);
	});

	it("should load the origins when a retry follows a failure", async () => {
		const hook = renderOrigins(failingOnceValueOriginSource());
		await ended(hook);

		const expectedResult = "loaded";

		act(() => hook.current.retry());
		const result = await ended(hook);

		expect(result).toBe(expectedResult);
	});
});
