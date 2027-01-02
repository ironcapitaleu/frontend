import { popupOnDemand } from "@/lib/pages/popupOnDemand";
import { PeriodMenuTrigger } from "./PeriodMenuTrigger";

/** The props of {@link PeriodMenu}. */
export interface PeriodMenuProps {
	/** What the menu chooses, for a screen reader, such as `Fiscal year of the flow`. */
	label: string;
	/** The periods in the order of the list. */
	periods: readonly { readonly endsOn: string; readonly label: string }[];
	/** The `endsOn` of the chosen period. */
	value: string;
	/** Called with the `endsOn` of the period that the reader picks. */
	onChange: (endsOn: string) => void;
}

/**
 * The menu on a card of the company page that chooses the fiscal year or the quarter of the card. Its
 * button names the chosen period. The code of the list loads at the first use of the page.
 *
 * It is controlled: the button reads from `value`, and every pick calls `onChange`.
 *
 * @param props - See {@link PeriodMenuProps}.
 */
export const PeriodMenu = popupOnDemand<PeriodMenuProps>(
	({ onChange: _, ...props }) => <PeriodMenuTrigger {...props} />,
	"listbox",
	() => import("./PeriodMenuPopup"),
);
