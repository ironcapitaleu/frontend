import { Component, type ReactNode } from "react";

import { log } from "@/lib/log/log";
import { FailedPageLoad } from "@/lib/pages/pageOnDemand";
import { ChartNotLoaded } from "./recharts";

/**
 * Shows {@link ChartNotLoaded} in place of a chart whose code did not load, so the page around it
 * stays. It writes one log line for each such chart. Every other error goes on to the page.
 */
export class ChartCodeBoundary extends Component<
	{ children: ReactNode },
	{ error: unknown }
> {
	override state: { error: unknown } = { error: null };

	static getDerivedStateFromError(error: unknown) {
		return { error };
	}

	override componentDidCatch(error: Error): void {
		if (!(error instanceof FailedPageLoad)) return;
		log("error", "chart_code_failure", "The code of the charts did not load", {
			error_name: error.name,
		});
	}

	override render() {
		const { error } = this.state;
		if (error === null) return this.props.children;
		if (!(error instanceof FailedPageLoad)) throw error;
		return <ChartNotLoaded />;
	}
}
