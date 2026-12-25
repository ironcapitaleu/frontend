import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import type { SavedScreen } from "@/lib/savedItems/gateway";
import {
	countScreenCompanies,
	describeScreen,
} from "@/lib/savedItems/screenSummary";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

/**
 * A list of saved screens. Each one shows its name, its filters in words, the number
 * of companies that it finds in `rows`, "Rename", and "Delete". The name leads to the
 * screener and carries the settings in the router state as `screen`.
 *
 * A screen without readable settings has no link and no number, and says that it
 * cannot open.
 */
export function SavedScreensList({
	screens,
	rows,
	removing,
	onRename,
	onDelete,
}: {
	screens: readonly SavedScreen[];
	/** The rows of the screener file, or `null` if there are none to count in. */
	rows: readonly ScreenerRow[] | null;
	/** The ID of each screen whose removal runs. Its buttons are off. */
	removing: ReadonlySet<string>;
	onRename: (screen: SavedScreen) => void;
	/** Called with the screen and the button that the user pressed. */
	onDelete: (screen: SavedScreen, button: HTMLElement) => void;
}) {
	return (
		<ul aria-label="Saved screens" className="border-t border-border">
			{screens.map((screen) => {
				const { id, name, settings } = screen;
				const isRemoving = removing.has(id);
				const button = {
					variant: "link",
					className: cn(
						"px-0 underline pointer-coarse:min-h-11",
						// .btn-tactile sits outside the Tailwind layers, so a disabled button leaves it off.
						isRemoving ? "pointer-events-none opacity-50" : "btn-tactile",
					),
					disabled: isRemoving,
					// Without this prop, the button loses the focus when the removal starts.
					focusableWhenDisabled: true,
				} as const;
				return (
					<li
						key={id}
						className="flex flex-col gap-1 border-b border-border py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
					>
						<div className="min-w-0 wrap-anywhere">
							{settings === null ? (
								<span className="font-medium">{name}</span>
							) : (
								<Link
									to="/screener"
									state={{ screen: settings }}
									className="inline-block rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:py-2.5"
								>
									{name}
								</Link>
							)}
							<p className="text-left text-sm text-muted-foreground">
								{settings === null
									? "We cannot open this screen."
									: describeScreen(settings)}
							</p>
						</div>
						<div className="flex shrink-0 items-center gap-5">
							{settings !== null && rows !== null && (
								<CompanyCount count={countScreenCompanies(settings, rows)} />
							)}
							<Button
								{...button}
								aria-label={`Rename ${name}`}
								onClick={() => onRename(screen)}
							>
								Rename
							</Button>
							<Button
								{...button}
								aria-label={`Delete ${name}`}
								onClick={(event) => onDelete(screen, event.currentTarget)}
							>
								Delete
							</Button>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

function CompanyCount({ count }: { count: number }) {
	return (
		<span className="text-sm">
			<span className="font-monospace">{count.toLocaleString("en-US")}</span>{" "}
			<span className="text-muted-foreground">
				{count === 1 ? "company" : "companies"}
			</span>
		</span>
	);
}
