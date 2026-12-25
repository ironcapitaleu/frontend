import { describe, expect, it } from "vitest";

import { ItemName } from "../../../lib/domain/itemName";
import type { NewScreen } from "../../../lib/savedItems/gateway";
import { inMemorySavedItems } from "./in-memory";

const screen = (id: string, name: string): NewScreen => ({
	id,
	name: ItemName.parse(name),
	settings: {
		filters: { search: "", ranges: { netMarginTtm: { min: 0.2, max: null } } },
		sort: { field: "name", direction: "asc" },
		columns: ["netMarginTtm"],
		includeStoppedFilers: false,
	},
});

const namesOf = async (gateway: ReturnType<typeof inMemorySavedItems>) =>
	(await gateway.listScreens()).map(({ name }) => name);

describe("inMemorySavedItems", () => {
	it("should list the newest screen first when two screens are saved", async () => {
		const gateway = inMemorySavedItems();
		await gateway.saveScreen(screen("1", "Profitable"));
		await gateway.saveScreen(screen("2", "Growing"));

		const expectedResult = ["Growing", "Profitable"];

		const result = await namesOf(gateway);

		expect(result).toEqual(expectedResult);
	});

	it("should hold one screen with the new name when a save repeats its ID", async () => {
		const gateway = inMemorySavedItems();
		await gateway.saveScreen(screen("1", "Profitable"));
		await gateway.saveScreen(screen("1", "Growing"));

		const expectedResult = ["Growing"];

		const result = await namesOf(gateway);

		expect(result).toEqual(expectedResult);
	});

	it("should change only the named screen when it gets a new name", async () => {
		const gateway = inMemorySavedItems();
		await gateway.saveScreen(screen("1", "Profitable"));
		await gateway.saveScreen(screen("2", "Growing"));
		await gateway.renameScreen("1", ItemName.parse("High margin"));

		const expectedResult = ["Growing", "High margin"];

		const result = await namesOf(gateway);

		expect(result).toEqual(expectedResult);
	});

	it("should reject a new name when the screen is not saved", async () => {
		const expectedResult = "HTTP status 404";

		const result = inMemorySavedItems().renameScreen(
			"1",
			ItemName.parse("Growing"),
		);

		await expect(result).rejects.toThrow(expectedResult);
	});

	it("should list no screen when the only screen is removed", async () => {
		const gateway = inMemorySavedItems();
		await gateway.saveScreen(screen("1", "Profitable"));
		await gateway.removeScreen("1");

		const expectedResult: string[] = [];

		const result = await namesOf(gateway);

		expect(result).toEqual(expectedResult);
	});
});
