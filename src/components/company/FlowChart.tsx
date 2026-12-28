import * as React from "react";

import { FADE_TRANSITION, FADED_PART_OPACITY } from "@/components/ui/chart";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { usePhone } from "@/hooks/usePhone";
import { markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import { formatPercent } from "../screener/format";
import { type Flow, type FlowItem, flowItems, flowRows } from "./flow";
import {
	type FlowFrame,
	layoutFlow,
	type PlacedLink,
	type PlacedNode,
} from "./flowLayout";
import { FIXED_ROW_FILL_COLUMN, WRAPPED_ROW_LABEL } from "./format";

/** The width of a node, in px. */
const NODE_WIDTH = 10;
/** The least height of a node and the least width of a link, in px. */
const MIN_MARK = 3;
/** The least width of the strip of a link that the pointer reads, in px. */
const MIN_HIT = 12;
/** The room between a node and its label, in px. */
const LABEL_GAP = 8;
/** The height of one line of a label, in px. */
const LINE_HEIGHT = 15;
/** The opacity of a link, so a label on it stays legible. */
const LINK_OPACITY = 0.35;
/** The width of the tooltip, in px. */
const TOOLTIP_WIDTH = 208;
/** The room above a mark that the tooltip needs, in px. With less, it opens below. */
const TOOLTIP_ROOM = 96;
/** The room between the tooltip and its anchor, in px. */
const TOOLTIP_CLEARANCE = 12;

/** The sizes that a desktop and a phone share. */
const SHARED = {
	nodeWidth: NODE_WIDTH,
	minMark: MIN_MARK,
	lineHeight: LINE_HEIGHT,
	labelGap: LABEL_GAP,
};
const DESKTOP: Omit<FlowFrame, "width"> = {
	...SHARED,
	sides: { left: 144, right: 136 },
	wholeHeight: 208,
	minHeight: 384,
	minGap: 28,
	labelWidth: 20,
};
/** A phone has no room left of the nodes, so the labels of the sources sit above them. */
const PHONE: Omit<FlowFrame, "width"> = {
	...SHARED,
	sides: { left: 0, right: 80 },
	wholeHeight: 192,
	minHeight: 400,
	minGap: 24,
	labelWidth: 11,
};

/** The line under a flow in which a node or a link draws thicker than its amount. */
const RAISED_NOTE = "Small flows draw thicker than their value.";

/** The item that the reader reads, and the point of the plot that the tooltip opens at. */
interface ReadItem {
	readonly key: string;
	readonly x: number;
	readonly y: number;
}

/** Props for {@link FlowChart}. */
export interface FlowChartProps
	extends Omit<React.ComponentProps<"div">, "children"> {
	/** The nodes and the links. The nodes of one column draw in the order of the flow, top to bottom. */
	flow: Flow;
	/** Names the chart for a screen reader, such as `Revenue flow by segment, FY2025`. */
	label: string;
	/** The period of the amounts, such as `FY2025`. The tooltip names it. */
	period: string;
	/** Writes an amount, such as `$416.2B`. */
	format: (value: number) => string;
	/** The amount that every share divides by, such as total revenue. */
	whole: number;
	/** What a share is of, such as `revenue`. */
	wholeName: string;
	/** Draws the desktop layout on a phone too, for a plot that is wider than the screen, such as in a saved image. */
	isWide?: boolean;
}

/**
 * A Sankey chart of amounts that flow from left to right (DESIGN.md §3
 * "Flows"). Each node is a bar as tall as its amount, and each link is a band
 * as wide as its amount. {@link layoutFlow} places them and their labels. A
 * node or a link too small to see draws {@link MIN_MARK} px, and a note says
 * so.
 *
 * The pointer or a tap on a node or a link shows its amount and its share of
 * `whole` in a tooltip. The items that it does not touch fade. The plot is one
 * tab stop: focus reads the first node, the arrow keys step through the nodes
 * and their links, and `Escape` hides the tooltip. {@link FlowTable} lists the
 * same amounts.
 */
export function FlowChart({
	flow,
	label,
	period,
	format,
	whole,
	wholeName,
	isWide = false,
	className,
	...props
}: FlowChartProps) {
	const phone = usePhone() && !isWide;
	const plot = React.useRef<HTMLDivElement>(null);
	const width = useWidth(plot);
	const [read, setRead] = React.useState<ReadItem | null>(null);
	const items = React.useMemo(() => flowItems(flow), [flow]);
	const [readFlow, setReadFlow] = React.useState(flow);
	if (readFlow !== flow) {
		// The read item belongs to the old flow, so it is dropped.
		setReadFlow(flow);
		setRead(null);
	}
	const item = items.find(({ key }) => key === read?.key) ?? null;
	const layout = React.useMemo(
		() =>
			width === 0
				? null
				: layoutFlow(flow, whole, { ...(phone ? PHONE : DESKTOP), width }),
		[flow, whole, phone, width],
	);
	const share = (value: number) => formatPercent((value / whole) * 100);
	const opacityOf = (key: string) =>
		item === null || item.key === key || item.touches.includes(key)
			? 1
			: FADED_PART_OPACITY;

	React.useEffect(() => {
		if (read === null) return;
		const clearOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			// The tooltip uses the key, so it does not also leave a paused feedback mode.
			event.preventDefault();
			setRead(null);
		};
		const clearOnTapOutside = (event: PointerEvent) => {
			if (!plot.current?.contains(event.target as Node)) setRead(null);
		};
		document.addEventListener("keydown", clearOnEscape);
		document.addEventListener("pointerdown", clearOnTapOutside);
		return () => {
			document.removeEventListener("keydown", clearOnEscape);
			document.removeEventListener("pointerdown", clearOnTapOutside);
		};
	}, [read]);

	const readPointer = (event: React.PointerEvent) => {
		const key = (event.target as Element)
			.closest("[data-flow-item]")
			?.getAttribute("data-flow-item");
		const origin = plot.current?.getBoundingClientRect();
		setRead(
			key && origin
				? { key, x: event.clientX - origin.left, y: event.clientY - origin.top }
				: null,
		);
	};
	const readAt = (index: number) => {
		const next = items[(index + items.length) % items.length];
		const mark = plot.current
			?.querySelector(`[data-flow-item="${CSS.escape(next.key)}"]`)
			?.getBoundingClientRect();
		const origin = plot.current?.getBoundingClientRect();
		if (!mark || !origin) return;
		setRead({
			key: next.key,
			x: mark.left + mark.width / 2 - origin.left,
			y: mark.top + mark.height / 2 - origin.top,
		});
	};
	const step = (event: React.KeyboardEvent) => {
		const by = KEY_STEPS[event.key];
		// An arrow key with a modifier belongs to the browser, such as Alt and the left arrow to go back.
		if (by === undefined || event.altKey || event.ctrlKey || event.metaKey)
			return;
		event.preventDefault();
		const index = items.findIndex(({ key }) => key === read?.key);
		readAt(index === -1 ? 0 : index + by);
	};

	const drawNode = ({
		key,
		x,
		y,
		height,
		color,
		name,
		value,
		label: text,
	}: PlacedNode) => {
		const tall = Math.max(height, MIN_MARK);
		return (
			<g
				key={key}
				{...markName(format(value), `${name}, ${period}`)}
				data-flow-item={key}
				opacity={opacityOf(key)}
				className={FADE_TRANSITION}
			>
				<rect
					x={x}
					y={y + height / 2 - tall / 2}
					width={NODE_WIDTH}
					height={tall}
					rx={2}
					fill={color}
				/>
				<text
					x={text.x}
					y={text.y}
					textAnchor={text.anchor}
					dominantBaseline="central"
					// The halo in the ink of the card keeps the label legible on a link.
					className="stroke-card stroke-[3px] text-xs [paint-order:stroke]"
				>
					{text.lines.map((line, at) => (
						<tspan
							// biome-ignore lint/suspicious/noArrayIndexKey: two lines of one name can be equal, and the lines never reorder.
							key={at}
							x={text.x}
							dy={at === 0 ? 0 : LINE_HEIGHT}
							className="fill-foreground"
						>
							{line}
						</tspan>
					))}
					<tspan
						x={text.x}
						dy={LINE_HEIGHT}
						className="fill-muted-foreground font-monospace"
					>
						{format(value)}
					</tspan>
				</text>
			</g>
		);
	};
	const drawLink = (link: PlacedLink) => {
		const key = `${link.from}>${link.to}`;
		const name = items.find((one) => one.key === key)?.name ?? "";
		const band = Math.max(link.width, MIN_MARK);
		return (
			<g
				key={key}
				{...markName(format(link.value), `${name}, ${period}`)}
				data-flow-item={key}
				opacity={opacityOf(key)}
				className={FADE_TRANSITION}
			>
				<path
					d={bandPath(link, band)}
					fill={link.color}
					fillOpacity={LINK_OPACITY}
				/>
				{band < MIN_HIT && (
					<path d={bandPath(link, MIN_HIT)} fill="transparent" />
				)}
			</g>
		);
	};

	return (
		<div
			data-slot="flow-chart"
			className={cn("grid gap-3", className)}
			{...props}
		>
			<div
				ref={plot}
				role="application"
				aria-label={label}
				// biome-ignore lint/a11y/noNoninteractiveTabindex: the plot is one tab stop, and the arrow keys step through its items.
				tabIndex={0}
				// Without `min-w-0`, the fixed width of the svg holds the plot open, and the chart never shrinks.
				className="relative min-w-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
				onPointerDown={readPointer}
				onPointerMove={(event) => {
					if (event.pointerType !== "touch") readPointer(event);
				}}
				onPointerLeave={(event) => {
					if (event.pointerType !== "touch") setRead(null);
				}}
				// A click keeps the focus off the plot, so it never opens the keyboard tooltip.
				onMouseDown={(event) => event.preventDefault()}
				onFocus={() => readAt(0)}
				onBlur={() => setRead(null)}
				onKeyDown={step}
			>
				{layout && (
					<svg
						aria-hidden="true"
						width={width}
						height={layout.height}
						className="block"
					>
						{layout.links.map(drawLink)}
						{layout.nodes.map(drawNode)}
					</svg>
				)}
				{item && read && (
					<FlowTooltip
						item={item}
						at={read}
						plotWidth={width}
						amount={format(item.value)}
						share={`${share(item.value)} of ${wholeName}`}
						period={period}
					/>
				)}
				<p role="status" className="sr-only">
					{item
						? `${item.name}: ${format(item.value)}, ${share(item.value)} of ${wholeName}`
						: ""}
				</p>
			</div>
			{layout?.isRaised && (
				<p
					data-slot="chart-raised-note"
					className="text-xs text-muted-foreground"
				>
					{RAISED_NOTE}
				</p>
			)}
		</div>
	);
}

