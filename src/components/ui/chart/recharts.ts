import { type ComponentType, createElement } from "react";

import { whenStill } from "@/lib/brand/still";
import { pageOnDemand } from "@/lib/pages/pageOnDemand";
import type * as Parts from "./rechartsParts";

export type {
	BarShapeProps,
	PieSectorShapeProps,
	TooltipContentProps,
} from "recharts";

/** Stands in for a chart whose code did not load. The next page that the visitor opens loads it again. */
export function ChartNotLoaded() {
	return createElement(
		"p",
		{
			"data-chart-failed": "",
			className: "m-auto text-sm text-muted-foreground",
		},
		"The chart did not load. Reload the page.",
	);
}

/** Recharts, once its code is there. */
let loaded: typeof Parts | null = null;

/**
 * The frame that measures the room for a chart. Its first render loads Recharts and suspends, so a
 * `Suspense` stands around it. Every other part of this file renders inside it, so Recharts is there.
 *
 * @throws FailedPageLoad during the render, if the code does not load.
 */
export const ResponsiveContainer = pageOnDemand<
	Parameters<typeof Parts.ResponsiveContainer>[0]
>(() =>
	import("./rechartsParts").then(async (parts) => {
		loaded = parts;
		// The chart that waits for the code then draws after a travel, not during it.
		await whenStill();
		return { default: parts.ResponsiveContainer };
	}),
);

/** Runs `work` at once if Recharts is there. Otherwise it loads Recharts and runs `work` after that, also if the load fails. */
export function afterRecharts(work: () => void): void {
	if (loaded !== null) {
		work();
		return;
	}
	ResponsiveContainer.load().then(work, work);
}

/** A part of a chart rendered before the code of Recharts was there. */
export class MissingChartCode extends Error {
	constructor(part: string) {
		super(
			`[MissingChartCode] A part of a chart rendered outside ResponsiveContainer, Reason: '${part}'`,
		);
		this.name = "MissingChartCode";
	}
}

function partOf<Name extends keyof typeof Parts>(
	name: Name,
): (typeof Parts)[Name] {
	if (loaded === null) throw new MissingChartCode(name);
	return loaded[name];
}

/** Makes a component that renders the part `name` of Recharts. */
function component<Name extends keyof typeof Parts>(
	name: Name,
): (typeof Parts)[Name] {
	// biome-ignore lint/correctness/noComponentHookFactories: each call runs once, at the top of this module, so the component keeps its identity.
	const Part = (props: object) =>
		createElement(partOf(name) as ComponentType<object>, props);
	// Recharts finds some children, such as `Cell`, by this name.
	Part.displayName = name;
	return Part as unknown as (typeof Parts)[Name];
}

export const Bar = component("Bar");
export const BarChart = component("BarChart");
export const CartesianGrid = component("CartesianGrid");
export const Cell = component("Cell");
export const Legend = component("Legend");
export const Line = component("Line");
export const LineChart = component("LineChart");
export const Pie = component("Pie");
export const PieChart = component("PieChart");
export const Rectangle = component("Rectangle");
export const ReferenceDot = component("ReferenceDot");
export const ReferenceLine = component("ReferenceLine");
export const Sector = component("Sector");
export const Tooltip = component("Tooltip");
export const XAxis = component("XAxis");
export const YAxis = component("YAxis");

export const useChartWidth: typeof Parts.useChartWidth = () =>
	partOf("useChartWidth")();
export const usePlotArea: typeof Parts.usePlotArea = () =>
	partOf("usePlotArea")();
export const useXAxisScale: typeof Parts.useXAxisScale = (...axis) =>
	partOf("useXAxisScale")(...axis);
export const useYAxisScale: typeof Parts.useYAxisScale = (...axis) =>
	partOf("useYAxisScale")(...axis);
