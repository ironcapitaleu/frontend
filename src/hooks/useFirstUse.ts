import { useEffect, useState } from "react";

import { onFirstUse } from "../lib/pages/firstUse";

/** Returns `true` once the visitor used the page, such as with a move of the pointer or a key. */
export function useFirstUse(): boolean {
	const [isUsed, setIsUsed] = useState(false);
	useEffect(() => onFirstUse(() => setIsUsed(true)), []);
	return isUsed;
}
