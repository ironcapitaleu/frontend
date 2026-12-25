import { BookmarkIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { PendingButton } from "./PendingButton";

/** Props for {@link SaveButton}. */
export interface SaveButtonProps
	extends Omit<ComponentProps<typeof PendingButton>, "className"> {
	/** The name of the item, for a screen reader. */
	name: string;
	saved?: boolean;
}

/**
 * The look of a "Save" button. It reads "Saved" with a filled icon once the item
 * is saved.
 */
export function SaveButton({ name, saved = false, ...props }: SaveButtonProps) {
	return (
		<PendingButton
			variant="outline"
			size="lg"
			aria-label={saved ? `Saved. Remove ${name}` : `Save ${name}`}
			{...props}
		>
			<BookmarkIcon
				data-icon="inline-start"
				className={cn(saved && "fill-current")}
			/>
			{saved ? "Saved" : "Save"}
		</PendingButton>
	);
}
