import { describe, expect, it } from "vitest";

import { buildFlow, type FlowLink, flowItems, flowRows } from "./flow";

function node(key: string, name: string) {
	return { key, name, color: "var(--chart-1)" };
}

function link(from: string, to: string, value: number): FlowLink {
	return { from, to, value, color: "var(--chart-1)" };
}

/** Two segments that add up to 100 of revenue, which splits into costs and income. */
const flow = buildFlow(
	[
		node("cloud", "Cloud"),
		node("ads", "Ads"),
		node("revenue", "Total revenue"),
		node("income", "Operating income"),
		node("costs", "Costs"),
	],
	[
		link("cloud", "revenue", 60),
		link("ads", "revenue", 40),
		link("revenue", "income", 30),
		link("revenue", "costs", 70),
	],
);

describe("buildFlow", () => {
	it("should give each node the larger of its inflow and its outflow when the two differ", () => {
		const nodes = [node("a", "A"), node("b", "B"), node("c", "C")];
		const links = [link("a", "b", 10), link("b", "c", 4)];
		const expectedResult = [10, 10, 4];

		const result = buildFlow(nodes, links).nodes.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a link that is not above zero and a node without a link when a value is zero or negative", () => {
		const nodes = [
			node("a", "A"),
			node("b", "B"),
			node("c", "C"),
			node("d", "D"),
		];
		const links = [link("a", "b", 10), link("a", "c", 0), link("d", "b", -5)];
		const expectedResult = { nodes: ["a", "b"], links: 1 };

		const built = buildFlow(nodes, links);
		const result = {
			nodes: built.nodes.map(({ key }) => key),
			links: built.links.length,
		};

		expect(result).toEqual(expectedResult);
	});
});

describe("flowItems", () => {
	it("should list the links of a node after the node when the flow holds both", () => {
		const expectedResult = [
			"Cloud",
			"Cloud → Total revenue",
			"Ads",
			"Ads → Total revenue",
			"Total revenue",
			"Total revenue → Operating income",
			"Total revenue → Costs",
			"Operating income",
			"Costs",
		];

		const result = flowItems(flow).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should name the links and the far nodes when an item is a node", () => {
		const expectedResult = ["cloud>revenue", "revenue"];

		const result = flowItems(flow)[0].touches;

		expect(result).toEqual(expectedResult);
	});

	it("should name the two ends when an item is a link", () => {
		const expectedResult = ["cloud", "revenue"];

		const result = flowItems(flow)[1].touches;

		expect(result).toEqual(expectedResult);
	});
});

describe("flowRows", () => {
	it("should add one indented row per link when several links leave a node", () => {
		const expectedResult = [
			["Cloud", 60, false],
			["Ads", 40, false],
			["Total revenue", 100, false],
			["to Operating income", 30, true],
			["to Costs", 70, true],
			["Operating income", 30, false],
			["Costs", 70, false],
		];

		const result = flowRows(flow).map(({ name, value, isLink }) => [
			name,
			value,
			isLink,
		]);

		expect(result).toEqual(expectedResult);
	});
});
