import {
	type ComponentProps,
	type ReactNode,
	Suspense,
	useCallback,
	useState,
} from "react";
import { useLocation } from "react-router";

import { DocumentHead } from "./DocumentHead.tsx";
import { Feedback } from "./feedback/Feedback.tsx";
import Footer from "./Footer.tsx";
import Header from "./Header.tsx";
import { PageStage } from "./PageStage.tsx";
import { RouteErrorBoundary } from "./status/RouteErrorBoundary.tsx";
import type { Toaster } from "./ui/sonner";
import { SendFeedbackContext } from "../contexts/SendFeedbackContext";
import { useFirstUse } from "../hooks/useFirstUse";
import { useScrollToTop } from "../hooks/useScrollToTop";
import { pageOnDemand } from "../lib/pages/pageOnDemand";

/** The toasts. Each one answers an action of the visitor, so their code loads at the first use of the page. */
const ToasterOnDemand = pageOnDemand<ComponentProps<typeof Toaster>>(() =>
	import("./ui/sonner").then(
		({ Toaster }) => ({ default: Toaster }),
		// A page without toasts is better than no page.
		() => ({ default: () => null }),
	),
);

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
	const isUsed = useFirstUse();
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
			<Feedback
				open={isFeedbackOpen}
				onOpenChange={setIsFeedbackOpen}
				marking={isMarking}
				onMarkingChange={setIsMarking}
			/>
			{/* Toasts sit at the bottom center, so they keep clear of the Feedback button. A toast
			    that comes before the code is there shows once it is. */}
			{isUsed && (
				<Suspense fallback={null}>
					<ToasterOnDemand position="bottom-center" />
				</Suspense>
			)}
		</div>
	);
};

export default Layout;
