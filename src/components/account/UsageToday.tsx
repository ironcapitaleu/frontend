import { Meter } from "@base-ui/react/meter";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { API_KEYS_PATH, BILLING_PATH } from "@/lib/account/paths";
import type { ApiUsage } from "@/lib/usage/gateway";
import { cn } from "@/lib/utils";
import { timeUntil, utcTime } from "./resetText";

const NUMBER = new Intl.NumberFormat("en-US");

/**
 * The API calls of today against the limit of the plan, and when the count starts
 * again. It has its own text for an account with no calls left, with no calls in
 * the last 30 days, and for a plan without API calls.
 */
export function UsageToday({
	usage,
	now = new Date(),
}: {
	usage: ApiUsage;
	/** The time that "in 9 hours" counts from. The default is the current time. */
	now?: Date;
}) {
	const calls = usage.days.at(-1)?.calls ?? 0;
	const { dailyLimit, resetsAt } = usage;

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2 className="font-serif text-xl font-normal">Today</h2>
				</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col items-start gap-4">
				{dailyLimit === null ? (
					<>
						<Text>Your plan has no API calls.</Text>
						<LinkButton to={BILLING_PATH}>See plans</LinkButton>
					</>
				) : (
					<>
						<Count calls={calls} dailyLimit={dailyLimit} />
						<NextStep
							isFull={calls >= dailyLimit}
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
				<span className="font-monospace text-4xl text-foreground">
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
							calls >= dailyLimit ? "bg-destructive" : "bg-primary",
							// A few calls against a high limit still draw a mark.
							calls > 0 && "min-w-2",
						)}
					/>
				</Meter.Track>
			</Meter.Root>
		</>
	);
}

function NextStep({
	isFull,
	isUnused,
	resetsAt,
	now,
}: {
	/** The account has no calls left today. */
	isFull: boolean;
	/** The account made no call in the last 30 days. */
	isUnused: boolean;
	resetsAt: Date;
	now: Date;
}) {
	if (isFull) {
		return (
			<>
				<Text>
					<strong className="font-medium text-destructive">
						No calls left today.
					</strong>{" "}
					The API answers with an error until {utcTime(resetsAt)}. The website
					still works.
				</Text>
				<LinkButton to={BILLING_PATH}>See plans</LinkButton>
			</>
		);
	}
	if (isUnused) {
		return (
			<>
				<Text>Your calls show here once your code calls the API.</Text>
				<LinkButton to={API_KEYS_PATH}>Create key</LinkButton>
			</>
		);
	}
	return (
		<p className="text-left text-sm text-muted-foreground">
			The count starts again at {utcTime(resetsAt)}, {timeUntil(resetsAt, now)}.
			All your keys share it.
		</p>
	);
}

function Text({ children }: { children: ReactNode }) {
	return <p className="max-w-[60ch] text-left text-base">{children}</p>;
}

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
