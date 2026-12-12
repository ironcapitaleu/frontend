import { Component, type ErrorInfo, type ReactNode } from "react";

/** The props of {@link RouteErrorBoundary}. */
export interface RouteErrorBoundaryProps {
	/** The page that can throw while it renders. */
	children: ReactNode;
	/** What to show once a render threw. `retry` renders the page again. */
	fallback: (retry: () => void) => ReactNode;
	/** A value that clears the error when it changes, such as the path of the route. */
	resetKey: string;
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
		if (this.state.failed && previous.resetKey !== this.props.resetKey) {
			this.retry();
		}
	}

	override componentDidCatch(error: Error, _info: ErrorInfo): void {
		console.error(
			JSON.stringify({
				level: "error",
				timestamp: new Date().toISOString(),
				event: "page_render_failure",
				message: "A page threw while it rendered",
				context: { error_name: error.name, path: this.props.resetKey },
			}),
		);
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
