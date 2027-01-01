import { type ReactNode, useCallback, useState } from "react";
import { useLocation } from "react-router";

import { DocumentHead } from "./DocumentHead.tsx";
import { FeedbackPanel } from "./feedback/FeedbackPanel.tsx";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import { PageStage } from "./PageStage.tsx";
import { RouteErrorBoundary } from "./status/RouteErrorBoundary.tsx";
import { Toaster } from "./ui/sonner";
import { SendFeedbackContext } from "../contexts/SendFeedbackContext";
import { useScrollToTop } from "../hooks/useScrollToTop";

/** The props of {@link Layout}. */
export interface LayoutProps {
	/** What to show in place of a page that threw while it rendered. `retry` renders the page again, or loads the document again if the code of the page did not load. */
	errorFallback: (retry: () => void) => ReactNode;
}

/**
 * The frame of every page: the head of the document, the header, the page, the footer, the feedback
 * panel, the Feedback button, and the toasts. A page that throws while it renders gives way to
 * `errorFallback`, and the header and footer stay. A link to another page opens it at its top, or at
 * the part that its `#` names. The footer link, the note of the Alpha tag, and each "Send feedback"
 * button of a page open the feedback panel. The round Feedback button in the bottom right corner
 * starts feedback mode, where the visitor marks values on the page, or opens a started report again.
 * It hides while the mode or the panel is open, and the frame keeps room under the footer for it.
 */
const Layout = ({ errorFallback }: LayoutProps) => {
	const { pathname } = useLocation();
	const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
	const [isMarking, setIsMarking] = useState(false);
	const openFeedback = useCallback(() => setIsFeedbackOpen(true), []);
	useScrollToTop();

	return (
		<div className="min-h-screen flex flex-col pb-16 print:pb-0">
			<DocumentHead />
			<SendFeedbackContext value={openFeedback}>
				<Header />
				<main className="flex-1 flex flex-col">
					<RouteErrorBoundary path={pathname} fallback={errorFallback}>
						<PageStage />
					</RouteErrorBoundary>
				</main>
			</SendFeedbackContext>
			<Footer onSendFeedback={openFeedback} />
			<FeedbackPanel
				open={isFeedbackOpen}
				onOpenChange={setIsFeedbackOpen}
				marking={isMarking}
				onMarkingChange={setIsMarking}
			/>
			{/* Toasts sit at the bottom center, so they keep clear of the Feedback button. */}
			<Toaster position="bottom-center" />
		</div>
	);
};

export default Layout;
