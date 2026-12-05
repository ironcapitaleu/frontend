import { createContext, type ReactNode, useContext } from "react";

import { fileCompanySource } from "../lib/company/fileCompanySource";
import type { CompanySource } from "../lib/company/source";

const CompanySourceContext = createContext<CompanySource | undefined>(
	undefined,
);

/**
 * The default source, which reads the gold files that the site serves. The
 * module creates it once, so the page requests `companies.json` once per page
 * load, and the identity of the source stays the same across renders.
 */
const defaultSource = fileCompanySource();

/**
 * Gives its subtree one {@link CompanySource}. `useCompanyFile` reads the
 * company file through it, and `useHasCompanyPage` asks it whether a company
 * has a page.
 *
 * A test passes a named fake through the `source` prop, so no test needs
 * `vi.mock`. Without the prop, the provider uses the file adapter. Pass the
 * same source object on every render: `useCompanyFile` ties each load to the
 * source instance, so a new instance starts every load again.
 */
export function CompanySourceProvider({
	children,
	source = defaultSource,
}: {
	children: ReactNode;
	source?: CompanySource;
}) {
	return (
		<CompanySourceContext.Provider value={source}>
			{children}
		</CompanySourceContext.Provider>
	);
}

/**
 * Returns the source of the nearest {@link CompanySourceProvider}.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useCompanySource(): CompanySource {
	const source = useContext(CompanySourceContext);
	if (source === undefined) {
		throw new Error(
			"useCompanySource must be used within a CompanySourceProvider",
		);
	}
	return source;
}
