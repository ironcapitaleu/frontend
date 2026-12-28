import { FailedSavedItemsRequest } from "../../../lib/savedItems/errors";
import type { SavedItemsGateway } from "../../../lib/savedItems/gateway";
import { inMemorySavedItems } from "./in-memory";

/** Saved items where the first save of a screen works, but its answer gets lost. */
export function losingFirstAnswerSavedItems(): SavedItemsGateway {
	const gateway = inMemorySavedItems();
	let calls = 0;
	return {
		...gateway,
		saveScreen: async (screen) => {
			await gateway.saveScreen(screen);
			calls += 1;
			if (calls === 1) throw new FailedSavedItemsRequest("timeout");
		},
	};
}
