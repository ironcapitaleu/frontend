import { useState } from "react";
import { useLocation } from "react-router";

import {
	readReturnPath,
	returnPathOfState,
	savingOfState,
	storeReturnPath,
} from "../lib/auth/returnPath";
import { localStorageOrNull } from "../lib/recentStorage";
import {
	readPendingSave,
	storePendingSave,
} from "../lib/savedItems/pendingSave";

/**
 * The page to return to after a sign-in, and the item to save there. The hook
 * reads the stored values once, when the component mounts.
 *
 * `returnPath` and `saving` are each `null` if there is none. A stored item can
 * outlive its path, so `saving` can be set while `returnPath` is `null`.
 *
 * The link to the sign-in page names the path in the router state, and the item
 * that the visitor asked to save. A provider and the link of the mail open the app
 * again without that state. Call `keep` before the visitor leaves the app, and
 * `forget` when the visitor returns. `forget` removes a stored screen, because the
 * caller hands it to the page in the router state. It leaves a stored company,
 * because the page that the visitor returns to reads it there and saves it.
 */
export function useSignInReturn() {
	const { state } = useLocation();
	const [stored] = useState(() =>
		readReturnPath(localStorageOrNull(), Date.now()),
	);
	const [storedSave] = useState(() =>
		readPendingSave(localStorageOrNull(), Date.now()),
	);
	const linkedPath = returnPathOfState(state);
	const returnPath = linkedPath ?? stored;
	// A link without an item starts a new sign-in, so it drops an older item.
	// If the item stays stored, the next person on this browser gets it.
	const saving = linkedPath === null ? storedSave : savingOfState(state);

	return {
		returnPath,
		saving,
		keep: () => {
			storeReturnPath(localStorageOrNull(), returnPath, Date.now());
			storePendingSave(localStorageOrNull(), saving, Date.now());
		},
		forget: () => {
			const storage = localStorageOrNull();
			storeReturnPath(storage, null, Date.now());
			// Another tab can store a company after this tab read its own item.
			const kept = readPendingSave(storage, Date.now());
			if (kept !== null && "screen" in kept) {
				storePendingSave(storage, null, Date.now());
			}
		},
	};
}
