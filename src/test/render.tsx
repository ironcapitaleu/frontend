import { render as rtlRender } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { MemoryRouter } from "react-router";

import { AuthProvider } from "../contexts/AuthContext";
import { CompanyGatewayProvider } from "../contexts/CompanyGatewayContext";
import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { ScreenerSourceProvider } from "../contexts/ScreenerSourceContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import type { AuthGateway } from "../lib/auth/gateway";
import type { CompanyGateway } from "../lib/company/gateway";
import type {
	CompanyListSource,
	CompanySource,
	StatementLayoutSource,
} from "../lib/company/source";
import type { ScreenerSource } from "../lib/screener/source";
import { alwaysUnauthenticatedAuth } from "./fixtures/auth/always-unauthenticated";
import { alwaysFoundCompanyGateway } from "./fixtures/companies/always-found";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
	alwaysLoadedStatementLayoutSource,
} from "./fixtures/company/always-loaded";
import { alwaysLoadedScreenerSource } from "./fixtures/screener/always-loaded";

interface RenderOptions {
	/** The auth world to arrange; defaults to signed-out. */
	gateway?: AuthGateway;
	/** The company data world to arrange; defaults to a gateway that finds every company. */
	companyGateway?: CompanyGateway;
	/** The company files to arrange; defaults to a source that serves the six gold fixtures. */
	companySource?: CompanySource;
	/** The list of companies to arrange; defaults to a source that lists the six gold fixtures. */
	companyListSource?: CompanyListSource;
	/** The statement rows to arrange. Defaults to a source that serves the gold layouts. */
	statementLayoutSource?: StatementLayoutSource;
	/** The screener data to arrange. Defaults to a source that serves the six gold fixtures. */
	screenerSource?: ScreenerSource;
	/** Initial router history entries; defaults to the home route. */
	initialEntries?: (string | { pathname: string; state: unknown })[];
}

/**
 * Renders `ui` inside the app's real provider tree — `ThemeProvider`,
 * `AuthProvider` (with an injected {@link AuthGateway}),
 * `CompanyGatewayProvider` (with an injected {@link CompanyGateway}),
 * `CompanySourceProvider` (with an injected {@link CompanySource},
 * {@link CompanyListSource}, and {@link StatementLayoutSource}),
 * `ScreenerSourceProvider` (with an injected {@link ScreenerSource}) and a
 * `MemoryRouter` — so unit and integration tests exercise theme, auth, company
 * data, screener data and routing exactly as production does.
 *
 * Pass `gateway` to arrange the auth world, `companyGateway` to arrange the
 * sample company data, `companySource` to arrange the company files,
 * `companyListSource` to arrange the list of companies,
 * `statementLayoutSource` to arrange the statement rows,
 * `screenerSource` to arrange the screener data, and `initialEntries` to place
 * the router on the route under test. Re-exports everything from
 * `@testing-library/react`, so a test imports `render`, `screen`, etc. from here.
 */
export function render(
	ui: ReactElement,
	{
		gateway = alwaysUnauthenticatedAuth(),
		companyGateway = alwaysFoundCompanyGateway(),
		companySource = alwaysLoadedCompanySource(),
		companyListSource = alwaysLoadedCompanyListSource(),
		statementLayoutSource = alwaysLoadedStatementLayoutSource(),
		screenerSource = alwaysLoadedScreenerSource(),
		initialEntries = ["/"],
	}: RenderOptions = {},
) {
	return rtlRender(ui, {
		wrapper: ({ children }) => (
			<AppProviders
				gateway={gateway}
				companyGateway={companyGateway}
				companySource={companySource}
				companyListSource={companyListSource}
				statementLayoutSource={statementLayoutSource}
				screenerSource={screenerSource}
				initialEntries={initialEntries}
			>
				{children}
			</AppProviders>
		),
	});
}

interface AppProvidersProps extends Required<RenderOptions> {
	children: ReactNode;
}

function AppProviders({
	gateway,
	companyGateway,
	companySource,
	companyListSource,
	statementLayoutSource,
	screenerSource,
	initialEntries,
	children,
}: AppProvidersProps) {
	return (
		<ThemeProvider>
			<AuthProvider gateway={gateway}>
				<CompanyGatewayProvider gateway={companyGateway}>
					<CompanySourceProvider
						source={companySource}
						list={companyListSource}
						layouts={statementLayoutSource}
					>
						<ScreenerSourceProvider source={screenerSource}>
							<MemoryRouter initialEntries={initialEntries}>
								{children}
							</MemoryRouter>
						</ScreenerSourceProvider>
					</CompanySourceProvider>
				</CompanyGatewayProvider>
			</AuthProvider>
		</ThemeProvider>
	);
}

export * from "@testing-library/react";
