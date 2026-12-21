import { type ReactNode, useCallback, useState } from "react";
import { Outlet, useLocation } from "react-router";

import { useFeedbackShortcut } from "../hooks/useFeedbackShortcut.ts";
import { FeedbackPanel } from "./feedback/FeedbackPanel.tsx";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import { RouteErrorBoundary } from "./status/RouteErrorBoundary.tsx";
import { Toaster } from "./ui/sonner";

/** The props of {@link Layout}. */
export interface LayoutProps {
	/** What to show in place of a page that threw while it rendered. `retry` renders the page again. */
	errorFallback: (retry: () => void) => ReactNode;
}

/**
 * The frame of every page: the header, the page, the footer, the feedback panel, and the toasts.
 * A page that throws while it renders gives way to `errorFallback`, and the header and footer
 * stay. The footer button and ⌘⇧K or Ctrl+Shift+K open the feedback panel.
 */
const Layout = ({ errorFallback }: LayoutProps) => {
	const { pathname } = useLocation();
	const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
	const openFeedback = useCallback(() => setIsFeedbackOpen(true), []);
	useFeedbackShortcut(openFeedback);

	return (
		<div className="min-h-screen flex flex-col">
			<Header />
			<main className="flex-1 flex flex-col">
				<RouteErrorBoundary path={pathname} fallback={errorFallback}>
					<Outlet />
				</RouteErrorBoundary>
			</main>
			<Footer onSendFeedback={openFeedback} />
			<FeedbackPanel open={isFeedbackOpen} onOpenChange={setIsFeedbackOpen} />
			<Toaster />
		</div>
	);
};

export default Layout;
