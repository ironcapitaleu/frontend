import * as React from "react";
import {
	Sankey,
	type SankeyLinkProps as LinkProps,
	type SankeyNodeProps as NodeProps,
} from "recharts";

import {
	ChartContainer,
	FADE_TRANSITION,
	FADED_PART_OPACITY,
} from "@/components/ui/chart";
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
import {
	type Flow,
	type FlowItem,
	fitLabels,
	flowColumns,
	flowItems,
	flowRows,
	flowScale,
	wrapName,
} from "./flow";
import { FIXED_ROW_FILL_COLUMN } from "./format";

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

/** The plot on a desktop and on a phone, in px, before {@link fitLabels}. `labelWidth` counts characters. */
const DESKTOP = {
	least: { height: 416, gap: 34, margin: 12 },
	labelWidth: 20,
	sides: { right: 136, left: 144 },
};
const PHONE = {
	least: { height: 440, gap: 46, margin: 16 },
	labelWidth: 12,
	sides: { right: 88, left: 0 },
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
}

/**
 * A Sankey chart of amounts that flow from left to right (DESIGN.md §3
 * "Flows"), on Recharts. Each node is a bar as tall as its amount, with its
 * name and its amount beside it, and each link is a band as wide as its
 * amount. A node or a link too small to see draws {@link MIN_MARK} px, and a
 * note says so.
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
	className,
	...props
}: FlowChartProps) {
	const phone = usePhone();
	const { least, labelWidth, sides } = phone ? PHONE : DESKTOP;
	const plot = React.useRef<HTMLDivElement>(null);
	const [read, setRead] = React.useState<ReadItem | null>(null);
	const items = React.useMemo(() => flowItems(flow), [flow]);
	const [readFlow, setReadFlow] = React.useState(flow);
	if (readFlow !== flow) {
		// The read item belongs to the old flow, so it is dropped.
		setReadFlow(flow);
		setRead(null);
	}
	const item = items.find(({ key }) => key === read?.key) ?? null;
	const { columns, last, data, raised, size } = React.useMemo(() => {
		const fitted = fitLabels(flow, least, labelWidth, LINE_HEIGHT);
		const columnOf = flowColumns(flow);
		const scale = flowScale(
			flow,
			fitted.height - 2 * fitted.margin,
			fitted.gap,
		);
		const at = new Map(flow.nodes.map(({ key }, index) => [key, index]));
		return {
			size: fitted,
			columns: columnOf,
			last: Math.max(...columnOf.values()),
			data: {
				nodes: flow.nodes.map(({ key, name }) => ({ key, name })),
				links: flow.links.map(({ from, to, value }) => ({
					source: at.get(from) ?? 0,
					target: at.get(to) ?? 0,
					value,
				})),
			},
			raised: [...flow.nodes, ...flow.links].some(
				({ value }) => value * scale < MIN_MARK,
			),
		};
	}, [flow, least, labelWidth]);
	const share = (value: number) => formatPercent((value / whole) * 100);
	const opacityOf = (key: string) =>
		item === null || item.key === key || item.touches.includes(key)
			? 1
			: FADED_PART_OPACITY;

	React.useEffect(() => {
		if (read === null) return;
		const clearOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") setRead(null);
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
		if (by === undefined) return;
		event.preventDefault();
		const index = items.findIndex(({ key }) => key === read?.key);
		readAt(index === -1 ? 0 : index + by);
	};

	const drawNode = ({ x, y, width, height: drawn, index }: NodeProps) => {
		const node = flow.nodes[index];
		// When the flow loses a node, Recharts draws one more frame with the old ones. A node that is gone draws nothing.
		if (node === undefined) return <g />;
		const tall = Math.max(drawn, MIN_MARK);
		const column = columns.get(node.key) ?? 0;
		const leftward = !phone && column === 0;
		const lines = wrapName(node.name, labelWidth);
		const labelX = leftward ? x - LABEL_GAP : x + width + LABEL_GAP;
		return (
			<g
				{...markName(format(node.value), `${node.name}, ${period}`)}
				data-flow-item={node.key}
				opacity={opacityOf(node.key)}
				className={FADE_TRANSITION}
			>
				<rect
					x={x}
					y={y + drawn / 2 - tall / 2}
					width={width}
					height={tall}
					rx={2}
					fill={node.color}
				/>
				<text
					x={labelX}
					y={y + drawn / 2 - (lines.length * LINE_HEIGHT) / 2}
					textAnchor={leftward ? "end" : "start"}
					dominantBaseline="central"
					// The halo in the ink of the card keeps the label legible on a link.
					className={cn(
						"stroke-card stroke-[3px] text-xs [paint-order:stroke]",
						column === last && "stroke-none",
					)}
				>
					{lines.map((line, at) => (
						<tspan
							// biome-ignore lint/suspicious/noArrayIndexKey: two lines of one name can be equal, and the lines never reorder.
							key={at}
							x={labelX}
							dy={at === 0 ? 0 : LINE_HEIGHT}
							className="fill-foreground"
						>
							{line}
						</tspan>
					))}
					<tspan
						x={labelX}
						dy={LINE_HEIGHT}
						className="fill-muted-foreground font-monospace"
					>
						{format(node.value)}
					</tspan>
				</text>
			</g>
		);
	};
	const drawLink = (shape: LinkProps) => {
		const link = flow.links[shape.index];
		if (link === undefined) return <g />;
		const drawnItem = items.find(
			({ key }) => key === `${link.from}>${link.to}`,
		);
		if (drawnItem === undefined) return <g />;
		const width = Math.max(shape.linkWidth, MIN_MARK);
		return (
			<g
				{...markName(format(link.value), `${drawnItem.name}, ${period}`)}
				data-flow-item={drawnItem.key}
				opacity={opacityOf(drawnItem.key)}
				className={FADE_TRANSITION}
			>
				<path
					d={bandPath(shape, width)}
					fill={link.color}
					fillOpacity={LINK_OPACITY}
				/>
				{width < MIN_HIT && (
					<path d={bandPath(shape, MIN_HIT)} fill="transparent" />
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
				className="relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
				<ChartContainer
					config={{}}
					className="aspect-auto w-full"
					style={{ height: size.height }}
				>
					<Sankey
						data={data}
						accessibilityLayer={false}
						nodeWidth={NODE_WIDTH}
						nodePadding={size.gap}
						margin={{ ...sides, top: size.margin, bottom: size.margin }}
						align="left"
						sort={false}
						node={drawNode}
						link={drawLink}
					/>
				</ChartContainer>
				{item && read && (
					<FlowTooltip
						item={item}
						at={read}
						plotWidth={plot.current?.clientWidth ?? 0}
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
			{raised && (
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

/**
 * Returns the outline of a link as a band `width` px tall at every x. A thick
 * stroke turns with the curve, so its ends overlap the nodes on a steep link.
 * An outline does not.
 */
function bandPath(
	{
		sourceX,
		sourceY,
		sourceControlX,
		targetX,
		targetY,
		targetControlX,
	}: LinkProps,
	width: number,
): string {
	const half = width / 2;
	return [
		`M${sourceX},${sourceY - half}`,
		`C${sourceControlX},${sourceY - half} ${targetControlX},${targetY - half} ${targetX},${targetY - half}`,
		`L${targetX},${targetY + half}`,
		`C${targetControlX},${targetY + half} ${sourceControlX},${sourceY + half} ${sourceX},${sourceY + half}`,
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
							{row.name}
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
