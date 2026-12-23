import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * A text field of several lines that grows with its text. Below 768 px, and on
 * each touch screen, the text has 18 px, because iOS Safari zooms in on a field
 * below 16 px.
 */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
	return (
		<textarea
			data-slot="textarea"
			className={cn(
				"border-border bg-card focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive rounded-lg border px-2.5 py-2 text-xl transition-colors md:text-sm pointer-coarse:text-xl placeholder:text-muted-foreground flex field-sizing-content min-h-16 w-full outline-none disabled:cursor-not-allowed disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}

export { Textarea };
