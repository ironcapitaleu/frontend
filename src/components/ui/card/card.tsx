import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * A section of a page, set as in print: a 2 px rule in `foreground` ink opens
 * it, and the title sits under the rule. It has no fill, no side borders, and
 * no shadow (DESIGN.md §4). `size="sm"` tightens the gaps.
 */
function Card({
	className,
	size = "default",
	...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
	return (
		<div
			data-slot="card"
			data-size={size}
			className={cn(
				"min-w-0 border-t-2 border-foreground text-card-foreground gap-3 pt-3.5 text-sm data-[size=sm]:gap-2 data-[size=sm]:pt-2.5 group/card flex flex-col",
				className,
			)}
			{...props}
		/>
	);
}

/** The title block under the rule: title, description, and an optional action. */
function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-header"
			className={cn(
				"gap-1 [.border-b]:pb-3 group-data-[size=sm]/card:[.border-b]:pb-2 group/card-header @container/card-header grid auto-rows-min items-start has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]",
				className,
			)}
			{...props}
		/>
	);
}

/** The serif title of the section. */
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-title"
			className={cn(
				"font-serif text-lg leading-snug font-normal group-data-[size=sm]/card:text-base",
				className,
			)}
			{...props}
		/>
	);
}

/** A short line under the title, in `muted-foreground`. */
function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-description"
			className={cn("text-muted-foreground text-sm", className)}
			{...props}
		/>
	);
}

/** A control at the end of the title block, such as a period toggle. */
function CardAction({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-action"
			className={cn(
				"col-start-2 row-span-2 row-start-1 self-start justify-self-end",
				className,
			)}
			{...props}
		/>
	);
}

/** The body of the section. */
function CardContent({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="card-content" className={cn(className)} {...props} />;
}

/** A closing row under a hairline, for actions or a source note. */
function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-footer"
			className={cn(
				"border-t border-border pt-3 group-data-[size=sm]/card:pt-2 flex items-center",
				className,
			)}
			{...props}
		/>
	);
}

export {
	Card,
	CardHeader,
	CardFooter,
	CardTitle,
	CardAction,
	CardDescription,
	CardContent,
};

/** Every size a `Card` takes. */
export const CARD_SIZES = ["default", "sm"] as const;
