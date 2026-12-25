import { describe, expect, it } from "vitest";

import { type InvalidItemName, ItemName } from "./itemName";

const messageOf = (raw: string) => {
	try {
		return ItemName.parse(raw).value;
	} catch (error) {
		return (error as InvalidItemName).message;
	}
};

describe("ItemName", () => {
	it.each([
		["Data export", "Data export"],
		["  Data export  ", "Data export"],
		["x".repeat(100), "x".repeat(100)],
		["📈".repeat(100), "📈".repeat(100)],
	])("should hold the trimmed name when the input is %j", (raw, expected) => {
		const expectedResult = expected;

		const result = ItemName.parse(raw).value;

		expect(result).toBe(expectedResult);
	});

	it("should name the reason when the input is only whitespace", () => {
		const expectedResult =
			"[InvalidItemName] Not a valid item name, Reason: 'empty', Input: '  '";

		const result = messageOf("  ");

		expect(result).toBe(expectedResult);
	});

	it("should name the reason when the input has 101 characters", () => {
		const raw = "x".repeat(101);

		const expectedResult = `[InvalidItemName] Not a valid item name, Reason: 'too-long', Input: '${raw}'`;

		const result = messageOf(raw);

		expect(result).toBe(expectedResult);
	});

	it("should return null from tryParse when the input is empty", () => {
		const expectedResult = null;

		const result = ItemName.tryParse("");

		expect(result).toBe(expectedResult);
	});

	it("should equal another name when the trimmed values match", () => {
		const expectedResult = true;

		const result = ItemName.parse("Server ").equals(ItemName.parse("Server"));

		expect(result).toBe(expectedResult);
	});

	it.each([
		["String", String],
		["JSON.stringify", (name: ItemName) => JSON.parse(JSON.stringify(name))],
	])("should become the plain name when %s reads it", (_, write) => {
		const expectedResult = "Server";

		const result = write(ItemName.parse("Server"));

		expect(result).toBe(expectedResult);
	});
});