/** Returns the width of the element in px, and follows it. It is `0` until the element is on the page. */
function useWidth(element: React.RefObject<HTMLElement | null>): number {
	const [width, setWidth] = React.useState(0);
	React.useLayoutEffect(() => {
		const target = element.current;
		if (target === null) return;
		const measure = () => setWidth(target.clientWidth);
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(target);
		return () => resize.disconnect();
	}, [element]);
	return width;
}

/**
 * Returns the outline of a link as a band `width` px tall at every x. A thick
 * stroke turns with the curve, so its ends overlap the nodes on a steep link.
 * An outline does not.
 */
function bandPath(
	{ fromX, fromY, toX, toY }: PlacedLink,
	width: number,
): string {
	const half = width / 2;
	const middle = (fromX + toX) / 2;
	return [
		`M${fromX},${fromY - half}`,
		`C${middle},${fromY - half} ${middle},${toY - half} ${toX},${toY - half}`,
		`L${toX},${toY + half}`,
		`C${middle},${toY + half} ${middle},${fromY + half} ${fromX},${fromY + half}`,
		"Z",
	].join(" ");
}

/** How far each key moves through the items of the flow. */
const KEY_STEPS: Readonly<Record<string, number>> = {
	ArrowRight: 1,
	ArrowDown: 1,
	ArrowLeft: -1,
	ArrowUp: -1,
};

