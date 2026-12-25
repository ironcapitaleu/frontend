import type { ReactNode } from "react";

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { ApiKey } from "@/lib/apiKeys/gateway";
import { formatDate } from "@/lib/company/dates";
import type { IsoDate } from "@/lib/company/types";

const formatDay = (date: Date) =>
	formatDate(date.toISOString().slice(0, 10) as IsoDate);

/**
 * A table of API keys with the name, the first characters, and the days of
 * creation and last use in UTC. Below 640 px, the first characters and the last
 * use stand under the name, and the day of creation does not show.
 *
 * `lastColumn` adds a cell at the end of each row, such as an action or a date.
 */
export function ApiKeyTable({
	label,
	keys,
	lastColumn,
}: {
	/** The accessible name of the table. */
	label: string;
	keys: readonly ApiKey[];
	lastColumn?: { title: ReactNode; cell: (key: ApiKey) => ReactNode };
}) {
	return (
		<Table aria-label={label} className="sm:table-fixed">
			<TableHeader>
				<TableRow>
					<TableHead scope="col">Name</TableHead>
					<TableHead scope="col" className={WIDE_ONLY}>
						Key
					</TableHead>
					<TableHead scope="col" className={DATE}>
						Created
					</TableHead>
					<TableHead scope="col" className={DATE}>
						Last used
					</TableHead>
					{lastColumn && (
						<TableHead scope="col" className="text-right">
							{lastColumn.title}
						</TableHead>
					)}
				</TableRow>
			</TableHeader>
			<TableBody>
				{keys.map((key) => {
					const lastUsed = key.lastUsedAt ? formatDay(key.lastUsedAt) : "Never";
					return (
						<TableRow key={key.id}>
							<TableHead
								scope="row"
								className="py-2 whitespace-normal wrap-anywhere"
							>
								{key.name}
								<div className="text-xs font-normal text-muted-foreground sm:hidden">
									<div className="font-monospace">{key.prefix}…</div>
									<div>Last used: {lastUsed}</div>
								</div>
							</TableHead>
							<TableCell className={`font-monospace ${WIDE_ONLY}`}>
								{key.prefix}…
							</TableCell>
							<TableCell className={`font-monospace ${DATE}`}>
								{formatDay(key.createdAt)}
							</TableCell>
							<TableCell className={`font-monospace ${DATE}`}>
								{lastUsed}
							</TableCell>
							{lastColumn && (
								<TableCell className="text-right">
									{lastColumn.cell(key)}
								</TableCell>
							)}
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}

/** The class of a column that a phone has no room for. */
const WIDE_ONLY = "hidden sm:table-cell";

/** The class of a column of dates. */
const DATE = `text-right ${WIDE_ONLY}`;

/** The `lastColumn` of revoked keys: the day of the revocation in UTC. */
export const REVOKED_COLUMN = {
	title: "Revoked",
	cell: ({ revokedAt }: ApiKey) =>
		revokedAt && <span className="font-monospace">{formatDay(revokedAt)}</span>,
};
