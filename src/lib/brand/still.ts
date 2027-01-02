/** `true` while the mark travels between two pages. */
let isTraveling = false;

/** The work that waits for the end of the travel, in the order it came. */
const waiting: (() => void)[] = [];

/** Says whether the mark travels now. The end of a travel runs all the work that waits. */
export function setTraveling(travels: boolean): void {
	isTraveling = travels;
	if (travels) return;
	for (const work of waiting.splice(0)) work();
}

/** Says whether no travel runs now. */
export function isStill(): boolean {
	return !isTraveling;
}

/** Runs `work` at once if no travel runs, and otherwise when it ends. So the work takes no frame of the travel. */
export function afterTravel(work: () => void): void {
	if (isTraveling) waiting.push(work);
	else work();
}

/** Resolves when no travel runs, at once if none does. */
export function whenStill(): Promise<void> {
	return new Promise((resolve) => afterTravel(resolve));
}
