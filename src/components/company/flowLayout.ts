import type { Flow, FlowLink, FlowNode } from "./flow";

/** The sizes that a flow draws at. A length is in px. */
export interface FlowFrame {
	readonly width: number;
	/** The room left and right of the nodes, for the labels beside the outer columns. */
	readonly sides: { readonly left: number; readonly right: number };
	readonly nodeWidth: number;
	/** The height of a node that holds the whole, or of the largest node when it is larger. */
	readonly wholeHeight: number;
	/** The least height of the plot. */
	readonly minHeight: number;
	/** The least room between two nodes of a column. */
	readonly minGap: number;
	/** The least height of a node and the least width of a link. */
	readonly minMark: number;
	/** The most characters in one line of a label. */
	readonly labelWidth: number;
	readonly lineHeight: number;
	/** The room between a node and its label. */
	readonly labelGap: number;
}

/** Where a node and its label draw. */
export interface PlacedNode extends FlowNode {
	readonly x: number;
	readonly y: number;
	readonly height: number;
	readonly label: {
		/** The lines of the name. The amount takes one more line below them. */
		readonly lines: readonly string[];
		readonly x: number;
		/** The middle of the first line. */
		readonly y: number;
		readonly anchor: "start" | "middle" | "end";
	};
}

/** Where a link draws: a band `width` px tall between the middles of its two ends. */
export interface PlacedLink extends FlowLink {
	readonly fromX: number;
	readonly fromY: number;
	readonly toX: number;
	readonly toY: number;
	readonly width: number;
}

/** A flow with a place for each node and link. */
export interface FlowLayout {
	readonly height: number;
	readonly nodes: readonly PlacedNode[];
	readonly links: readonly PlacedLink[];
	/** `true` when a node or a link draws taller than its amount. */
	readonly isRaised: boolean;
}

/** The room between two labels, or between a label and the edge of the plot, in px. */
const LABEL_ROOM = 14;
/** The mean width of a character of a label, in px. */
const CHARACTER_WIDTH = 7;

/**
 * Places a flow in `frame`, with `whole` as the amount of a full-height node, or
 * the largest node when it is larger, such as a loss above the profit.
 * The nodes of a column keep the order of the flow, and each one sits as close
 * to the height of its inflow as the nodes and the labels around it allow. Two
 * labels of a column never overlap.
 *
 * The label of the first column sits left of its node, and that of the last
 * column right of it. Between them, a label sits above its node, or below it
 * when the node is the last of several in its column. When the frame leaves no
 * room on the left, the labels of the first column sit above their nodes too,
 * and each label starts at its node, so it stays in its own column.
 */
