import type { SegmentAxis } from "./companyFile";

/**
 * The word that names one entry of an axis, for the title of the page and the
 * title of its table, in the order of the title. `ENTRY_NOUN` in `segmentCards.ts`
 * does not fit here: it calls a region a segment too, so two tables get one title.
 * A part of a business segment has no word, because no title names it.
 */
export const AXIS_NOUNS: Readonly<
	Record<Exclude<SegmentAxis, "subsegment">, string>
> = {
	business: "Segment",
	geographic: "Region",
	product: "Product",
};
