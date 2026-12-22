// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import { visitorId, visitorPrefix } from "./visitorId";

describe("visitorPrefix", () => {
	it("should keep the whole address when the address is IPv4", () => {
		const expectedResult = "203.0.113.7";

		const result = visitorPrefix("203.0.113.7");

		expect(result).toBe(expectedResult);
	});

	it("should keep the first 64 bits when the address is IPv6", () => {
		const expectedResult = "2001:db8:aa:1";

		const result = visitorPrefix("2001:DB8:aa:1:5:6:7:8");

		expect(result).toBe(expectedResult);
	});

	it("should keep the IPv4 address when the address is IPv4-mapped", () => {
		const expectedResult = "203.0.113.7";

		const result = visitorPrefix("::FFFF:203.0.113.7");

		expect(result).toBe(expectedResult);
	});

	it("should expand the double colon when it sits inside the first 64 bits", () => {
		const expectedResult = "2001:db8:0:0";

		const result = visitorPrefix("2001:db8::1");

		expect(result).toBe(expectedResult);
	});
});

describe("visitorId", () => {
	it("should give one ID to two addresses when they share an IPv6 /64", async () => {
		const first = await visitorId("2001:db8:aa:1::1", "key");

		const expectedResult = first;

		const result = await visitorId("2001:db8:aa:1:ffff::2", "key");

		expect(result).toBe(expectedResult);
	});

	it("should give another ID when the key differs", async () => {
		const first = await visitorId("203.0.113.7", "key-a");

		const result = await visitorId("203.0.113.7", "key-b");

		expect(result).not.toBe(first);
	});

	it("should return 64 hex characters when it hashes an address", async () => {
		const expectedResult = /^[0-9a-f]{64}$/;

		const result = await visitorId("203.0.113.7", "key");

		expect(result).toMatch(expectedResult);
	});
});
