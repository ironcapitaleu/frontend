import type { LucideIcon } from "lucide-react";
import { ChevronDown, Monitor, Moon, Sun } from "lucide-react";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEME_CHOICES, type ThemeChoice } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";

/** The label and icon a theme choice renders. */
interface ThemeLook {
	label: string;
	Icon: LucideIcon;
}

/** The label and icon of each choice. */
const LOOK_BY_CHOICE: Readonly<Record<ThemeChoice, ThemeLook>> = {
	dark: { label: "Dark", Icon: Moon },
	light: { label: "Light", Icon: Sun },
	system: { label: "System", Icon: Monitor },
};

/** The options the menu lists, in the order of `THEME_CHOICES`. */
const THEME_OPTIONS = THEME_CHOICES.map((choice) => ({
	value: choice,
	...LOOK_BY_CHOICE[choice],
}));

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
 * A pick closes the menu.
 *
 * It is controlled: the checked item reads from `value` and every pick calls
 * `onChange`, so the header wires it to the theme source.
 *
 * @param props - See {@link ThemeToggleProps}.
 */
export function ThemeToggle({ value, onChange, className }: ThemeToggleProps) {
	const active = LOOK_BY_CHOICE[value];
	const ActiveIcon = active.Icon;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label={`Theme: ${active.label}`}
				className={cn(
					"flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer",
					className,
				)}
			>
				<ActiveIcon size={16} aria-hidden="true" />
				{active.label}
				<ChevronDown size={14} aria-hidden="true" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-36">
				<DropdownMenuRadioGroup
					value={value}
					onValueChange={(next) => onChange(next as ThemeChoice)}
				>
					{THEME_OPTIONS.map(({ value: option, label, Icon }) => (
						<DropdownMenuRadioItem key={option} value={option} closeOnClick>
							<Icon aria-hidden="true" />
							{label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
