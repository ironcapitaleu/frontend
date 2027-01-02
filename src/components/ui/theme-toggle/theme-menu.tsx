import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PopupProps } from "@/lib/pages/popupOnDemand";
import { THEME_CHOICES, type ThemeChoice } from "@/lib/theme/theme";
import type { ThemeToggleProps } from "./theme-toggle";
import { LOOK_BY_CHOICE, ThemeTrigger } from "./theme-trigger";

/** The button and the menu of `ThemeToggle`. The menu lists the options in the order of `THEME_CHOICES`. */
export default function ThemeMenu({
	value,
	onChange,
	className,
	triggerRef,
}: ThemeToggleProps & PopupProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				ref={triggerRef}
				render={<ThemeTrigger value={value} className={className} />}
			/>
			<DropdownMenuContent align="end" className="min-w-36">
				<DropdownMenuRadioGroup
					value={value}
					onValueChange={(next) => onChange(next as ThemeChoice)}
				>
					{THEME_CHOICES.map((option) => {
						const { label, Icon } = LOOK_BY_CHOICE[option];
						return (
							<DropdownMenuRadioItem key={option} value={option} closeOnClick>
								<Icon aria-hidden="true" />
								{label}
							</DropdownMenuRadioItem>
						);
					})}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
