import { type ReactNode, type RefObject, useRef } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { useSavedCompanies } from "@/hooks/useSavedCompanies";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import {
	entryName,
	type SavedCompanyEntry,
	savedCompanyEntries,
} from "@/lib/savedItems/companyEntries";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { LoadFailure } from "./LoadFailure";
import { SavedCompaniesTable } from "./SavedCompaniesTable";

/**
 * The saved companies of the signed-in account with their figures, the newest
 * filing first. "Remove" takes a company off the list, and the toast after it
 * offers "Undo". The toast of a failure offers "Try again".
 *
 * The figures come from the source of the nearest `ScreenerSourceProvider`.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function SavedCompanies({ gateway }: { gateway: SavedItemsGateway }) {
	const saved = useSavedCompanies(gateway);
	const figures = useScreenerSnapshot();
	const section = useRef<HTMLElement>(null);

	const tryAgain = () => {
		// The button goes away when the load starts.
		section.current?.focus();
		if (saved.state.status === "failed") saved.retry();
		if (figures.state.status === "failed") figures.retry();
	};

	const remove = async (
		entry: SavedCompanyEntry,
		button: HTMLElement | null = null,
	) => {
		const name = entryName(entry);
		if (!(await saved.remove(entry.company))) {
			toast.error(`${name} was not removed.`, {
				action: { label: "Try again", onClick: () => remove(entry) },
			});
			return;
		}
		// The button goes away with its row. A user who moved on keeps the focus.
		const focused = document.activeElement;
		if (focused === button || focused === document.body) {
			section.current?.focus();
		}
		toast.success(`${name} is removed.`, {
			action: { label: "Undo", onClick: () => restore(entry) },
		});
	};

	const restore = async (entry: SavedCompanyEntry) => {
		const name = entryName(entry);
		if (await saved.restore(entry.company)) {
			toast.success(`${name} is saved.`);
			return;
		}
		toast.error(`${name} was not saved.`, {
			action: { label: "Try again", onClick: () => restore(entry) },
		});
	};

	return (
		<CompaniesCard section={section}>
			{saved.state.status === "failed" || figures.state.status === "failed" ? (
				<LoadFailure
					text="Your saved companies did not load."
					onRetry={tryAgain}
				/>
			) : saved.state.status === "loading" ||
				figures.state.status === "loading" ? (
				<LoadingRows />
			) : saved.state.companies.length === 0 ? (
				<NoCompanies />
			) : (
				<SavedCompaniesTable
					entries={savedCompanyEntries(
						saved.state.companies,
						figures.state.snapshot.rows,
					)}
					removing={saved.state.removing}
					onRemove={remove}
				/>
			)}
		</CompaniesCard>
	);
}

function CompaniesCard({
	section,
	children,
}: {
	/** Takes the focus when the button that had it goes away. */
	section: RefObject<HTMLElement | null>;
	children: ReactNode;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2 className="font-serif text-lg font-normal">Companies</h2>
				</CardTitle>
				<CardDescription>
					Newest filing first. The figures cover the last twelve months.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<section
					ref={section}
					tabIndex={-1}
					aria-label="Saved companies"
					className="outline-none"
				>
					{children}
				</section>
			</CardContent>
		</Card>
	);
}

function NoCompanies() {
	return (
		<div className="flex flex-col items-start gap-4">
			<p className="text-left text-base">
				You have no saved companies. Press “Save” on a company page to keep it
				here.
			</p>
			<Button
				variant="outline"
				className="btn-tactile pointer-coarse:min-h-11"
				render={<Link to="/" />}
			>
				Find a company
			</Button>
		</div>
	);
}

function LoadingRows() {
	return (
		<div role="status" aria-label="Loading the saved companies">
			{["w-2/3", "w-1/2", "w-3/5"].map((width) => (
				<div key={width} className="flex h-14 items-center justify-between">
					<Skeleton className={`h-4 ${width}`} />
					<Skeleton className="h-8 w-18" />
				</div>
			))}
		</div>
	);
}
