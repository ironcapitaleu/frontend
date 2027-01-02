import { Component, type ErrorInfo, type ReactNode } from "react";

import { log } from "@/lib/log/log";
import { FailedPageLoad, forgetFailedPages } from "@/lib/pages/pageOnDemand";

/** The props of {@link RouteErrorBoundary}. */
export interface RouteErrorBoundaryProps {
	/** The page that can throw while it renders. */
	children: ReactNode;
	/** What to show once a render threw. `retry` renders the page again, or loads the document again if the code of the page did not load. */
	fallback: (retry: () => void) => ReactNode;
	/** The path of the route, or the name of a part of the frame, such as `feedback`. A change clears the error, and the log names it. */
	path: string;
	/** Loads the document again. Defaults to the reload of the browser. */
	reload?: () => void;
}

interface RouteErrorBoundaryState {
	/** `true` once a render of the page threw. */
	failed: boolean;
	/** `true` if the code of the page did not load. Only a new document can know the new files. */
	needsReload: boolean;
}

/**
 * Catches an error thrown while a page renders and shows `fallback` in place
 * of the page, so the header and the footer stay. Moving to another route
 * clears the error, and so does `retry`. If the code of the page did not load,
 * `retry` loads the document again. Each move to another route also lets a page
 * whose code did not load try again.
 *
 * It logs the error as one JSON line with the fields of the structured log
 * format. The log carries the error name and the path, never the props.
 */
export class RouteErrorBoundary extends Component<
	RouteErrorBoundaryProps,
	RouteErrorBoundaryState
> {
	override state: RouteErrorBoundaryState = {
		failed: false,
		needsReload: false,
	};

	static getDerivedStateFromError(error: unknown): RouteErrorBoundaryState {
		return { failed: true, needsReload: error instanceof FailedPageLoad };
	}

	override componentDidUpdate(
		previous: RouteErrorBoundaryProps,
		previousState: RouteErrorBoundaryState,
	): void {
		if (previous.path === this.props.path) return;
		// The new page failed in this same update, so its error stays.
		if (this.state.failed && !previousState.failed) return;
		forgetFailedPages();
		if (this.state.failed) {
			this.setState({ failed: false, needsReload: false });
		}
	}

	override componentDidCatch(error: Error, _info: ErrorInfo): void {
		log("error", "page_render_failure", "A page threw while it rendered", {
			error_name: error.name,
			path: this.props.path,
		});
	}

	private readonly retry = () => {
		if (this.state.needsReload) {
			const { reload = () => window.location.reload() } = this.props;
			reload();
			return;
		}
		this.setState({ failed: false });
	};

	override render() {
		return this.state.failed
			? this.props.fallback(this.retry)
			: this.props.children;
	}
}
