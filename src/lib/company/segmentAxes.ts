import type { SegmentAxis, SegmentsHistory } from "./companyFile";

/** An axis of the switch of Segments: every axis but `subsegment`. */
export type SwitchAxis = Exclude<SegmentAxis, "subsegment">;

/**
 * The axes in the order of the switch: business first, the default. The
 * `subsegment` axis has no place in the switch: a subsegment is a part of one
 * business segment, and the page never shows it next to the segments.
 */
const AXES: readonly SwitchAxis[] = ["business", "geographic", "product"];

/** Returns the axes on which the company reports a segment, business first. */
export function segmentAxes(history: SegmentsHistory): SwitchAxis[] {
	return AXES.filter((axis) =>
		history.segments.some((segment) => segment.axis === axis),
	);
}
