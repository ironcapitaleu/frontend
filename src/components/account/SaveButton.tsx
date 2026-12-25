import { BookmarkIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Props for {@link SaveButton}. */
export interface SaveButtonProps
	extends Omit<ComponentProps<typeof Button>, "className"> {
	/** The name of the item, for a screen reader. */
	name: string;
	saved?: boolean;
}

/**
 * The look of a "Save" button. It reads "Saved" with a filled icon once the item
 * is saved.
 */
export function SaveButton({
	name,
	saved = false,
	disabled = false,
	...props
}: SaveButtonProps) {
	return (
		<Button
			variant="outline"
			size="lg"
			className={cn(
				"pointer-coarse:min-h-11",
				// .btn-tactile sits outside the Tailwind layers, so a disabled button leaves it off.
				disabled ? "pointer-events-none opacity-50" : "btn-tactile",
			)}
			aria-label={saved ? `Saved. Remove ${name}` : `Save ${name}`}
			disabled={disabled}
			// Without this prop, the button loses the focus each time a change runs.
			focusableWhenDisabled
			{...props}
		>
			<BookmarkIcon
				data-icon="inline-start"
				className={cn(saved && "fill-current")}
			/>
			{saved ? "Saved" : "Save"}
		</Button>
	);
}
