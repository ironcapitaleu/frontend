import type { ComponentProps } from "react";

/** The button of the tag "Alpha". */
export function AlphaTrigger(props: ComponentProps<"button">) {
	return (
		<button
			type="button"
			className="btn-tactile relative cursor-pointer rounded-full border border-muted-foreground/60 px-2 py-0.5 text-sm font-medium text-muted-foreground outline-none after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring data-popup-open:text-foreground"
			{...props}
		>
			Alpha
		</button>
	);
}
