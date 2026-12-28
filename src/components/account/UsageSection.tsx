import { useRef } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useApiUsage } from "@/hooks/useApiUsage";
import type { UsageGateway } from "@/lib/usage/gateway";
import { LoadFailure } from "./LoadFailure";
import { UsageBySource } from "./UsageBySource";
import { UsageChart } from "./UsageChart";
import { UsageToday } from "./UsageToday";

/**
 * The API calls of the signed-in account at the time of the load: today against the
 * limit, the calls per key, and a chart of the last 30 days. An account with no call in
 * those days gets no chart. If the load fails, the section says so and offers "Try again".
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load.
 */
export function UsageSection({
	gateway,
	now,
}: {
	gateway: UsageGateway;
	/** The current time. The default is the time of the render. */
	now?: Date;
}) {
	const { state, retry } = useApiUsage(gateway);
	const section = useRef<HTMLElement>(null);

	const tryAgain = () => {
		// The button goes away when the load starts.
		section.current?.focus();
		retry();
	};

	return (
		<section
			ref={section}
			tabIndex={-1}
			aria-label="API usage"
			className="outline-none"
		>
			{state.status === "loading" && (
				<div
					role="status"
					aria-label="Loading your usage"
					className="flex flex-col gap-4 border-t-2 border-foreground pt-3.5"
				>
					<Skeleton className="h-5 w-24" />
					<Skeleton className="h-9 w-56" />
					<Skeleton className="h-2 w-full max-w-xl" />
					<Skeleton className="mt-8 h-64 w-full" />
				</div>
			)}
			{state.status === "failed" && (
				<LoadFailure text="Your usage did not load." onRetry={tryAgain} />
			)}
			{state.status === "ready" && (
				<div className="flex flex-col gap-12">
					<UsageToday usage={state.usage} now={now} />
					<UsageBySource usage={state.usage} />
					{state.usage.days.some(({ calls }) => calls > 0) && (
						<UsageChart days={state.usage.days} />
					)}
				</div>
			)}
		</section>
	);
}
