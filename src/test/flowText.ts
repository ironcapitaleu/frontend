import type { Flow } from "../components/company/flow";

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
