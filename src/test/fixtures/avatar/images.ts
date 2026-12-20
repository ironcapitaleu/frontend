/**
 * Builds a 128 px portrait as an inline SVG data URL: a head and shoulders on
 * a flat background. Stories use these instead of remote images, so they load
 * without the network.
 */
function portrait(background: string, figure: string): string {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="${background}"/><circle cx="64" cy="50" r="24" fill="${figure}"/><ellipse cx="64" cy="124" rx="44" ry="36" fill="${figure}"/></svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Four distinct portraits for avatar stories. */
export const AVATAR_IMAGES = {
	first: portrait("#9ca3af", "#e5e7eb"),
	second: portrait("#6b7280", "#d1d5db"),
	third: portrait("#4b5563", "#f3f4f6"),
	fourth: portrait("#374151", "#9ca3af"),
} as const;
