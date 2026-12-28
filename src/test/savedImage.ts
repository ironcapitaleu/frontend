import { userEvent, waitFor, within } from "storybook/test";

/** What a picture shows. */
interface Picture {
	title?: string;
	source?: string;
	/** The line that says that we calculated values. */
	note?: string;
	/** The text of the legend. A legend that states the latest values holds their figures. */
	legend?: string;
	text: string;
	/** Whether a band marks a period. */
	hasBand: boolean;
	/** The table rows that write figures without a bar beside them. */
	rowsWithoutBar: number;
	/** Each bar of the balance sheet cards 2.3 and 2.4, with the place of its zero line, in CSS pixels. A bridge gives none. */
	bars: { width: number; right: number; zero: number }[];
	/** `true` when a mark fades in or moves, so the image can catch it unseen. */
	isAnimated: boolean;
}

/** Presses "Save as image" on the card `name`. Returns the name, the type, and the pixel width of the saved file, and what its picture shows. */
export async function savedImage(canvasElement: HTMLElement, name: RegExp) {
	const saved: Blob[] = [];
	const names: string[] = [];
	const pictures: Picture[] = [];
	const drawing = new MutationObserver(() => {
		const picture = document.querySelector('[data-slot="chart-image"]');
		if (picture === null) return;
		const textOf = (text: RegExp) =>
			within(picture as HTMLElement).queryAllByText(text)[0]?.textContent;
		pictures.push({
			title: textOf(/ · /),
			source: textOf(/^Source:/),
			note: textOf(/^Arkadic calculated/),
			legend: picture.querySelector('[data-slot="series-legend"]')?.textContent,
			text: picture.textContent,
			hasBand: picture.querySelector('[data-part="pinned"]') !== null,
			rowsWithoutBar: [...picture.querySelectorAll("tr")].filter(
				(row) => row.querySelector('[data-part="side-by-side"]') === null,
			).length,
			bars: [
				...picture.querySelectorAll(
					'[data-part="side-by-side"], [data-part="change"]',
				),
			].map((bar) => {
				const { width, right } = bar.getBoundingClientRect();
				const zeroLine = bar.previousElementSibling?.getBoundingClientRect();
				return { width, right, zero: zeroLine?.left ?? Number.NaN };
			}),
			isAnimated: [...picture.querySelectorAll("*")].some(
				(mark) => getComputedStyle(mark).animationName !== "none",
			),
		});
	});
	drawing.observe(document.body, { childList: true, subtree: true });
	const createObjectUrl = URL.createObjectURL;
	URL.createObjectURL = (file) => {
		if (file instanceof Blob) saved.push(file);
		return createObjectUrl(file);
	};
	const noteDownload = (event: MouseEvent) => {
		if (event.target instanceof HTMLAnchorElement && event.target.download) {
			event.preventDefault();
			names.push(event.target.download);
		}
	};
	document.addEventListener("click", noteDownload);
	try {
		const card = within(canvasElement).getByRole("region", { name });
		await userEvent.click(
			within(card).getByRole("button", { name: "Save as image" }),
		);
		await waitFor(
			() => {
				if (names.length === 0) throw new Error("No file yet");
			},
			{ timeout: 10_000 },
		);
	} finally {
		drawing.disconnect();
		document.removeEventListener("click", noteDownload);
		URL.createObjectURL = createObjectUrl;
	}
	const image = saved[saved.length - 1];
	const { width } = await createImageBitmap(image);
	return { name: names[0], type: image.type, width, ...pictures.at(-1) };
}
