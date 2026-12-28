/** Returns the width of the comma of `count`, such as `6,140`, over the width of its first digit. */
export function commaToDigitWidth(count: HTMLElement): number {
	const text = count.firstChild as Text;
	const widthAt = (index: number) => {
		const range = document.createRange();
		range.setStart(text, index);
		range.setEnd(text, index + 1);
		return range.getBoundingClientRect().width;
	};
	return widthAt(text.data.indexOf(",")) / widthAt(0);
}