export function layoutFlow(
	flow: Flow,
	whole: number,
	frame: FlowFrame,
): FlowLayout {
	const { sides, nodeWidth, minMark, lineHeight, labelGap } = frame;
	const isNarrow = sides.left === 0;
	const columnOf = flowColumns(flow);
	const last = Math.max(...columnOf.values());
	const step =
		(frame.width - sides.left - sides.right - nodeWidth) / Math.max(last, 1);
	const scale =
		frame.wholeHeight /
		Math.max(whole, ...flow.nodes.map(({ value }) => value));
	const orderOf = new Map(flow.nodes.map(({ key }, index) => [key, index]));
	const ends = linkEnds(flow, orderOf, scale);
	const tops = new Map<string, number>();
	const boxes = flow.nodes.map((node) => {
		const column = columnOf.get(node.key) ?? 0;
		const siblings = flow.nodes.filter(
			({ key }) => columnOf.get(key) === column,
		);
		const side = sideOf(column, siblings.indexOf(node), siblings.length);
		const isInner = side !== "left" && side !== "right";
		const lines = wrapName(
			node.name,
			isInner
				? Math.min(frame.labelWidth, Math.floor(step / CHARACTER_WIDTH))
				: frame.labelWidth,
		);
		const height = node.value * scale;
		const label = (lines.length + 1) * lineHeight;
		const over = Math.max(0, minMark - height) / 2;
		const beside = Math.max(over, (label - height) / 2);
		return {
			node,
			column,
			side,
			lines,
			height,
			label,
			above:
				side === "above" ? over + labelGap + label : isInner ? over : beside,
			below:
				side === "below" ? over + labelGap + label : isInner ? over : beside,
		};
	});

	for (let column = 0; column <= last; column += 1) {
		const stack = boxes.filter((box) => box.column === column);
		const wanted = stack.map(({ node }) => {
			const inflow = ends.filter(({ link }) => link.to === node.key);
			const sum = inflow.reduce((all, { link }) => all + link.value, 0);
			return sum === 0
				? null
				: inflow.reduce(
						(all, { link, leaves, enters }) =>
							all +
							(((tops.get(link.from) ?? 0) + leaves - enters) * link.value) /
								sum,
						0,
					);
		});
		const placed = stackTops(
			stack.map((box, index) => ({
				// A source in a later column has no inflow, so it follows its neighbors and does not move them.
				top: wanted[index] ?? wanted.find((top) => top !== null) ?? 0,
				weight: box.node.value * (wanted[index] === null ? 1e-6 : 1),
				room:
					index === 0
						? 0
						: stack[index - 1].height +
							Math.max(
								frame.minGap,
								stack[index - 1].below + box.above + LABEL_ROOM,
							),
			})),
		);
		for (const [index, { node }] of stack.entries()) {
			tops.set(node.key, placed[index]);
		}
	}

	const topOf = (key: string) => tops.get(key) ?? 0;
	const highest = Math.min(
		...boxes.map(({ node, above }) => topOf(node.key) - above),
	);
	const lowest = Math.max(
		...boxes.map(({ node, height, below }) => topOf(node.key) + height + below),
	);
	const drawn = lowest - highest + 2 * LABEL_ROOM;
	const height = Math.max(frame.minHeight, drawn);
	const shift = LABEL_ROOM - highest + (height - drawn) / 2;
	const xOf = (key: string) => sides.left + (columnOf.get(key) ?? 0) * step;

	return {
		height,
		nodes: boxes.map((box) => {
			const x = xOf(box.node.key);
			const y = topOf(box.node.key) + shift;
			return {
				...box.node,
				x,
				y,
				height: box.height,
				label: { lines: box.lines, ...labelPlace(box, x, y) },
			};
		}),
		links: ends.map(({ link, leaves, enters }) => {
			const half = (link.value * scale) / 2;
			return {
				...link,
				fromX: xOf(link.from) + nodeWidth,
				fromY: topOf(link.from) + shift + leaves + half,
				toX: xOf(link.to),
				toY: topOf(link.to) + shift + enters + half,
				width: link.value * scale,
			};
		}),
		isRaised: [...flow.nodes, ...flow.links].some(
			({ value }) => value * scale < minMark,
		),
	};

	function sideOf(
		column: number,
		index: number,
		count: number,
	): "left" | "right" | "above" | "below" {
		if (column === 0) return isNarrow ? "above" : "left";
		if (column === last) return "right";
		return count > 1 && index === count - 1 ? "below" : "above";
	}

	function labelPlace(
		{ side, height: tall, label, above, below }: (typeof boxes)[number],
		x: number,
		y: number,
	): Omit<PlacedNode["label"], "lines"> {
		const middle = y + tall / 2 - (label - lineHeight) / 2;
		const inner = isNarrow
			? ({ x, anchor: "start" } as const)
			: ({ x: x + nodeWidth / 2, anchor: "middle" } as const);
		switch (side) {
			case "left":
				return { x: x - labelGap, y: middle, anchor: "end" };
			case "right":
				return { x: x + nodeWidth + labelGap, y: middle, anchor: "start" };
			case "above":
				return { ...inner, y: y - above + lineHeight / 2 };
			case "below":
				return { ...inner, y: y + tall + below - label + lineHeight / 2 };
		}
	}
}

