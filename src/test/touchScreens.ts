import { emulateCoarsePointer } from "../../.storybook/utils/mediaRules";
import { VIEWPORTS } from "./viewports";

/** Story settings for a phone 390 px wide. */
export const ON_A_PHONE = {
	parameters: { viewport: { options: VIEWPORTS } },
	globals: { viewport: { value: "phone", isRotated: false } },
} as const;

/** Story settings for a touch screen wider than 768 px, such as a large phone in landscape. */
export const ON_A_WIDE_TOUCH_SCREEN = {
	parameters: { viewport: { options: VIEWPORTS } },
	globals: { viewport: { value: "desktop", isRotated: false } },
	beforeEach: emulateCoarsePointer,
} as const;

/** Reads the font size of an element in CSS pixels. */
export function fontSizeOf(element: Element): number {
	return Number.parseFloat(getComputedStyle(element).fontSize);
}
