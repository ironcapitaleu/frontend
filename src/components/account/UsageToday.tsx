import { Meter } from "@base-ui/react/meter";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { API_KEYS_PATH } from "@/lib/account/paths";
import type { ApiUsage } from "@/lib/usage/gateway";
import { cn } from "@/lib/utils";
import { AccountCardTitle } from "./AccountCardTitle";
import { timeUntil, utcTime } from "./resetText";

/** The share of the daily limit from which the card warns, in percent. */
const WARNING_PERCENT = 80;

const isAlmostUsedUp = (calls: number, dailyLimit: number): boolean =>
	calls * 100 >= dailyLimit * WARNING_PERCENT;

const NUMBER = new Intl.NumberFormat("en-US");

/**
 * The API calls of today against the limit of the plan, the calls left, the limit per
 * minute, and when the count starts again. From 80% of the limit, it warns that the
 * calls are almost used up. It has its own text for an account with no calls left, with
 * no calls in the last 30 days, and for a plan without API calls.
 *
 * If the count started again after the load, the card asks for a reload in place of
 * the old count. It sees this only when it renders again.
 */
export function UsageToday({
	usage,
	now = new Date(),
}: {
	usage: ApiUsage;
	/** The current time. The default is the time of the render. */
	now?: Date;
}) {
	const calls = usage.days.at(-1)?.calls ?? 0;
	const { dailyLimit, minuteLimit, resetsAt } = usage;

	return (
		<Card>
			<CardHeader>
				<AccountCardTitle>Today</AccountCardTitle>
			</CardHeader>
			<CardContent className="flex flex-col items-start gap-4">
				{dailyLimit === null ? (
					<p className="text-left text-base">Your plan has no API calls.</p>
				) : now >= resetsAt ? (
					<p className="text-left text-base">
						The count started again at {utcTime(resetsAt)}. Reload the page to
						see the calls of today.
					</p>
				) : (
					<>
						<Count calls={calls} dailyLimit={dailyLimit} />
						<NextStep
							left={Math.max(dailyLimit - calls, 0)}
							minuteLimit={minuteLimit}
							isAlmostUsedUp={isAlmostUsedUp(calls, dailyLimit)}
							isUnused={usage.days.every((day) => day.calls === 0)}
							resetsAt={resetsAt}
							now={now}
						/>
					</>
				)}
			</CardContent>
		</Card>
	);
}

function Count({ calls, dailyLimit }: { calls: number; dailyLimit: number }) {
	const limitText = `of ${NUMBER.format(dailyLimit)} API calls`;
	return (
		<>
			<p className="text-left text-lg text-muted-foreground">
				<span className="font-sans-serif text-4xl text-foreground tabular-nums">
					{NUMBER.format(calls)}
				</span>{" "}
				{limitText}
			</p>
			<Meter.Root
				aria-label="API calls today"
				value={Math.min(calls, dailyLimit)}
				max={dailyLimit}
				getAriaValueText={() => `${NUMBER.format(calls)} ${limitText}`}
				className="w-full max-w-xl"
			>
				<Meter.Track className="h-2 overflow-hidden rounded-full bg-muted">
					<Meter.Indicator
						className={cn(
							"h-full rounded-full",
							barColor(calls, dailyLimit),
							// A few calls against a high limit still draw a mark.
							calls > 0 && "min-w-2",
						)}
					/>
				</Meter.Track>
			</Meter.Root>
		</>
	);
}

function barColor(calls: number, dailyLimit: number): string {
	if (calls >= dailyLimit) return "bg-destructive";
	if (isAlmostUsedUp(calls, dailyLimit)) return "bg-warning";
	return "bg-primary";
}

function NextStep({
	left,
	minuteLimit,
	isAlmostUsedUp,
	isUnused,
	resetsAt,
	now,
}: {
	/** The calls that the account can still make today. */
	left: number;
	/** The most calls in one minute, or `null` if the plan has no API calls. */
	minuteLimit: number | null;
	isAlmostUsedUp: boolean;
	/** The account made no call in the last 30 days. */
	isUnused: boolean;
	resetsAt: Date;
	now: Date;
}) {
	if (left === 0) {
		return (
			<p className="text-left text-base">
				<strong className="font-medium text-destructive">
					No calls left today.
				</strong>{" "}
				The API answers with an error until {utcTime(resetsAt)},{" "}
				{timeUntil(resetsAt, now)}. The website still works.
			</p>
		);
	}
	if (isUnused) {
		return (
			<>
				<p className="text-left text-base">
					Your calls show here once your code or a connected app, such as
					Claude, calls the API.
				</p>
				<LinkButton to={API_KEYS_PATH}>API keys</LinkButton>
			</>
		);
	}
	return (
		<>
			<p className="text-left text-base">
				{isAlmostUsedUp && (
					<>
						<strong className="font-medium">Almost used up.</strong>{" "}
					</>
				)}
				{callsLeft(left)}
			</p>
			<p className="text-left text-sm text-muted-foreground">
				{minuteLimit !== null &&
					`You can make ${NUMBER.format(minuteLimit)} calls per minute at most. `}
				The count starts again at {utcTime(resetsAt)},{" "}
				{timeUntil(resetsAt, now)}. All your keys and connected apps, such as
				Claude, share it.
			</p>
		</>
	);
}

const callsLeft = (left: number): string =>
	left === 1
		? "1 call left today."
		: `${NUMBER.format(left)} calls left today.`;

function LinkButton({ to, children }: { to: string; children: string }) {
	return (
		<Button
			variant="outline"
			className="btn-tactile pointer-coarse:min-h-11"
			render={<Link to={to} />}
		>
			{children}
		</Button>
	);
}
