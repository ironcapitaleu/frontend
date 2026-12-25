import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Props for {@link PendingButton}. */
export interface PendingButtonProps
	extends Omit<ComponentProps<typeof Button>, "className"> {
	className?: string;
}

/**
 * A button that turns off while its request runs. It keeps the focus during that
 * time, so a keyboard user does not lose the place on the page.
 *
 * Pass `disabled` while the request runs. For a button that no request turns off, use
 * `Button`.
 *
 * If something else also turns the button off, and never while it has the focus, pass
 * `focusableWhenDisabled` only while the request runs. Tab then skips the button at other
 * times.
 */
export function PendingButton({
	className,
	disabled = false,
	...props
}: PendingButtonProps) {
	return (
		<Button
			className={cn(
				"pointer-coarse:min-h-11",
				// .btn-tactile sits outside the Tailwind layers, so a disabled button leaves it off.
				disabled ? "pointer-events-none opacity-50" : "btn-tactile",
				className,
			)}
			disabled={disabled}
			// Without this prop, the button loses the focus when the request starts.
			focusableWhenDisabled
			{...props}
		/>
	);
}
