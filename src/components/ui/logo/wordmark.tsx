import type * as React from "react";

import { cn } from "@/lib/utils";

// A type alias, not an interface. The props add nothing to the span props, and
// Biome rejects an empty interface that only extends another type.
/** The props of {@link Wordmark}. */
export type WordmarkProps = Omit<React.ComponentProps<"span">, "children">;

/**
 * `Wordmark` sets the name Arkadic: `font-classic`, weight 500, as typed, with
 * a capital A and no added letter spacing, in the text color like the mark.
 * `Logo` uses it, and so does a layout that places the name itself, such as
 * the home hero. The size comes from the caller.
 *
 * @param props - See {@link WordmarkProps}.
 */
export function Wordmark({ className, ...props }: WordmarkProps) {
	return (
		<span
			data-slot="wordmark"
			className={cn("font-classic font-medium leading-none", className)}
			{...props}
		>
			Arkadic
		</span>
	);
}
