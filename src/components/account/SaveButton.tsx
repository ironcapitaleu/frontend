import { BookmarkIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Props for {@link SaveButton}. */
export interface SaveButtonProps extends ComponentProps<typeof Button> {
	/** The name of the item, for a screen reader. */
	name: string;
	saved?: boolean;
}

/**
 * The look of a "Save" button. It reads "Saved" with a filled icon once the item
 * is saved. A disabled button keeps the focus, because each change disables it
 * for a moment.
 */
export function SaveButton({ name, saved = false, ...props }: SaveButtonProps) {
	return (
		<Button
			variant="outline"
			size="lg"
			className="btn-tactile aria-disabled:opacity-50"
			aria-label={saved ? `Saved. Remove ${name}` : `Save ${name}`}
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
