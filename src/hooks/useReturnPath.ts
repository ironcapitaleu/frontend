import { useState } from "react";
import { useLocation } from "react-router";

import {
	readReturnPath,
	returnPathOfState,
	storeReturnPath,
} from "../lib/auth/returnPath";
import { localStorageOrNull } from "../lib/recentStorage";

/**
 * The page to return to after a sign-in. The hook reads the stored path once,
 * when the component mounts.
 *
 * The link to the sign-in page names the path in the router state. A provider and
 * the link of the mail open the app again without that state. Call `keep` before
 * the visitor leaves the app, and `forget` when the visitor returns.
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
