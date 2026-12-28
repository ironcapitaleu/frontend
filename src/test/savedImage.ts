import { userEvent, waitFor, within } from "storybook/test";

/** What a picture shows. */
interface Picture {
	title?: string;
	source?: string;
	note?: string;
	text: string;
	hasBand: boolean;
}

/** Presses "Save as image" on the card `name` and returns the saved file. The result holds the name, the type, and the pixel width of the file, and the title, the source, the note on calculated values, all text of the picture, and whether a band marks a period. */
export async function savedImage(canvasElement: HTMLElement, name: RegExp) {
	const saved: Blob[] = [];
	const names: string[] = [];
	const pictures: Picture[] = [];
	const drawing = new MutationObserver(() => {
		const picture = document.querySelector('[data-slot="chart-image"]');
		if (picture === null) return;
		const textOf = (text: RegExp) =>
			within(picture as HTMLElement).queryByText(text)?.textContent;
		pictures.push({
			title: textOf(/ · /),
			source: textOf(/^Source:/),
			note: textOf(/^Arkadic calculated/),
			text: picture.textContent,
			hasBand: picture.querySelector('[data-part="pinned"]') !== null,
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
