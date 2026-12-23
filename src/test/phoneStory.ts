/** The parameters and globals of a story on a phone screen 390 px wide. */
export const ON_A_PHONE = {
	parameters: {
		viewport: {
			options: {
				phone: {
					name: "Phone",
					styles: { width: "390px", height: "844px" },
					type: "mobile",
				},
			},
		},
	},
	globals: { viewport: { value: "phone", isRotated: false } },
} as const;

/** Reads the font size of an element in CSS pixels. */
export function fontSizeOf(element: Element): number {
	return Number.parseFloat(getComputedStyle(element).fontSize);
}
