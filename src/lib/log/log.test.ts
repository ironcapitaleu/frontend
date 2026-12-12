import { afterEach, describe, expect, it, vi } from "vitest";

import { log } from "./log";

describe("log", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should write to the console method of its level when the level is warn", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		const expectedResult = 1;

		log("warn", "page_render_failure", "A message", {});
		const result = warn.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should write the five fields of the log format when called", () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		vi.useFakeTimers({ now: new Date("2026-12-12T10:00:00Z") });

		const expectedResult = {
			level: "error",
			timestamp: "2026-12-12T10:00:00.000Z",
			event: "page_render_failure",
			message: "A page failed to render",
			context: { path: "/screener" },
		};

		log("error", "page_render_failure", "A page failed to render", {
			path: "/screener",
		});
		vi.useRealTimers();
		const result = JSON.parse(String(error.mock.calls[0]?.[0]));

		expect(result).toEqual(expectedResult);
	});
});
