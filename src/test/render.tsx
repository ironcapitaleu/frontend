import { render as rtlRender } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { MemoryRouter } from "react-router";

import { ApiKeyGatewayProvider } from "../contexts/ApiKeyGatewayContext";
import { AppAccessGatewayProvider } from "../contexts/AppAccessGatewayContext";
import { AuthProvider } from "../contexts/AuthContext";
import { CompanyGatewayProvider } from "../contexts/CompanyGatewayContext";
import { CompanySourceProvider } from "../contexts/CompanySourceContext";
import { ScreenerSourceProvider } from "../contexts/ScreenerSourceContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import { UsageGatewayProvider } from "../contexts/UsageGatewayContext";
import type { ApiKeyGateway } from "../lib/apiKeys/gateway";
import type { AppAccessGateway } from "../lib/appAccess/gateway";
import type { AuthGateway } from "../lib/auth/gateway";
import type { CompanyGateway } from "../lib/company/gateway";
import type {
	CompanyListSource,
	CompanySource,
	StatementLayoutSource,
	ValueOriginSource,
} from "../lib/company/source";
import type { ScreenerSource } from "../lib/screener/source";
import type { UsageGateway } from "../lib/usage/gateway";
import { inMemoryApiKeys } from "./fixtures/apiKeys/in-memory";
import { alwaysOpenAppAccess } from "./fixtures/appAccess/always-open";
import { alwaysUnauthenticatedAuth } from "./fixtures/auth/always-unauthenticated";
import { alwaysFoundCompanyGateway } from "./fixtures/companies/always-found";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
	alwaysLoadedStatementLayoutSource,
	alwaysLoadedValueOriginSource,
} from "./fixtures/company/always-loaded";
import { alwaysLoadedScreenerSource } from "./fixtures/screener/always-loaded";
import { alwaysLoadedUsage } from "./fixtures/usage/always-loaded";

interface RenderOptions {
	/** The auth world to arrange; defaults to signed-out. */
	gateway?: AuthGateway;
	/** Whether the site has accounts. Defaults to `true`. */
	hasAccounts?: boolean;
	/** The API keys to arrange, or `null` for a site without API keys. Defaults to one active and one revoked key. */
	apiKeyGateway?: ApiKeyGateway | null;
	/** The API calls to arrange, or `null` for a site without them. Defaults to the calls of 30 days. */
	usageGateway?: UsageGateway | null;
	/** The access requests of other apps to arrange. Defaults to a request that waits for an answer. */
	appAccessGateway?: AppAccessGateway;
	/** The company data world to arrange; defaults to a gateway that finds every company. */
	companyGateway?: CompanyGateway;
	/** The company files to arrange; defaults to a source that serves the six gold fixtures. */
	companySource?: CompanySource;
	/** The list of companies to arrange, for the whole list and for the active companies. It defaults to a source that lists the six gold fixtures. */
	companyListSource?: CompanyListSource;
	/** The statement rows to arrange. Defaults to a source that serves the gold layouts. */
	statementLayoutSource?: StatementLayoutSource;
	/** The filed facts of values to arrange. Defaults to a source that serves the origins of the provenance fixture. */
	valueOriginSource?: ValueOriginSource;
	/** The screener data to arrange. Defaults to a source that serves the six gold fixtures. */
	screenerSource?: ScreenerSource;
	/** Initial router history entries; defaults to the home route. */
	initialEntries?: (string | { pathname: string; state: unknown })[];
}

/**
 * Renders `ui` inside the app's real provider tree — `ThemeProvider`,
 * `AuthProvider` (with an injected {@link AuthGateway}),
 * `ApiKeyGatewayProvider` (with an injected {@link ApiKeyGateway}),
 * `UsageGatewayProvider` (with an injected {@link UsageGateway}),
 * `AppAccessGatewayProvider` (with an injected {@link AppAccessGateway}),
 * `CompanyGatewayProvider` (with an injected {@link CompanyGateway}),
 * `CompanySourceProvider` (with an injected {@link CompanySource},
 * {@link CompanyListSource}, {@link StatementLayoutSource}, and
 * {@link ValueOriginSource}),
 * `ScreenerSourceProvider` (with an injected {@link ScreenerSource}) and a
 * `MemoryRouter` — so unit and integration tests exercise theme, auth, company
 * data, screener data and routing exactly as production does.
 *
 * Pass `gateway` and `hasAccounts` to arrange the auth world, `apiKeyGateway` to arrange the API keys,
 * `usageGateway` to arrange the API calls,
 * `appAccessGateway` to arrange the access requests of other apps, `companyGateway` to arrange the
 * sample company data, `companySource` to arrange the company files,
 * `companyListSource` to arrange the list of companies,
 * `statementLayoutSource` to arrange the statement rows, `valueOriginSource` to
 * arrange the filed facts of values,
 * `screenerSource` to arrange the screener data, and `initialEntries` to place
 * the router on the route under test. Re-exports everything from
 * `@testing-library/react`, so a test imports `render`, `screen`, etc. from here.
 */
export function render(
	ui: ReactElement,
	{
		gateway = alwaysUnauthenticatedAuth(),
		hasAccounts = true,
		apiKeyGateway = inMemoryApiKeys(),
		usageGateway = alwaysLoadedUsage(),
		appAccessGateway = alwaysOpenAppAccess(),
		companyGateway = alwaysFoundCompanyGateway(),
		companySource = alwaysLoadedCompanySource(),
		companyListSource = alwaysLoadedCompanyListSource(),
		statementLayoutSource = alwaysLoadedStatementLayoutSource(),
		valueOriginSource = alwaysLoadedValueOriginSource(),
		screenerSource = alwaysLoadedScreenerSource(),
		initialEntries = ["/"],
	}: RenderOptions = {},
) {
	return rtlRender(ui, {
		wrapper: ({ children }) => (
			<AppProviders
				gateway={gateway}
				hasAccounts={hasAccounts}
				apiKeyGateway={apiKeyGateway}
				usageGateway={usageGateway}
				appAccessGateway={appAccessGateway}
				companyGateway={companyGateway}
				companySource={companySource}
				companyListSource={companyListSource}
				statementLayoutSource={statementLayoutSource}
				valueOriginSource={valueOriginSource}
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
	hasAccounts,
	apiKeyGateway,
	usageGateway,
	appAccessGateway,
	companyGateway,
	companySource,
	companyListSource,
	statementLayoutSource,
	valueOriginSource,
	screenerSource,
	initialEntries,
	children,
}: AppProvidersProps) {
	return (
		<ThemeProvider>
			<AuthProvider gateway={gateway} hasAccounts={hasAccounts}>
				<ApiKeyGatewayProvider gateway={apiKeyGateway}>
					<UsageGatewayProvider gateway={usageGateway}>
						<CompanyGatewayProvider gateway={companyGateway}>
							<CompanySourceProvider
								source={companySource}
								list={companyListSource}
								listed={companyListSource}
								layouts={statementLayoutSource}
								origins={valueOriginSource}
							>
								<ScreenerSourceProvider source={screenerSource}>
									<MemoryRouter initialEntries={initialEntries}>
										<AppAccessGatewayProvider gateway={appAccessGateway}>
											{children}
										</AppAccessGatewayProvider>
									</MemoryRouter>
								</ScreenerSourceProvider>
							</CompanySourceProvider>
						</CompanyGatewayProvider>
					</UsageGatewayProvider>
				</ApiKeyGatewayProvider>
			</AuthProvider>
		</ThemeProvider>
	);
}

export * from "@testing-library/react";
