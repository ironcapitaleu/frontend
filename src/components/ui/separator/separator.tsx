import { Separator as SeparatorPrimitive } from "@base-ui/react/separator";
import { cva, type VariantProps } from "class-variance-authority";

import type { Assert, SameMembers } from "@/lib/types";
import { cn } from "@/lib/utils";

const separatorVariants = cva(
	"shrink-0 data-[orientation=vertical]:self-stretch",
	{
		variants: {
			variant: {
				// A hairline divides light things, such as a tab strip from its content.
				hairline:
					"bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px",
				// A 2 px ink rule opens a section.
				rule: "bg-foreground data-[orientation=horizontal]:h-0.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-0.5",
				// A double ink rule divides page regions.
				double:
					"border-double border-foreground data-[orientation=horizontal]:w-full data-[orientation=horizontal]:border-t-[3px] data-[orientation=vertical]:border-l-[3px]",
			},
		},
		defaultVariants: {
			variant: "hairline",
		},
	},
);

/**
 * A line that divides content, drawn in one of three weights (DESIGN.md §4).
 * `hairline` divides light things, `rule` opens a section in `foreground`
 * ink, and `double` divides page regions.
 */
function Separator({
	className,
	orientation = "horizontal",
	variant,
	...props
}: SeparatorPrimitive.Props & VariantProps<typeof separatorVariants>) {
	return (
		<SeparatorPrimitive
			data-slot="separator"
			orientation={orientation}
			className={cn(separatorVariants({ variant }), className)}
			{...props}
		/>
	);
}

/** Every weight a `Separator` takes. */
const SEPARATOR_VARIANTS = ["hairline", "rule", "double"] as const;

// Fails the type check when a weight exists in `separatorVariants` and not in
// `SEPARATOR_VARIANTS`, or the other way round, so the two lists cannot drift.
type SeparatorVariantsListed = Assert<
	SameMembers<
		NonNullable<VariantProps<typeof separatorVariants>["variant"]>,
		(typeof SEPARATOR_VARIANTS)[number]
	>
>;

export {
	SEPARATOR_VARIANTS,
	Separator,
	type SeparatorVariantsListed,
	separatorVariants,
};
