import { cva, type VariantProps } from "class-variance-authority";

import type { Assert, SameMembers } from "@/lib/types";

export const buttonVariants = cva(
	"focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-lg border border-transparent bg-clip-padding text-sm font-medium focus-visible:ring-[3px] aria-invalid:ring-[3px] [&_svg:not([class*='size-'])]:size-4 inline-flex items-center justify-center whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none shrink-0 [&_svg]:shrink-0 outline-none group/button select-none",
	{
		variants: {
			variant: {
				// The primary action of a view: the one solid `primary` fill. Its focus
				// outline stands off the fill, since both are ink. The gap is clear, so
				// the surface under the button shows through it. An invalid button draws
				// the outline in `destructive` and drops its invalid ring on focus
				default:
					"bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring aria-invalid:focus-visible:outline-destructive aria-invalid:focus-visible:ring-0",
				// Outlined in the `border` hairline, no fill. The quiet default for other actions
				outline:
					"border-border bg-transparent text-foreground hover:bg-accent aria-expanded:bg-accent",
				// Outlined in `foreground` ink, no fill. A second action that holds its own beside the primary
				secondary:
					"border-foreground bg-transparent text-foreground hover:bg-accent aria-expanded:bg-accent",
				// No outline and no fill until hover
				ghost:
					"hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground",
				// Outlined in `destructive` with no fill, so the text sits on the bare surface. Hover darkens the outline
				destructive:
					"border-destructive/50 bg-transparent text-destructive hover:border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
				// Text color, underline on hover
				link: "text-primary underline-offset-4 hover:underline",
				// Ink on paper, flipped: the strongest call to action on a quiet page
				inverted:
					"bg-foreground text-background hover:bg-foreground/90 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring aria-invalid:focus-visible:outline-destructive aria-invalid:focus-visible:ring-0",
			},
			size: {
				// Height, gap, padding, inline icon padding adjustments
				default:
					"h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
				// Extra small: reduced height, gap, padding, font size, icon size, button-group rounding
				xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
				// Small: slightly reduced height, gap, padding, font size, icon size, button-group rounding
				sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
				// Large: increased height, inline icon padding adjustments
				lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
				// Square icon-only button (default size)
				icon: "size-8",
				// Square icon-only button (extra small), button-group rounding, smaller icon
				"icon-xs":
					"size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
				// Square icon-only button (small), button-group rounding
				"icon-sm":
					"size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
				// Square icon-only button (large)
				"icon-lg": "size-9",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

/** A constant describing all available variants of the Button component. */
export const BUTTON_VARIANTS = [
	"default",
	"destructive",
	"outline",
	"secondary",
	"ghost",
	"link",
	"inverted",
] as const;

// Fails the type check when a variant exists in `buttonVariants` and not in
// `BUTTON_VARIANTS`, or the other way round, so the two lists cannot drift.
type ButtonVariant = NonNullable<
	VariantProps<typeof buttonVariants>["variant"]
>;
export type VariantsListed = Assert<
	SameMembers<ButtonVariant, (typeof BUTTON_VARIANTS)[number]>
>;

/** A constant containing all sizes available for buttons with text content (non-icon buttons). */
export const BUTTON_TEXT_SIZES = ["xs", "sm", "default", "lg"] as const;

/** A constant containing all sizes available for buttons with icon content. */
export const BUTTON_ICON_SIZES = [
	"icon-xs",
	"icon-sm",
	"icon",
	"icon-lg",
] as const;

/** A constant containing all sizes available for all types of buttons. */
export const BUTTON_SIZES = [
	...BUTTON_TEXT_SIZES,
	...BUTTON_ICON_SIZES,
] as const;
