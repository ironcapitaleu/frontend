import type * as React from "react";

import { cn } from "@/lib/utils";
import type { LogoFinish } from "./finish";

const WORDMARK_FINISH_CLASS: Readonly<Record<LogoFinish, string>> = {
	metal: "apex-wordmark-metal",
	flat: "text-brand-flat",
	text: "",
};

/** The props of {@link Wordmark}. */
export interface WordmarkProps
	extends Omit<React.ComponentProps<"span">, "children"> {
	/** How the name is filled, the same as the mark beside it. */
	finish: LogoFinish;
}

/**
 * `Wordmark` sets the name ARKADIC: `font-classic`, weight 500, capitals,
 * letter spacing 0.18 em, in the finish of the mark. `Logo` uses it, and so
 * does a layout that places the name itself, such as the home hero. The size
 * comes from the caller.
 *
 * @param props - See {@link WordmarkProps}.
 */
export function Wordmark({ finish, className, ...props }: WordmarkProps) {
	return (
		<span
			data-slot="wordmark"
			className={cn(
				"font-classic font-medium uppercase leading-none tracking-[0.18em]",
				WORDMARK_FINISH_CLASS[finish],
				className,
			)}
			{...props}
		>
			Arkadic
		</span>
	);
}
