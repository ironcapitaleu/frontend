import { FailedSavedItemsRequest } from "../../../lib/savedItems/errors";
import type {
	SavedCompany,
	SavedItemsGateway,
	SavedScreen,
} from "../../../lib/savedItems/gateway";

const SAVED_AT = new Date("2026-12-24T12:00:00Z");

/**
 * A {@link SavedItemsGateway} fake that starts with `companies` and `screens`, and
 * keeps each change in memory.
 */
export function inMemorySavedItems(
	companies: readonly SavedCompany[] = [],
	screens: readonly SavedScreen[] = [],
): SavedItemsGateway {
	let held = companies;
	let heldScreens = screens;
	return {
		listCompanies: async () => held,
		saveCompany: async (cik) => {
			if (held.some((company) => company.cik === cik)) return;
			held = [{ cik, savedAt: SAVED_AT }, ...held];
		},
		removeCompany: async (cik) => {
			held = held.filter((company) => company.cik !== cik);
		},
		listScreens: async () => heldScreens,
		saveScreen: async ({ id, name, settings }) => {
			const change = { name: name.value, settings };
			heldScreens = heldScreens.some((screen) => screen.id === id)
				? heldScreens.map((screen) =>
						screen.id === id ? { ...screen, ...change } : screen,
					)
				: [{ id, ...change, savedAt: SAVED_AT }, ...heldScreens];
		},
		renameScreen: async (id, name) => {
			if (!heldScreens.some((screen) => screen.id === id)) {
				throw new FailedSavedItemsRequest("HTTP status 404");
			}
			heldScreens = heldScreens.map((screen) =>
				screen.id === id ? { ...screen, name: name.value } : screen,
			);
		},
		removeScreen: async (id) => {
			heldScreens = heldScreens.filter((screen) => screen.id !== id);
		},
	};
}
