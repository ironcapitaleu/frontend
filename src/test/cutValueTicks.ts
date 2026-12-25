import { waitFor } from "storybook/test";

/** Returns the ticks of the value axis that start left of the chart, so their first characters do not show. */
export async function cutValueTicks(
	canvasElement: HTMLElement,
): Promise<string[]> {
	const ticks = await waitFor(() => {
		const drawn = [
			...canvasElement.querySelectorAll(".recharts-yAxis-tick-labels text"),
		];
		if (drawn.length === 0) throw new Error("No value tick has drawn yet");
		return drawn;
	});
	return ticks
		.filter((tick) => {
			const chart = tick.closest("svg")?.getBoundingClientRect().left ?? 0;
			return tick.getBoundingClientRect().left < chart;
		})
		.map((tick) => tick.textContent ?? "");
}
