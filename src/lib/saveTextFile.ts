import { saveFile } from "./saveFile";

/** Saves `parts` as the text file `name` through the download of the browser. */
export function saveTextFile(
	name: string,
	parts: string[],
	type = "text/plain;charset=utf-8",
): void {
	saveFile(name, new Blob(parts, { type }));
}
