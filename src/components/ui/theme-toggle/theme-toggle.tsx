import { popupOnDemand } from "@/lib/pages/popupOnDemand";
import type { ThemeChoice } from "@/lib/theme/theme";
import { ThemeTrigger } from "./theme-trigger";

/** The props of {@link ThemeToggle}. */
export interface ThemeToggleProps {
	/** The current theme choice, named on the trigger and checked in the menu. */
	value: ThemeChoice;
	/** Called with the new choice when the visitor picks one. */
	onChange: (choice: ThemeChoice) => void;
	/** Optional extra classes for the trigger. */
	className?: string;
}

/**
 * A menu that selects the dark, light, or system theme. The trigger names the
 * active choice, so the control says what it does without the reader opening it.
 * A pick closes the menu. The code of the menu loads at the first use of the page.
 *
 * It is controlled: the checked item reads from `value` and every pick calls
 * `onChange`.
 *
 * @param props - See {@link ThemeToggleProps}.
 */
export const ThemeToggle = popupOnDemand<ThemeToggleProps>(
	({ onChange: _, ...props }) => <ThemeTrigger {...props} />,
	"menu",
	() => import("./theme-menu"),
);
