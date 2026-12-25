/** One part of the apex mark: its role in motion and its outline. */
export interface ApexPart {
	/** The class that motion targets. */
	readonly className: string;
	/** The SVG path of the part, in the coordinates of {@link APEX_VIEW_BOX}. */
	readonly d: string;
}

/** The roof and the three pillars. The middle pillar is pointed. */
export const APEX_UPPER_PARTS: readonly ApexPart[] = [
	{
		className: "apex-roof",
		d: "M68 6 L121.7 94 H112.2 L68 21.5 L23.8 94 H14.3 Z",
	},
	{
		className: "apex-pillar apex-p1",
		d: "M45.75 70.25 L54.25 56.3 V94 H45.75 Z",
	},
	{
		className: "apex-pillar apex-p2",
		d: "M63.75 40.8 L68 33.8 L72.25 40.8 V94 H63.75 Z",
	},
	{
		className: "apex-pillar apex-p3",
		d: "M81.75 56.3 L90.25 70.25 V94 H81.75 Z",
	},
];

/** The two steps. Their ends are cut parallel to the roof. */
export const APEX_STEP_PARTS: readonly ApexPart[] = [
	{
		className: "apex-step apex-s1",
		d: "M10.36 100.5 H125.64 L130.53 108.5 H5.48 Z",
	},
	{
		className: "apex-step apex-s2",
		d: "M1.51 115 H134.49 L139.37 123 H-3.37 Z",
	},
];

/** The size of the name beside the mark, relative to the width of the mark. */
export const INLINE_NAME_SCALE = 0.62;

/** The gap between the mark and the name beside it, relative to the width of the mark. */
export const INLINE_GAP_SCALE = 0.3;

/** The view box of the mark with its steps. */
export const APEX_VIEW_BOX = { x: -5, y: 2, width: 146, height: 124 } as const;

/** The view box of the mark without its steps, for the mark over the name. */
export const APEX_UPPER_VIEW_BOX = {
	x: 10,
	y: 2,
	width: 116,
	height: 96,
} as const;
