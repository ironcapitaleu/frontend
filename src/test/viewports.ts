/**
 * The widths of DESIGN.md §8: a phone at 390 px and a desktop at 1280 px,
 * plus a narrow phone at 360 px.
 */
export const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	narrowPhone: {
		name: "Narrow phone",
		styles: { width: "360px", height: "780px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;
