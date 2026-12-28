import { describe, expect, it } from "vitest";

import { AppAddress, InvalidAppAddress } from "./appAddress";

/** Returns the reason why `raw` is rejected, or `null` if it is accepted. */
function rejectionOf(raw: string): string | null {
	try {
		AppAddress.parse(raw);
		return null;
	} catch (error) {
		return error instanceof InvalidAppAddress ? error.reason : "other error";
	}
}

describe("AppAddress", () => {
	it.each([
		"https://claude.ai/api/mcp/auth_callback",
		"http://localhost:3118/callback",
		"http://127.0.0.1:8080/callback",
		"http://[::1]:8080/callback",
	])("should accept the address when it is %s", (raw) => {
		const expectedResult = null;

		const result = rejectionOf(raw);

		expect(result).toBe(expectedResult);
	});

	it.each([
		"javascript:alert(1)",
		"JavaScript://localhost/%0Aalert(1)",
		" java\nscript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"blob:https://arkadic.com/1",
		"vbscript:msgbox(1)",
		"file:///etc/passwd",
		"cursor://anysphere.cursor-mcp/oauth/callback",
		"http://claude.ai/callback",
		"http://localhost.evil.test/callback",
		"http://127.0.0.1.evil.test/callback",
		"http://localhost@evil.test/callback",
	])("should reject the scheme when the address is %j", (raw) => {
		const expectedResult = "unsupported-scheme";

		const result = rejectionOf(raw);

		expect(result).toBe(expectedResult);
	});

	it.each(["", "/callback", "//claude.ai/callback"])(
		"should reject the address as malformed when it is %j",
		(raw) => {
			const expectedResult = "malformed";

			const result = rejectionOf(raw);

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		[
			"a user name imitates a host",
			"https://claude.ai@evil.test/",
			"evil.test",
		],
		["the host has a port", "http://localhost:3118/", "localhost:3118"],
		["a letter imitates another one", "https://clаude.ai/", "xn--clude-5ve.ai"],
	])("should name the real host when %s", (_condition, raw, expectedResult) => {
		const result = AppAddress.parse(raw).host;

		expect(result).toBe(expectedResult);
	});

	it("should keep the address out of the error when the address is rejected", () => {
		const expectedResult =
			"[InvalidAppAddress] Not an address that the site opens, Reason: 'unsupported-scheme'";

		const result = () => AppAddress.parse("cursor://callback?code=secret");

		expect(result).toThrow(expectedResult);
	});

	it("should be equal when both addresses are the same", () => {
		const address = AppAddress.parse("https://claude.ai");

		const expectedResult = true;

		const result = address.equals(AppAddress.parse("https://CLAUDE.ai/"));

		expect(result).toBe(expectedResult);
	});

	it("should write the address when it becomes text or JSON", () => {
		const address = AppAddress.parse("https://claude.ai/a");

		const expectedResult = ["https://claude.ai/a", '"https://claude.ai/a"'];

		const result = [`${address}`, JSON.stringify(address)];

		expect(result).toEqual(expectedResult);
	});
});
