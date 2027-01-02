import { ChevronDown, User } from "lucide-react";
import type { ComponentProps } from "react";

import { LABELED_TRIGGER_CLASS } from "@/components/ui/dropdown-menu/triggerClass";
import { cn } from "@/lib/utils";

/** The button of the account menu. */
export function AccountTrigger({
	className,
	...props
}: ComponentProps<"button">) {
	return (
		<button
			type="button"
			className={cn(LABELED_TRIGGER_CLASS, className)}
			{...props}
		>
			<User size={16} aria-hidden="true" />
			Account
			<ChevronDown size={14} aria-hidden="true" />
		</button>
	);
}
