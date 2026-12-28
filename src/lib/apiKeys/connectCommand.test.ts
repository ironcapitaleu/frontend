import { describe, expect, it } from "vitest";

import { connectCommand } from "./connectCommand";

describe("connectCommand", () => {
	it("should return one line with the address and the key when a key is created", () => {
		const created = {
			secret: "ak_test_SAMPLE",
			mcpUrl: "https://api.example.com/mcp",
		};

		const expectedResult =
			'claude mcp add --transport http --scope user arkadic "https://api.example.com/mcp" --header "Authorization: Bearer ak_test_SAMPLE"';

		const result = connectCommand(created);

		expect(result).toBe(expectedResult);
	});
});