/** Returns each link with the px from the top of its two nodes to its ends. The ends keep the order of the far nodes. */
function linkEnds(
	{ links }: Flow,
	orderOf: ReadonlyMap<string, number>,
	scale: number,
): { link: FlowLink; leaves: number; enters: number }[] {
	const before = (link: FlowLink, near: "from" | "to", far: "from" | "to") =>
		links
			.filter(
				(other) =>
					other[near] === link[near] &&
					(orderOf.get(other[far]) ?? 0) < (orderOf.get(link[far]) ?? 0),
			)
			.reduce((sum, { value }) => sum + value, 0) * scale;
	return links.map((link) => ({
		link,
		leaves: before(link, "from", "to"),
		enters: before(link, "to", "from"),
	}));
}

/**
 * Returns the tops of the nodes of one column. Each node takes its wanted
 * `top`, and nodes closer than their `room` move apart, the smaller amount
 * further. `room` counts from the top of the node before.
 */
export function stackTops(
	nodes: readonly {
		readonly top: number;
		readonly weight: number;
		readonly room: number;
	}[],
): number[] {
	let offset = 0;
	const offsets = nodes.map(({ room }) => {
		offset += room;
		return offset;
	});
	const groups: { top: number; weight: number; count: number }[] = [];
	for (const [index, { top, weight }] of nodes.entries()) {
		let group = { top: top - offsets[index], weight, count: 1 };
		let previous = groups.at(-1);
		while (previous !== undefined && previous.top >= group.top) {
			const sum = previous.weight + group.weight;
			group = {
				top: (previous.top * previous.weight + group.top * group.weight) / sum,
				weight: sum,
				count: previous.count + group.count,
			};
			groups.pop();
			previous = groups.at(-1);
		}
		groups.push(group);
	}
	return groups
		.flatMap(({ top, count }) => Array.from({ length: count }, () => top))
		.map((top, index) => top + offsets[index]);
}

/**
 * Returns the column of each node by its key. A node sits one past the furthest
 * node before it. A source moves right until it sits just before its target, so
 * a late source, such as other income, never starts at the left edge.
 */
export function flowColumns({ nodes, links }: Flow): Map<string, number> {
	const columns = new Map(nodes.map(({ key }) => [key, 0]));
	const at = (key: string) => columns.get(key) ?? 0;
	const ends = new Set(
		nodes
			.filter(({ key }) => links.every(({ from }) => from !== key))
			.map(({ key }) => key),
	);
	const pushRight = () => {
		// A path holds fewer links than the flow has nodes, so this many passes settle every column.
		for (const _ of nodes) {
			for (const { from, to } of links) {
				columns.set(to, Math.max(at(to), at(from) + 1));
			}
		}
	};
	pushRight();
	for (const _ of nodes) {
		for (const { key } of nodes) {
			const targets = links
				.filter(({ from }) => from === key)
				.map(({ to }) => to);
			if (targets.length === 0) continue;
			// An end moves right with its source, so it holds the source back only when nothing else does.
			const holding = targets.filter((to) => !ends.has(to));
			columns.set(
				key,
				Math.max(
					at(key),
					Math.min(...(holding.length > 0 ? holding : targets).map(at)) - 1,
				),
			);
		}
	}
	pushRight();
	return columns;
}

/** Splits a name into lines of at most `width` characters. A longer word keeps a line of its own. */
export function wrapName(name: string, width: number): string[] {
	const lines: string[] = [];
	for (const word of name.split(" ")) {
		const last = lines[lines.length - 1];
		if (last !== undefined && `${last} ${word}`.length <= width) {
			lines[lines.length - 1] = `${last} ${word}`;
		} else {
			lines.push(word);
		}
	}
	return lines;
}
