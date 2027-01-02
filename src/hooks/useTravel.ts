import { useEffect, useLayoutEffect, useRef } from "react";

import { setTraveling, whenStill } from "../lib/brand/still";
import { startTravel, type Travel } from "../lib/brand/travelRun";

/**
 * Runs the travel of the mark and the search to the page `to`, or no travel
 * when `to` is `null`. A change of `to` on the way turns the travel around.
 * Both pages must be in the document in the render that changes `to`.
 *
 * @param to - The page that the visitor goes to.
 * @param onEnd - Runs when the travel ended, or at once if it cannot start.
 * @returns A function whose promise resolves when no travel runs.
 */
export function useTravel(
	to: string | null,
	onEnd: () => void,
): () => Promise<void> {
	const travel = useRef<Travel | null>(null);

	// A layout effect, so the first paint of the new page shows the parts where
	// the old page had them.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only a new goal starts a travel, not a new callback.
	useLayoutEffect(() => {
		if (to !== null) {
			setTraveling(true);
			travel.current = startTravel({ to, previous: travel.current, onEnd });
			if (travel.current === null) onEnd();
			return;
		}
		travel.current?.cancel();
		travel.current = null;
		setTraveling(false);
	}, [to]);

	useEffect(
		() => () => {
			travel.current?.cancel();
			setTraveling(false);
		},
		[],
	);

	return whenStill;
}
