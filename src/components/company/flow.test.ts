import { describe, expect, it } from "vitest";

import {
	buildFlow,
	fitLabels,
	type FlowLink,
	flowColumns,
	flowItems,
	flowRows,
	flowScale,
	wrapName,
} from "./flow";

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

describe("flowColumns", () => {
	it("should place a node one past the furthest node before it when paths of two lengths reach it", () => {
		const skipping = buildFlow(
			[node("a", "A"), node("b", "B"), node("c", "C")],
			[link("a", "c", 1), link("a", "b", 1), link("b", "c", 1)],
		);
		const expectedResult = [
			["a", 0],
			["b", 1],
			["c", 2],
		];

		const result = [...flowColumns(skipping)];

		expect(result).toEqual(expectedResult);
	});
});

describe("flowScale", () => {
	it("should take the scale of the column with the least room when columns hold different numbers of nodes", () => {
		const expectedResult = 1.9;

		const result = flowScale(flow, 200, 10);

		expect(result).toBe(expectedResult);
	});
});

describe("fitLabels", () => {
	it("should keep the least size when every label fits", () => {
		const least = { height: 400, gap: 34, margin: 16 };
		const expectedResult = least;

		const result = fitLabels(flow, least, 20, 15);

		expect(result).toEqual(expectedResult);
	});

	it("should grow the gap, the margin, and the height when a name wraps to many lines", () => {
		const least = { height: 100, gap: 34, margin: 16 };
		const long = buildFlow(
			[node("a", "One two three"), node("b", "B"), node("c", "C")],
			[link("a", "c", 1), link("b", "c", 1)],
		);
		const expectedResult = { height: 174, gap: 64, margin: 30 };

		const result = fitLabels(long, least, 5, 15);

		expect(result).toEqual(expectedResult);
	});
});

describe("wrapName", () => {
	it("should break between words when a name is longer than the width", () => {
		const expectedResult = ["Productivity and", "Business", "Processes"];

		const result = wrapName("Productivity and Business Processes", 16);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a word whole when the word alone is longer than the width", () => {
		const expectedResult = ["Infrastructure", "and more"];

		const result = wrapName("Infrastructure and more", 8);

		expect(result).toEqual(expectedResult);
	});
});
