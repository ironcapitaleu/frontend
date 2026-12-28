import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/company/dates";
import type { ApiUsage, SourceUsage } from "@/lib/usage/gateway";
import { cn } from "@/lib/utils";
import { AccountCardTitle } from "./AccountCardTitle";

const NUMBER = new Intl.NumberFormat("en-US");

/**
 * A table of the API calls per key, with one line for all connected apps: the calls
 * today and in the last 30 days, and how often each limit refused a call. Below 640 px,
 * the refused calls stand under the name.
 *
 * If the account made calls before the first day of the counts per key, the text names
 * that day. An account without a key and without a connected app gets no table.
 */
export function UsageBySource({ usage }: { usage: ApiUsage }) {
	const { days, sources, sourcesSince } = usage;
	if (sources.length === 0) return null;

	const hasEarlierCalls =
		sourcesSince !== null &&
		days.some(({ day, calls }) => day < sourcesSince && calls > 0);

	return (
		<Card>
			<CardHeader>
				<AccountCardTitle>Calls per key</AccountCardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<p className="text-left text-sm text-muted-foreground">
					All keys and connected apps share the limits of your plan. A limit hit
					is a call that the API refused in the last 30 days.
					{hasEarlierCalls &&
						` The counts per key start on ${formatDate(sourcesSince)}.`}
				</p>
				<Table aria-label="Calls per key">
					<TableHeader>
						<TableRow>
							<TableHead scope="col">Name</TableHead>
							<TableHead scope="col" className="text-right">
								Today
							</TableHead>
							<TableHead scope="col" className="text-right">
								30 days
							</TableHead>
							<TableHead scope="col" className={WIDE_NUMBER}>
								Daily limit hits
							</TableHead>
							<TableHead scope="col" className={WIDE_NUMBER}>
								Minute limit hits
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{sources.map((source) => (
							<SourceRow
								key={source.key?.id ?? "connected-apps"}
								source={source}
							/>
						))}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}

function SourceRow({ source }: { source: SourceUsage }) {
	const { key, callsToday, calls, refusedByDailyLimit, refusedByMinuteLimit } =
		source;
	return (
		<TableRow>
			<TableHead scope="row" className="py-2 whitespace-normal wrap-anywhere">
				{key ? key.name : "Connected apps"}
				{key?.isRevoked && (
					<Badge variant="outline" className="ml-2">
						Revoked
					</Badge>
				)}
				{refusedByDailyLimit + refusedByMinuteLimit > 0 && (
					<div className="text-xs font-normal text-muted-foreground sm:hidden">
						<div>Daily limit hits: {NUMBER.format(refusedByDailyLimit)}</div>
						<div>Minute limit hits: {NUMBER.format(refusedByMinuteLimit)}</div>
					</div>
				)}
			</TableHead>
			<TableCell className={NUMBER_CELL}>{NUMBER.format(callsToday)}</TableCell>
			<TableCell className={NUMBER_CELL}>{NUMBER.format(calls)}</TableCell>
			<HitsCell hits={refusedByDailyLimit} />
			<HitsCell hits={refusedByMinuteLimit} />
		</TableRow>
	);
}

function HitsCell({ hits }: { hits: number }) {
	return (
		<TableCell
			className={cn(NUMBER_CELL, WIDE_NUMBER, hits > 0 && "text-destructive")}
		>
			{NUMBER.format(hits)}
		</TableCell>
	);
}

const NUMBER_CELL = "text-right font-monospace tabular-nums";

/** The class of a column of numbers that a phone has no room for. */
const WIDE_NUMBER = "hidden text-right sm:table-cell";
