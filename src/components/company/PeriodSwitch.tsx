import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PeriodView } from "@/lib/company/tabs";

/** Props for {@link PeriodSwitch}. */
interface PeriodSwitchProps {
	/** The pressed view. */
	value: PeriodView;
	/** Called with the view the reader presses. Pressing the pressed view calls nothing. */
	onChange: (value: PeriodView) => void;
}

const VIEWS: readonly { value: PeriodView; label: string }[] = [
	{ value: "annual", label: "Annual" },
	{ value: "quarterly", label: "Quarterly" },
];

/**
 * The Annual / Quarterly switch of the company page (DESIGN.md §8 "Rules for
 * the Company Page"). It sits above the cards of Overview and Financials. One
 * view is always pressed.
 */
function PeriodSwitch({ value, onChange }: PeriodSwitchProps) {
	return (
		<ToggleGroup
			aria-label="Period"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				const picked = VIEWS.find((view) => view.value === next[0]);
				if (picked) onChange(picked.value);
			}}
		>
			{VIEWS.map((view) => (
				<ToggleGroupItem key={view.value} value={view.value}>
					{view.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}

export { PeriodSwitch, type PeriodSwitchProps };
