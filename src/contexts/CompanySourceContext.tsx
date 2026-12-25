import { createContext, type ReactNode, useContext } from "react";

import { fileCompanySource } from "../lib/company/fileCompanySource";
import type {
	CompanyListSource,
	CompanySource,
	StatementLayoutSource,
} from "../lib/company/source";

const CompanySourceContext = createContext<CompanySource | undefined>(
	undefined,
);

const CompanyListSourceContext = createContext<CompanyListSource | undefined>(
	undefined,
);

const StatementLayoutSourceContext = createContext<
	StatementLayoutSource | undefined
>(undefined);

/**
 * The default source, which reads the gold files that the site serves. The
 * module creates it once, so the page requests `companies.json` and
 * `layouts.json` once per page load, and the identity of the source stays the same across renders.
 */
const defaultSource = fileCompanySource();

/**
 * Gives its subtree one {@link CompanySource}, one
 * {@link CompanyListSource}, and one {@link StatementLayoutSource}. `useCompanyFile` reads the company file through
 * the source, and `useHasCompanyPage` asks it whether a company has a page.
 * `useCompanyList` reads the list of companies through the list source, and
 * `useStatementLayouts` reads the statement rows through the layout source.
 *
 * A test passes named fakes through the `source`, `list`, and `layouts` props, so no test
 * needs `vi.mock`. Without a prop, the provider uses the file adapter. Pass
 * the same objects on every render: the hooks tie each load to the instance,
 * so a new instance starts every load again.
 */
export function CompanySourceProvider({
	children,
	source = defaultSource,
	list = defaultSource,
	layouts = defaultSource,
}: {
	children: ReactNode;
	source?: CompanySource;
	list?: CompanyListSource;
	layouts?: StatementLayoutSource;
}) {
	return (
		<CompanySourceContext.Provider value={source}>
			<CompanyListSourceContext.Provider value={list}>
				<StatementLayoutSourceContext.Provider value={layouts}>
					{children}
				</StatementLayoutSourceContext.Provider>
			</CompanyListSourceContext.Provider>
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

/**
 * Returns the list source of the nearest {@link CompanySourceProvider}.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useCompanyListSource(): CompanyListSource {
	const list = useContext(CompanyListSourceContext);
	if (list === undefined) {
		throw new Error(
			"useCompanyListSource must be used within a CompanySourceProvider",
		);
	}
	return list;
}

/**
 * Returns the layout source of the nearest {@link CompanySourceProvider}.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useStatementLayoutSource(): StatementLayoutSource {
	const layouts = useContext(StatementLayoutSourceContext);
	if (layouts === undefined) {
		throw new Error(
			"useStatementLayoutSource must be used within a CompanySourceProvider",
		);
	}
	return layouts;
}
