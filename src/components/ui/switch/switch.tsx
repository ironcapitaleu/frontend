"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

import { cn } from "@/lib/utils";

/**
 * A two-state control that turns one setting on or off, with the change taking
 * effect at once. base-ui renders a hidden `<input>` beside it, so a `name`
 * makes the switch part of a form and the keyboard toggles it with Space.
 *
 * Reach for a switch when the setting acts the moment it flips, such as a live
 * data feed in a filter panel. For a choice that only counts once the reader
 * submits the form, use a checkbox instead.
 *
 * On, the track fills with `primary`. Off, it takes the `input` fill. It
 * casts no shadow, since it sits inline on the page.
 *
 * Pass `checked` with `onCheckedChange` to control it, or `defaultChecked` to
 * let it hold its own state. Focus draws a 2 px `ring` outline with a clear
 * gap, since the on track is ink. Give it a visible `Label` through
 * `htmlFor`, or an `aria-label` when no text sits beside it.
 */
function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			className={cn(
				"peer data-checked:bg-primary data-unchecked:bg-input focus-visible:border-ring inline-flex h-5 w-9 shrink-0 items-center rounded-lg border border-transparent p-px outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring data-disabled:cursor-not-allowed data-disabled:opacity-50",
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				className="bg-background dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground pointer-events-none block size-4 rounded-sm ring-0 transition-transform duration-150 ease-out data-checked:translate-x-4 data-unchecked:translate-x-0"
			/>
		</SwitchPrimitive.Root>
	);
}

export { Switch };
