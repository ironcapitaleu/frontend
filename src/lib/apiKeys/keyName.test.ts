import { describe, expect, it } from "vitest";

import { type InvalidKeyName, KeyName } from "./keyName";

const messageOf = (raw: string) => {
	try {
		return KeyName.parse(raw).value;
	} catch (error) {
		return (error as InvalidKeyName).message;
	}
};

describe("KeyName", () => {
	it.each([
		["Data export", "Data export"],
		["  Data export  ", "Data export"],
		["x".repeat(100), "x".repeat(100)],
		["📈".repeat(100), "📈".repeat(100)],
	])("should hold the trimmed name when the input is %j", (raw, expected) => {
		const expectedResult = expected;

		const result = KeyName.parse(raw).value;

		expect(result).toBe(expectedResult);
	});

	it("should name the reason when the input is only whitespace", () => {
		const expectedResult =
			"[InvalidKeyName] Not a valid key name, Reason: 'empty', Input: '  '";

		const result = messageOf("  ");

		expect(result).toBe(expectedResult);
	});

	it("should name the reason when the input has 101 characters", () => {
		const raw = "x".repeat(101);

		const expectedResult = `[InvalidKeyName] Not a valid key name, Reason: 'too-long', Input: '${raw}'`;

		const result = messageOf(raw);

		expect(result).toBe(expectedResult);
	});

	it("should return null from tryParse when the input is empty", () => {
		const expectedResult = null;

		const result = KeyName.tryParse("");

		expect(result).toBe(expectedResult);
	});

	it("should equal another name when the trimmed values match", () => {
		const expectedResult = true;

		const result = KeyName.parse("Server ").equals(KeyName.parse("Server"));

		expect(result).toBe(expectedResult);
	});

	it.each([
		["String", String],
		["JSON.stringify", (name: KeyName) => JSON.parse(JSON.stringify(name))],
	])("should become the plain name when %s reads it", (_, write) => {
		const expectedResult = "Server";

		const result = write(KeyName.parse("Server"));

		expect(result).toBe(expectedResult);
	});
});
