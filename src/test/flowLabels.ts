/** Returns the pairs of node labels of a `FlowChart` that overlap, by their text. */
export function overlappingLabels(canvasElement: HTMLElement): string[] {
	const labels = [...canvasElement.querySelectorAll("[data-flow-item] text")];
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
