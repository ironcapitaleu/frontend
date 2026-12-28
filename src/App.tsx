import { Navigate, Route, Routes } from "react-router";

import { AccountLayout } from "./components/account/AccountLayout";
import { AccountRoute } from "./components/auth/AccountRoute";
import Layout from "./components/Layout";
import { API_KEYS_PATH, PROFILE_PATH, USAGE_PATH } from "./lib/account/paths";
import CompanyPage from "./pages/company/CompanyPage";
import AccountPage from "./pages/internal/AccountPage";
import ApiKeysPage from "./pages/internal/ApiKeysPage";
import UsagePage from "./pages/internal/UsagePage";
import AuthConfirmPage from "./pages/internal/AuthConfirmPage";
import ErrorPage from "./pages/internal/ErrorPage";
import LoginPage from "./pages/internal/LoginPage";
import NotFoundPage from "./pages/internal/NotFoundPage";
import OAuthConsentPage from "./pages/internal/OAuthConsentPage";
import AboutPage from "./pages/public/AboutPage";
import CompaniesPage from "./pages/public/CompaniesPage";
import ContactPage from "./pages/public/ContactPage";
import HomePage from "./pages/public/HomePage";
import PrivacyPage from "./pages/public/PrivacyPage";
import SideBySidePage from "./pages/public/SideBySidePage";
import SitemapPage from "./pages/public/SitemapPage";
import StockScreener from "./pages/public/StockScreener";

/**
 * The application's route table.
 *
 * Why no router or providers here? They are supplied by the host — `main.tsx` in
 * production (`AuthProvider`, `ApiKeyGatewayProvider`, `UsageGatewayProvider`, `AppAccessGatewayProvider`,
 * `CompanyGatewayProvider`, `CompanySourceProvider`, `ScreenerSourceProvider` and
 * `BrowserRouter`) and the custom test `render` (the same providers with a
 * `MemoryRouter`) — so `App` can be mounted on any route with an injected auth gateway,
 * API key gateway, app access gateway, company gateway, company source and screener
 * source.
 *
 * `/search` leads to the home page, which holds the company search, so an old
 * link to it still works. `/account` leads to the profile, the first screen of
 * the account area. If the site has no accounts, the sign-in and the account
 * pages lead to the home page.
 */
function App() {
	return (
		<Routes>
			<Route
				path="/"
				element={
					<Layout errorFallback={(retry) => <ErrorPage onRetry={retry} />} />
				}
			>
				<Route index element={<HomePage />} />
				<Route path="/search" element={<Navigate to="/" replace />} />
				<Route path="/contact" element={<ContactPage />} />
				<Route
					path="/login"
					element={
						<AccountRoute>
							<LoginPage />
						</AccountRoute>
					}
				/>
				<Route
					path="/auth/confirm"
					element={
						<AccountRoute>
							<AuthConfirmPage />
						</AccountRoute>
					}
				/>
				<Route
					path="/oauth/consent"
					element={
						<AccountRoute>
							<OAuthConsentPage />
						</AccountRoute>
					}
				/>
				<Route
					path="/account"
					element={<Navigate to={PROFILE_PATH} replace />}
				/>
				<Route
					element={
						<AccountRoute>
							<AccountLayout />
						</AccountRoute>
					}
				>
					<Route path={PROFILE_PATH} element={<AccountPage />} />
					<Route path={API_KEYS_PATH} element={<ApiKeysPage />} />
					<Route path={USAGE_PATH} element={<UsagePage />} />
				</Route>
				<Route path="/about" element={<AboutPage />} />
				<Route path="/privacy" element={<PrivacyPage />} />
				<Route path="/sitemap" element={<SitemapPage />} />
				<Route path="/screener" element={<StockScreener />} />
				<Route path="/side-by-side" element={<SideBySidePage />} />
				<Route path="/companies" element={<CompaniesPage />} />
				<Route path="/companies/:symbol" element={<CompanyPage />} />
				<Route path="/companies/:symbol/:tab" element={<CompanyPage />} />
				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	);
}

export default App;
