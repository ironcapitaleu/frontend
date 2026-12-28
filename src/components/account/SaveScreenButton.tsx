import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";

/** The look of the button "Save screen". */
export function SaveScreenButton(
	props: Omit<ComponentProps<typeof Button>, "children" | "className">,
) {
	return (
		<Button
			variant="outline"
			size="lg"
			{...props}
			className="btn-tactile pointer-coarse:min-h-11"
		>
			Save screen
		</Button>
	);
}
