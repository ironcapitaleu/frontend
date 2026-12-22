/** One node of a flow chart, such as a segment or total revenue. */
export interface FlowNode {
	/** A key that is unique in the flow. */
	readonly key: string;
	/** The name beside the node, such as `Total revenue`. */
	readonly name: string;
	/** The amount that passes through the node: the larger of its inflow and its outflow. */
	readonly value: number;
	/** The fill of the node, such as `var(--chart-1)`. */
	readonly color: string;
}

/** One link of a flow chart: an amount above zero that runs from one node to another. */
export interface FlowLink {
	/** The key of the node that the link leaves. */
	readonly from: string;
	/** The key of the node that the link enters. */
	readonly to: string;
	readonly value: number;
	readonly color: string;
}

/** The nodes and the links of a flow chart. */
export interface Flow {
	readonly nodes: readonly FlowNode[];
	readonly links: readonly FlowLink[];
}

/** One row of the table of a flow: a node, or one of several links that leave it. */
export interface FlowRow {
	readonly key: string;
	readonly name: string;
	readonly value: number;
	/** `true` for a link, which the table indents under its node. */
	readonly isLink: boolean;
}

/**
 * Builds a flow from its links. A link that is not above zero is left out, and
 * so is a node without a link. The nodes keep the order of `nodes`.
 */
export function buildFlow(
	nodes: readonly Omit<FlowNode, "value">[],
	links: readonly FlowLink[],
): Flow {
	const drawn = links.filter(({ value }) => value > 0);
	return {
		nodes: nodes.flatMap((node) => {
			const value = Math.max(
				sumOf(drawn.filter(({ to }) => to === node.key)),
				sumOf(drawn.filter(({ from }) => from === node.key)),
			);
			return value > 0 ? [{ ...node, value }] : [];
		}),
		links: drawn,
	};
}

/** One node or link that the reader reads on the chart. */
export interface FlowItem {
	/** The key of the node, or `from>to` for a link. It is unique in the flow. */
	readonly key: string;
	/** The name of the node, or both names of a link, such as `Services → Total revenue`. */
	readonly name: string;
	readonly value: number;
	readonly color: string;
	/** The keys of the items that touch this one: the links and far nodes of a node, or the two ends of a link. */
	readonly touches: readonly string[];
}

/** Returns the nodes and the links in the order that the keyboard reads them: each node, then the links that leave it. */
export function flowItems({ nodes, links }: Flow): FlowItem[] {
	const names = new Map(nodes.map(({ key, name }) => [key, name]));
	return nodes.flatMap((node) => [
		{
			...node,
			touches: links
				.filter(({ from, to }) => from === node.key || to === node.key)
				.flatMap(({ from, to }) => [
					`${from}>${to}`,
					from === node.key ? to : from,
				]),
		},
		...links
			.filter(({ from }) => from === node.key)
			.map(({ from, to, value, color }) => ({
				key: `${from}>${to}`,
				name: `${node.name} → ${names.get(to)}`,
				value,
				color,
				touches: [from, to],
			})),
	]);
}

/**
 * Returns the rows of the table of a flow: each node, and under a node that
 * several links leave, one row per link. A single link carries the whole
 * amount of its node, so it takes no row.
 */
export function flowRows({ nodes, links }: Flow): FlowRow[] {
	const names = new Map(nodes.map(({ key, name }) => [key, name]));
	return nodes.flatMap(({ key, name, value }) => {
		const leaving = links.filter(({ from }) => from === key);
		const node = { key, name, value, isLink: false };
		if (leaving.length < 2) return [node];
		return [
			node,
			...leaving.map((link) => ({
				key: `${key}>${link.to}`,
				name: `to ${names.get(link.to)}`,
				value: link.value,
				isLink: true,
			})),
		];
	});
}

/** Returns the column of each node by its key: `0` for a source, and one past the furthest node before it. */
export function flowColumns({ nodes, links }: Flow): Map<string, number> {
	const columns = new Map(nodes.map(({ key }) => [key, 0]));
	// A path holds fewer links than the flow has nodes, so this many passes settle every column.
	for (let pass = 1; pass < nodes.length; pass += 1) {
		for (const { from, to } of links) {
			columns.set(
				to,
				Math.max(columns.get(to) ?? 0, (columns.get(from) ?? 0) + 1),
			);
		}
	}
	return columns;
}

/**
 * Returns the px that one unit of value draws in a plot `height` px tall with
 * `gap` px between the nodes of a column. The fullest column sets it.
 */
export function flowScale(flow: Flow, height: number, gap: number): number {
	const columns = flowColumns(flow);
	const scales = [...new Set(columns.values())].map((column) => {
		const nodes = flow.nodes.filter(({ key }) => columns.get(key) === column);
		return (height - (nodes.length - 1) * gap) / sumOf(nodes);
	});
	return Math.min(...scales);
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

function sumOf(items: readonly { readonly value: number }[]): number {
	return items.reduce((total, { value }) => total + value, 0);
}
