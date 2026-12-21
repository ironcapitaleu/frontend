import { type ReactNode, useState } from "react";
import { Outlet, useLocation } from "react-router";

import { FeedbackLauncher } from "./feedback/FeedbackLauncher.tsx";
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
 * The frame of every page: the header, the page, the footer, the feedback panel, the Feedback
 * button, and the toasts. A page that throws while it renders gives way to `errorFallback`, and
 * the header and footer stay. The footer link opens the feedback panel. The round Feedback button
 * in the bottom right corner starts feedback mode, where the visitor marks values on the page. It
 * hides while the mode or the panel is open, and the frame keeps room under the footer for it.
 */
const Layout = ({ errorFallback }: LayoutProps) => {
	const { pathname } = useLocation();
	const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
	const [isMarking, setIsMarking] = useState(false);

	return (
		<div className="min-h-screen flex flex-col pb-16 print:pb-0">
			<Header />
			<main className="flex-1 flex flex-col">
				<RouteErrorBoundary path={pathname} fallback={errorFallback}>
					<Outlet />
				</RouteErrorBoundary>
			</main>
			<Footer onSendFeedback={() => setIsFeedbackOpen(true)} />
			<FeedbackPanel
				open={isFeedbackOpen}
				onOpenChange={setIsFeedbackOpen}
				marking={isMarking}
				onMarkingChange={setIsMarking}
			/>
			{isMarking || isFeedbackOpen ? null : (
				<FeedbackLauncher onPress={() => setIsMarking(true)} />
			)}
			{/* Toasts sit at the bottom center, so they keep clear of the Feedback button. */}
			<Toaster position="bottom-center" />
		</div>
	);
};

export default Layout;
