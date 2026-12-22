import { describe, expect, it } from "vitest";

import { buildFlow, type FlowLink } from "./flow";
import {
	type FlowFrame,
	flowColumns,
	layoutFlow,
	stackTops,
	wrapName,
} from "./flowLayout";

function node(key: string, name = key) {
	return { key, name, color: "var(--chart-1)" };
}

function link(from: string, to: string, value: number): FlowLink {
	return { from, to, value, color: "var(--chart-1)" };
}

const frame: FlowFrame = {
	width: 900,
	sides: { left: 144, right: 136 },
	nodeWidth: 10,
	wholeHeight: 200,
	minHeight: 300,
	minGap: 28,
	minMark: 3,
	labelWidth: 20,
	lineHeight: 15,
	labelGap: 8,
};

/** Two segments that reach the net income, with other income beside the operating income. */
const flow = buildFlow(
	[
		node("cloud"),
		node("ads"),
		node("revenue"),
		node("other"),
		node("income"),
		node("costs"),
		node("net"),
		node("tax"),
	],
	[
		link("cloud", "revenue", 60),
		link("ads", "revenue", 40),
		link("revenue", "income", 30),
		link("revenue", "costs", 70),
		link("income", "tax", 6),
		link("income", "net", 24),
		link("other", "net", 0.1),
	],
);

/** Returns where the label of each node sits: beside, above, or below its node. */
function labelSides(over: Partial<FlowFrame> = {}): Record<string, string> {
	const { nodes } = layoutFlow(flow, 100, { ...frame, ...over });
	return Object.fromEntries(
		nodes.map(({ key, x, y, label }) => [
			key,
			label.x < x
				? "left"
				: label.x > x + frame.nodeWidth
					? "right"
					: label.y < y
						? "above"
						: "below",
		]),
	);
}

describe("layoutFlow", () => {
	it("should put the labels beside the outer columns and above or below the inner nodes when the frame has room", () => {
		const expectedResult = {
			cloud: "left",
			ads: "left",
			revenue: "above",
			other: "above",
			income: "above",
			costs: "below",
			net: "right",
			tax: "right",
		};

		const result = labelSides();

		expect(result).toEqual(expectedResult);
	});

	it("should put the labels of the sources above their nodes when the frame has no room on the left", () => {
		const expectedResult = { cloud: "above", ads: "above" };

		const result = labelSides({ sides: { left: 0, right: 80 } });

		expect(result).toMatchObject(expectedResult);
	});

	it("should keep every node and label inside the plot when the flow is taller than the least height", () => {
		const { height, nodes } = layoutFlow(flow, 100, { ...frame, minHeight: 0 });
		const expectedResult = true;

		const result = nodes.every(
			({ y, height: tall, label }) =>
				Math.min(y, label.y) >= 0 &&
				Math.max(y + tall, label.y + label.lines.length * 15) <= height,
		);

		expect(result).toBe(expectedResult);
	});

	it("should stack the links along the node they enter when several links enter it", () => {
		const { nodes, links } = layoutFlow(flow, 100, frame);
		const top = nodes.find(({ key }) => key === "revenue")?.y ?? Number.NaN;
		const expectedResult = [60, 160];

		const result = links
			.filter(({ to }) => to === "revenue")
			.map(({ toY }) => Math.round(toY - top));

		expect(result).toEqual(expectedResult);
	});

	it("should fit a node larger than the whole into the full height when a loss is above the profit", () => {
		const expectedResult = frame.wholeHeight;

		const result = layoutFlow(
			buildFlow(
				[node("profit"), node("loss"), node("costs")],
				[link("profit", "costs", 10), link("loss", "costs", 490)],
			),
			10,
			frame,
		).nodes.find(({ key }) => key === "costs")?.height;

		expect(result).toBe(expectedResult);
	});

	it("should keep the revenue at the height of its segments when a net loss sits below it", () => {
		const heights = (loss: number) => {
			const { nodes } = layoutFlow(
				buildFlow(
					[node("cloud"), node("revenue"), node("costs"), node("loss")],
					[
						link("cloud", "revenue", 100),
						link("revenue", "costs", 100),
						link("loss", "costs", loss),
					],
				),
				100,
				frame,
			);
			const top = (key: string) =>
				nodes.find((one) => one.key === key)?.y ?? Number.NaN;
			return top("revenue") - top("cloud");
		};
		const expectedResult = heights(0);

		const result = heights(80);

		expect(result).toBeCloseTo(expectedResult, 1);
	});

	it.each([
		["a link is too thin to see", flow, true],
		[
			"each amount shows",
			buildFlow([node("a"), node("b")], [link("a", "b", 100)]),
			false,
		],
	])("should say whether a mark is raised when %s", (_, drawn, expected) => {
		const expectedResult = expected;

		const result = layoutFlow(drawn, 100, frame).isRaised;

		expect(result).toBe(expectedResult);
	});
});

describe("stackTops", () => {
	it("should keep the wanted tops when the nodes leave each other room", () => {
		const expectedResult = [0, 50];

		const result = stackTops([
			{ top: 0, weight: 1, room: 0 },
			{ top: 50, weight: 1, room: 40 },
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should move the smaller node further when two nodes are too close", () => {
		const expectedResult = [-10, 30];

		const result = stackTops([
			{ top: 0, weight: 3, room: 0 },
			{ top: 0, weight: 1, room: 40 },
		]);

		expect(result).toEqual(expectedResult);
	});
});

describe("flowColumns", () => {
	it("should place a node one past the furthest node before it when paths of two lengths reach it", () => {
		const skipping = buildFlow(
			[node("a"), node("b"), node("c")],
			[link("a", "c", 1), link("a", "b", 1), link("b", "c", 1)],
		);
		const expectedResult = { a: 0, b: 1, c: 2 };

		const result = Object.fromEntries(flowColumns(skipping));

		expect(result).toEqual(expectedResult);
	});

	it("should place a late source just before its target when the target sits in the last column", () => {
		const expectedResult = 2;

		const result = flowColumns(flow).get("other");

		expect(result).toBe(expectedResult);
	});

	it("should place a source of a source and its other end by the longer path when a loss pays for costs", () => {
		const loss = buildFlow(
			[
				node("cloud"),
				node("revenue"),
				node("profit"),
				node("costs"),
				node("loss"),
				node("tax"),
				node("netLoss"),
			],
			[
				link("cloud", "revenue", 100),
				link("revenue", "profit", 100),
				link("profit", "costs", 100),
				link("loss", "costs", 15),
				link("netLoss", "loss", 15),
				link("netLoss", "tax", 2),
			],
		);
		const expectedResult = { costs: 3, loss: 2, netLoss: 1, tax: 2 };

		const result = Object.fromEntries(flowColumns(loss));

		expect(result).toMatchObject(expectedResult);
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
