import type { Flow } from "../components/company/flow";
import { flowColumns } from "../components/company/flowLayout";

/** The links of a flow as `from → to: value`, by the names of their nodes. */
export function writtenLinks({ nodes, links }: Flow): string[] {
	const names = new Map(nodes.map(({ key, name }) => [key, name]));
	return links.map(
		({ from, to, value }) =>
			`${names.get(from)} → ${names.get(to)}: ${Math.round(value * 100) / 100}`,
	);
}

/** The nodes between two links whose inflow differs from their outflow by more than a rounding error. */
export function unbalancedNodes({ nodes, links }: Flow): string[] {
	const sum = (values: Flow["links"]) =>
		values.reduce((all, { value }) => all + value, 0);
	return nodes.flatMap(({ key, name }) => {
		const inflow = links.filter(({ to }) => to === key);
		const outflow = links.filter(({ from }) => from === key);
		const isBetween = inflow.length > 0 && outflow.length > 0;
		return isBetween &&
			Math.abs(sum(inflow) - sum(outflow)) > sum(inflow) * 1e-9
			? [name]
			: [];
	});
}

/** The pairs of links between the same two columns whose ends sit in opposite orders, so their bands cross. */
export function crossingLinks(flow: Flow): string[] {
	const columns = flowColumns(flow);
	const names = writtenLinks(flow);
	const placed = flow.links.map(({ from, to }, index) => ({
		name: names[index],
		span: `${columns.get(from)}-${columns.get(to)}`,
		from: flow.nodes.findIndex(({ key }) => key === from),
		to: flow.nodes.findIndex(({ key }) => key === to),
	}));
	return placed.flatMap((one, index) =>
		placed
			.slice(index + 1)
			.filter(
				(other) =>
					other.span === one.span &&
					(one.from - other.from) * (one.to - other.to) < 0,
			)
			.map((other) => `${one.name} × ${other.name}`),
	);
}
