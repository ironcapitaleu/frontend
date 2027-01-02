import { popupOnDemand } from "../lib/pages/popupOnDemand";
import { AlphaTrigger } from "./AlphaTrigger";

/**
 * The tag "Alpha" beside the brand mark. A press opens a note under it. The note says what alpha
 * means. It links to the list of what is missing on the About page, and has a button that opens the
 * feedback panel. The link, the button, a press outside, or the Escape key closes it. The code of the
 * note loads at the first use of the page.
 */
export const AlphaTag = popupOnDemand<object>(
	AlphaTrigger,
	"dialog",
	() => import("./AlphaNote"),
);