/**
 * The tooltip of one node or link: its name, its amount, its share, and the
 * period. It opens above its anchor, or below it near the top of the plot.
 */
function FlowTooltip({
	item,
	at,
	plotWidth,
	amount,
	share,
	period,
}: {
	item: FlowItem;
	at: ReadItem;
	plotWidth: number;
	amount: string;
	share: string;
	period: string;
}) {
	const half = TOOLTIP_WIDTH / 2;
	const below = at.y < TOOLTIP_ROOM;
	return (
		<div
			aria-hidden="true"
			data-slot="flow-tooltip"
			className={cn(
				"pointer-events-none absolute z-20 grid gap-1.5 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/10",
				"-translate-x-1/2",
				!below && "-translate-y-full",
			)}
			style={{
				width: TOOLTIP_WIDTH,
				left: Math.max(half, Math.min(at.x, plotWidth - half)),
				top: at.y + (below ? TOOLTIP_CLEARANCE : -TOOLTIP_CLEARANCE),
			}}
		>
			<div className="flex items-center gap-2 text-muted-foreground">
				<span
					className="h-0.5 w-3 shrink-0"
					style={{ backgroundColor: item.color }}
				/>
				{item.name}
			</div>
			<div className="flex justify-between gap-4 font-monospace">
				<span>{amount}</span>
				<span className="text-muted-foreground">{share}</span>
			</div>
			<div className="text-muted-foreground">{period}</div>
		</div>
	);
}

/** Props for {@link FlowTable}. */
export interface FlowTableProps
	extends Pick<
		FlowChartProps,
		"flow" | "label" | "period" | "format" | "whole" | "wholeName"
	> {}

/**
 * The amounts of a {@link FlowChart} as a table: one row per node with its
 * amount and its share of `whole`. Under a node that several links leave, one
 * indented row per link says where its amount goes.
 */
export function FlowTable({
	flow,
	label,
	period,
	format,
	whole,
	wholeName,
}: FlowTableProps) {
	return (
		<Table aria-label={label}>
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIXED_ROW_FILL_COLUMN}>
						Flow
					</TableHead>
					<TableHead scope="col" className="text-right font-monospace">
						{period}
					</TableHead>
					<TableHead scope="col" className="text-right">
						{`Share of ${wholeName}`}
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{flowRows(flow).map((row) => (
					<TableRow key={row.key}>
						<TableHead
							scope="row"
							className={cn(
								FIXED_ROW_FILL_COLUMN,
								"font-normal",
								row.isLink && "pl-8 text-muted-foreground",
							)}
						>
							<span className={WRAPPED_ROW_LABEL}>{row.name}</span>
						</TableHead>
						<TableCell className="text-right font-monospace">
							{format(row.value)}
						</TableCell>
						<TableCell className="text-right font-monospace">
							{formatPercent((row.value / whole) * 100)}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
