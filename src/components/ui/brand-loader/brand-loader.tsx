import type * as React from "react";

import { ApexMark } from "@/components/ui/logo";
import { resolveFinish } from "@/components/ui/logo/finish";
import { cn } from "@/lib/utils";

/** The props of {@link BrandLoader}. */
export interface BrandLoaderProps
	extends Omit<React.ComponentProps<"div">, "children" | "role"> {
	/** The width of the mark, in pixels. Defaults to 56. */
	size?: number;
	/** The accessible name announced to screen readers. Defaults to `"Loading"`. */
	label?: string;
}

/**
 * `BrandLoader` is the loader of a page or a section: the apex mark in the
 * theme's metal, its pillars rising and falling one after another while the
 * roof and the steps pulse. Under reduced motion the mark stands still.
 *
 * Use it while a page or a whole section waits for its data. A small inline
 * wait, such as a submit in flight, keeps the `Spinner`. A placeholder that
 * must hold the shape of the content keeps the `Skeleton`.
 *
 * @param props - See {@link BrandLoaderProps}.
 */
export function BrandLoader({
	size = 56,
	label = "Loading",
	className,
	...props
}: BrandLoaderProps) {
	return (
		<div
			data-slot="brand-loader"
			role="status"
			aria-label={label}
			className={cn(
				"apex-loading inline-flex items-center justify-center",
				className,
			)}
			{...props}
		>
			<ApexMark width={size} finish={resolveFinish("metal", size)} />
		</div>
	);
}
