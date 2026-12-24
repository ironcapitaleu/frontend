/**
 * Saves `parts` as the text file `name` through the download of the browser.
 * `type` is the media type of the file.
 */
export function saveTextFile(
	name: string,
	parts: string[],
	type = "text/plain;charset=utf-8",
): void {
	const url = URL.createObjectURL(new Blob(parts, { type }));
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 0);
}
