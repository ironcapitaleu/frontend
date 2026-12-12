import type { ReactNode } from "react";
import { Outlet, useLocation } from "react-router";

import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import { RouteErrorBoundary } from "./status/RouteErrorBoundary.tsx";

/** The props of {@link Layout}. */
export interface LayoutProps {
	/** What to show in place of a page that threw while it rendered. `retry` renders the page again. */
	errorFallback: (retry: () => void) => ReactNode;
}

/**
 * The frame of every page: the header, the page, and the footer. A page that
 * throws while it renders gives way to `errorFallback`, and the header and
 * footer stay.
 */
const Layout = ({ errorFallback }: LayoutProps) => {
	const { pathname } = useLocation();

	return (
		<div className="min-h-screen flex flex-col">
			<Header />
			<main className="flex-1 flex flex-col">
				<RouteErrorBoundary path={pathname} fallback={errorFallback}>
					<Outlet />
				</RouteErrorBoundary>
			</main>
			<Footer />
		</div>
	);
};

export default Layout;
