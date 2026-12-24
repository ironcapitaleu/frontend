import { useState } from "react";
import { useLocation } from "react-router";

import {
	localStorageOrNull,
	readReturnPath,
	returnPathOfState,
	storeReturnPath,
} from "../lib/auth/returnPath";

/**
 * The page to return to after a sign-in, for the sign-in page.
 *
 * The link to the sign-in page names it in the router state. A provider and the
 * link of the mail open the page again without that state, so `keep` stores the
 * path before, and `forget` removes it after the return.
 */
export function useReturnPath() {
	const { state } = useLocation();
	const [stored] = useState(() =>
		readReturnPath(localStorageOrNull(), Date.now()),
	);
	const returnPath = returnPathOfState(state) ?? stored;

	return {
		returnPath,
		keep: () => storeReturnPath(localStorageOrNull(), returnPath, Date.now()),
		forget: () => storeReturnPath(localStorageOrNull(), null, Date.now()),
	};
}
