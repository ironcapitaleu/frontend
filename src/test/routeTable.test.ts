import { describe, expect, it } from "vitest";

import { appRoutes } from "./routeTable";

describe("appRoutes", () => {
	it("should throw when a route has a path in an unknown form", () => {
		const source = "<Route path={paths.filing} element={<FilingPage />} />";

		const expectedResult =
			"[UnreadableRoute] src/App.tsx has a route in an unknown form, Reason: 'read 0 of 1 routes'";

		const result = () => appRoutes(source);

		expect(result).toThrow(expectedResult);
	});
});
