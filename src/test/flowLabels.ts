/** Returns the pairs of node labels of a `FlowChart` that overlap, by their text. */
export function overlappingLabels(container: HTMLElement): string[] {
	const labels = [...container.querySelectorAll("[data-flow-item] text")];
	const boxes = labels.map((label) => label.getBoundingClientRect());
	return boxes.flatMap((a, i) =>
		boxes
			.slice(i + 1)
			.flatMap((b, j) =>
				a.left < b.right &&
				b.left < a.right &&
				a.top < b.bottom - 1 &&
				b.top < a.bottom - 1
					? [`${labels[i].textContent} / ${labels[i + 1 + j].textContent}`]
					: [],
			),
	);
}

/** Returns the node labels of a `FlowChart` that run past the left or right edge of its plot, by their text. */
export function clippedLabels(container: HTMLElement): string[] {
	return [...container.querySelectorAll("[data-flow-item] text")]
		.filter((label) => {
			const plot = label.closest("svg")?.getBoundingClientRect();
			const { left, right } = label.getBoundingClientRect();
			return plot !== undefined && (left < plot.left || right > plot.right);
		})
		.map((label) => label.textContent ?? "");
}
