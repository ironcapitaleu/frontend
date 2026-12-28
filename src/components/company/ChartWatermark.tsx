import type { ReactNode } from "react";

import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

/** The props of {@link ChartWatermark}. */
export interface ChartWatermarkProps {
	/** The chart to mark. */
	children: ReactNode;
	/** Where the numbers come from, such as `SEC filings`. */
	source: string;
	/** The address of the page the chart comes from, without the scheme. */
	link: string;
	/** Optional extra classes for the frame. */
	className?: string;
}

/**
 * Marks a chart as Arkadic's, so a shared or cropped picture of it still
 * names its origin. A strip under the chart holds the logo, the source and
 * the link. The mark beside the name sits large over the middle of the chart,
 * in the text color at low opacity, so a crop through the middle of the chart keeps a piece of it.
 *
 * @param props - See {@link ChartWatermarkProps}.
 */
export function ChartWatermark({
	children,
	source,
	link,
	className,
}: ChartWatermarkProps) {
	return (
		<figure className={cn("overflow-hidden", className)}>
			<div className="relative">
				{children}
				<WatermarkLogo />
			</div>
			<figcaption className="mt-1.5 flex items-center justify-between gap-4 border-t border-border pt-2.5">
				<Logo arrangement="inline" size={36} />
				<span className="text-xs text-muted-foreground">
					Source: {source} · {link}
				</span>
			</figcaption>
		</figure>
	);
}

/**
 * The mark beside the name, large and faint over the middle of the nearest
 * positioned ancestor. {@link ChartWatermark} and `ChartImage` share it, so
 * every marked chart looks the same.
 */
export function WatermarkLogo() {
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-0 z-1 flex items-center justify-center text-foreground opacity-9 dark:opacity-13"
		>
			<Logo arrangement="inline" size={96} />
		</div>
	);
}
