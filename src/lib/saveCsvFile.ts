import { saveTextFile } from "./saveTextFile";

/**
 * Saves `text` as the CSV file `name` through the download of the browser.
 * The file starts with a UTF-8 byte order mark, so Excel reads it as UTF-8.
 */
export function saveCsvFile(name: string, text: string): void {
	saveTextFile(name, ["\uFEFF", text], "text/csv;charset=utf-8");
}
