import { Component, type ErrorInfo, type ReactNode } from "react";

import { log } from "@/lib/log/log";

/** The props of {@link RouteErrorBoundary}. */
export interface RouteErrorBoundaryProps {
	/** The page that can throw while it renders. */
	children: ReactNode;
	/** What to show once a render threw. `retry` renders the page again. */
	fallback: (retry: () => void) => ReactNode;
	/** The path of the route. A change of path clears the error. */
	path: string;
}

interface RouteErrorBoundaryState {
	/** `true` once a render of the page threw. */
	failed: boolean;
}

/**
 * Catches an error thrown while a page renders and shows `fallback` in place
 * of the page, so the header and the footer stay. Moving to another route
 * clears the error, and so does `retry`.
 *
 * It logs the error as one JSON line with the fields of the structured log
 * format. The log carries the error name and the path, never the props.
 */
export class RouteErrorBoundary extends Component<
	RouteErrorBoundaryProps,
	RouteErrorBoundaryState
> {
	override state: RouteErrorBoundaryState = { failed: false };

	static getDerivedStateFromError(): RouteErrorBoundaryState {
		return { failed: true };
	}

	override componentDidUpdate(previous: RouteErrorBoundaryProps): void {
		if (this.state.failed && previous.path !== this.props.path) {
			this.retry();
		}
	}

	override componentDidCatch(error: Error, _info: ErrorInfo): void {
		log("error", "page_render_failure", "A page threw while it rendered", {
			error_name: error.name,
			path: this.props.path,
		});
	}

	private readonly retry = () => {
		this.setState({ failed: false });
	};

	override render() {
		return this.state.failed
			? this.props.fallback(this.retry)
			: this.props.children;
	}
}
