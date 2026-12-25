import { ItemName } from "../lib/domain/itemName";
import {
	UnknownSavedScreen,
	UnreadableScreenSettings,
} from "../lib/savedItems/errors";
import type { SavedItemsGateway, SavedScreen } from "../lib/savedItems/gateway";
import { type SavedListCalls, useSavedList } from "./useSavedList";

const SCREENS: SavedListCalls<SavedScreen> = {
	idOf: ({ id }) => id,
	list: (gateway) => gateway.listScreens(),
	save: async (gateway, { id, name, settings }) => {
		if (settings === null) throw new UnreadableScreenSettings();
		await gateway.saveScreen({ id, name: ItemName.parse(name), settings });
	},
	remove: (gateway, id) => gateway.removeScreen(id),
};

/** How a change of a name ended. `gone` means that the screen is not saved any more. */
export type RenameResult = "renamed" | "gone" | "failed";

/**
 * Loads the saved screens of the account, removes one, and restores it, as
 * {@link useSavedList} says. A screen whose settings are `null` cannot be restored,
 * and `restore` then resolves `false`.
 *
 * `rename` resolves how the change ended. A screen that is gone leaves the list.
 * Wait for the answer before you change the same screen again.
 */
export function useSavedScreens(gateway: SavedItemsGateway) {
	const { state, retry, remove, restore, update } = useSavedList(
		gateway,
		SCREENS,
	);

	const rename = async (
		{ id }: SavedScreen,
		name: ItemName,
	): Promise<RenameResult> => {
		try {
			await gateway.renameScreen(id, name);
		} catch (error) {
			if (!(error instanceof UnknownSavedScreen)) return "failed";
			update((screens) => screens.filter((screen) => screen.id !== id));
			return "gone";
		}
		update((screens) =>
			screens.map((screen) =>
				screen.id === id ? { ...screen, name: name.value } : screen,
			),
		);
		return "renamed";
	};

	return { state, retry, remove, restore, rename };
}
