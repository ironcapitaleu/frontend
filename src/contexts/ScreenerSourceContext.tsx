import { createContext, type ReactNode, useContext } from "react";

import { fileScreenerSource } from "../lib/screener/fileScreenerSource";
import type { ScreenerSource } from "../lib/screener/source";

const ScreenerSourceContext = createContext<ScreenerSource | undefined>(
	undefined,
);

/**
 * The default source, which reads `screener.json` of the gold files that the
 * site serves. The module creates it once, so the identity of the source
 * stays the same across renders.
 */
const defaultSource = fileScreenerSource();

/**
 * Gives its subtree one {@link ScreenerSource}. `useScreenerSnapshot` reads
 * the screener data through it.
 *
 * A test passes a named fake through the `source` prop, so no test needs
 * `vi.mock`. Without the prop, the provider uses the file adapter. Pass the
 * same source object on every render: `useScreenerSnapshot` ties each load to
 * the source instance, so a new instance starts the load again.
 */
export function ScreenerSourceProvider({
	children,
	source = defaultSource,
}: {
	children: ReactNode;
	source?: ScreenerSource;
}) {
	return (
		<ScreenerSourceContext.Provider value={source}>
			{children}
		</ScreenerSourceContext.Provider>
	);
}

/**
 * Returns the source of the nearest {@link ScreenerSourceProvider}.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function useScreenerSource(): ScreenerSource {
	const source = useContext(ScreenerSourceContext);
	if (source === undefined) {
		throw new Error(
			"useScreenerSource must be used within a ScreenerSourceProvider",
		);
	}
	return source;
}
