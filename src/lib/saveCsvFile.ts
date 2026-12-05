/**
 * Saves `text` as the CSV file `name` through the download of the browser.
 * The file starts with a UTF-8 byte order mark, so Excel reads it as UTF-8.
 */
export function saveCsvFile(name: string, text: string): void {
	const url = URL.createObjectURL(
		new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
	);
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 0);
}
