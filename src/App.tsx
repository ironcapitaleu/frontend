import { Navigate, Route, Routes } from "react-router";

import Layout from "./components/Layout";
import CompanyPage from "./pages/company/CompanyPage";
import ErrorPage from "./pages/internal/ErrorPage";
import AccountPage from "./pages/internal/AccountPage";
import AboutPage from "./pages/public/AboutPage";
import AuthConfirmPage from "./pages/internal/AuthConfirmPage";
import ContactPage from "./pages/public/ContactPage";
import HomePage from "./pages/public/HomePage";
import LoginPage from "./pages/internal/LoginPage";
import NotFoundPage from "./pages/internal/NotFoundPage";
import PrivacyPage from "./pages/public/PrivacyPage";
import SideBySidePage from "./pages/public/SideBySidePage";
import SitemapPage from "./pages/public/SitemapPage";
import StockScreener from "./pages/public/StockScreener";
import { PROFILE_PATH } from "./lib/account/paths";

/**
 * The application's route table.
 *
 * Why no router or providers here? They are supplied by the host — `main.tsx` in
 * production (`AuthProvider`, `CompanyGatewayProvider`, `CompanySourceProvider`,
 * `ScreenerSourceProvider` and `BrowserRouter`) and the custom test `render`
 * (the same providers with a `MemoryRouter`) — so `App` can be mounted on any
 * route with an injected auth gateway, company gateway, company source and
 * screener source.
 *
 * `/search` leads to the home page, which holds the company search, so an old
 * link to it still works. `/account` leads to the profile, the first screen of
 * the account area.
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
				<Route path="/login" element={<LoginPage />} />
				<Route path="/auth/confirm" element={<AuthConfirmPage />} />
				<Route
					path="/account"
					element={<Navigate to={PROFILE_PATH} replace />}
				/>
				<Route path={PROFILE_PATH} element={<AccountPage />} />
				<Route path="/about" element={<AboutPage />} />
				<Route path="/privacy" element={<PrivacyPage />} />
				<Route path="/sitemap" element={<SitemapPage />} />
				<Route path="/screener" element={<StockScreener />} />
				<Route path="/side-by-side" element={<SideBySidePage />} />
				<Route path="/companies/:symbol" element={<CompanyPage />} />
				<Route path="/companies/:symbol/:tab" element={<CompanyPage />} />
				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	);
}

export default App;
