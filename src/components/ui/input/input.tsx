import type * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

/**
 * A one-line text field: a 1 px `border` frame on the `card` surface. Focus
 * draws a solid `ring` frame, with no glow. The house `SearchBar` adds its
 * grey ring around it. Below 768 px, and on each touch screen, the text has
 * 18 px, because iOS Safari zooms in on a field below 16 px. A placeholder that
 * is too long ends in "…".
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
	return (
		<InputPrimitive
			type={type}
			data-slot="input"
			className={cn(
				"h-8 w-full min-w-0 rounded-lg border border-border bg-card px-2.5 py-1 text-xl text-ellipsis transition-colors outline-none placeholder:text-muted-foreground md:text-sm pointer-coarse:text-xl focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
				className,
			)}
			{...props}
		/>
	);
}

export { Input };
