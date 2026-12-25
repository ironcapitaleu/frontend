import { describe, expect, it } from "vitest";

import { ItemName } from "../../../lib/domain/itemName";
import { UnknownSavedScreen } from "../../../lib/savedItems/errors";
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

	it("should hold the settings when a new screen is saved", async () => {
		const gateway = inMemorySavedItems();
		const saved = screen("1", "Profitable");

		const expectedResult = saved.settings;

		await gateway.saveScreen(saved);
		const result = (await gateway.listScreens())[0].settings;

		expect(result).toEqual(expectedResult);
	});

	it("should replace only the name and the settings when a save repeats an ID", async () => {
		const savedAt = new Date("2026-12-01T12:00:00Z");
		const newest = {
			id: "2",
			name: "Growing",
			settings: null,
			savedAt: new Date("2026-12-02T12:00:00Z"),
		};
		const gateway = inMemorySavedItems(
			[],
			[newest, { id: "1", name: "Profitable", settings: null, savedAt }],
		);
		const change = screen("1", "High margin");

		const expectedResult = [
			newest,
			{ id: "1", name: "High margin", settings: change.settings, savedAt },
		];

		await gateway.saveScreen(change);
		const result = await gateway.listScreens();

		expect(result).toEqual(expectedResult);
	});

	it("should change only the named screen when it gets a new name", async () => {
		const gateway = inMemorySavedItems();
		await gateway.saveScreen(screen("1", "Profitable"));
		await gateway.saveScreen(screen("2", "Growing"));

		const expectedResult = ["Growing", "High margin"];

		await gateway.renameScreen("1", ItemName.parse("High margin"));
		const result = await namesOf(gateway);

		expect(result).toEqual(expectedResult);
	});

	it("should reject a new name when the screen is not saved", async () => {
		const expectedResult = UnknownSavedScreen;

		const result = inMemorySavedItems().renameScreen(
			"1",
			ItemName.parse("Growing"),
		);

		await expect(result).rejects.toThrow(expectedResult);
	});

	it.each([
		["the other screen", "1", ["Growing"]],
		["both screens", "3", ["Growing", "Profitable"]],
	])("should list %s when the screen %s is removed", async (_, id, names) => {
		const gateway = inMemorySavedItems();
		await gateway.saveScreen(screen("1", "Profitable"));
		await gateway.saveScreen(screen("2", "Growing"));

		const expectedResult = names;

		await gateway.removeScreen(id);
		const result = await namesOf(gateway);

		expect(result).toEqual(expectedResult);
	});
});
