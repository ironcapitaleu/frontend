import type { LucideIcon } from "lucide-react";
import { ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import type { ComponentProps } from "react";

import { LABELED_TRIGGER_CLASS } from "@/components/ui/dropdown-menu/triggerClass";
import type { ThemeChoice } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";

/** The label and icon a theme choice renders. */
interface ThemeLook {
	label: string;
	Icon: LucideIcon;
}

/** The label and icon of each choice. */
export const LOOK_BY_CHOICE: Readonly<Record<ThemeChoice, ThemeLook>> = {
	dark: { label: "Dark", Icon: Moon },
	light: { label: "Light", Icon: Sun },
	system: { label: "System", Icon: Monitor },
};

/** The props of {@link ThemeTrigger}. */
export interface ThemeTriggerProps
	extends Omit<ComponentProps<"button">, "value" | "onChange"> {
	value: ThemeChoice;
}

/** The button of the theme menu. It names the active choice. */
export function ThemeTrigger({
	value,
	className,
	...props
}: ThemeTriggerProps) {
	const { label, Icon } = LOOK_BY_CHOICE[value];
	return (
		<button
			type="button"
			aria-label={`Theme: ${label}`}
			className={cn(LABELED_TRIGGER_CLASS, className)}
			{...props}
		>
			<Icon size={16} aria-hidden="true" />
			{label}
			<ChevronDown size={14} aria-hidden="true" />
		</button>
	);
}
