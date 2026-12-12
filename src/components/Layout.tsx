import type React from "react";
import { Outlet, useLocation } from "react-router";

import ErrorPage from "../pages/internal/ErrorPage.tsx";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import { RouteErrorBoundary } from "./status/RouteErrorBoundary.tsx";

const Layout: React.FC = () => {
	const { pathname } = useLocation();

	return (
		<div className="min-h-screen flex flex-col">
			<Header />
			<main className="flex-1 flex flex-col">
				<RouteErrorBoundary
					resetKey={pathname}
					fallback={(retry) => <ErrorPage onRetry={retry} />}
				>
					<Outlet />
				</RouteErrorBoundary>
			</main>
			<Footer />
		</div>
	);
};

export default Layout;
