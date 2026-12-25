import { type ReactNode, type RefObject, useEffect, useRef } from "react";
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
import type { SavedCompany, SavedItemsGateway } from "@/lib/savedItems/gateway";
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
 * load. For another user, also pass a new `key`, because an open toast keeps the
 * old gateway.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function SavedCompanies({ gateway }: { gateway: SavedItemsGateway }) {
	const saved = useSavedCompanies(gateway);
	const figures = useScreenerSnapshot();
	const section = useRef<HTMLElement>(null);

	/** The newest toast with a button, for each company by CIK. */
	const openToasts = useRef(new Map<string, string | number>());

	useEffect(() => {
		const toasts = openToasts.current;
		// A toast outlives the section, and its action cannot change the next list.
		return () => {
			for (const id of toasts.values()) toast.dismiss(id);
			toasts.clear();
		};
	}, []);

	// Without `preventScroll`, the browser scrolls to the top of a list that is taller
	// than the window.
	const focusSection = () => section.current?.focus({ preventScroll: true });

	const tryAgain = () => {
		// The button goes away when the load starts.
		focusSection();
		if (saved.state.status === "failed") saved.retry();
		if (figures.state.status === "failed") figures.retry();
	};

	/** Closes the toast of the company, because its old button can undo a newer change. */
	const closeToast = ({ cik }: SavedCompany) => {
		const id = openToasts.current.get(cik);
		if (id !== undefined) toast.dismiss(id);
		openToasts.current.delete(cik);
	};

	const offer = (
		{ cik }: SavedCompany,
		show: typeof toast.success,
		text: string,
		label: string,
		act: () => void,
	) => {
		if (section.current === null) {
			show(text);
			return;
		}
		const id = show(text, {
			action: {
				label,
				onClick: ({ currentTarget }) => {
					// A closing toast still takes a click for a moment.
					if (openToasts.current.get(cik) !== id) return;
					// The toaster sends the focus back to a button that can be gone. The list stays.
					if (document.activeElement === currentTarget) focusSection();
					act();
				},
			},
		});
		openToasts.current.set(cik, id);
	};

	const remove = async (entry: SavedCompanyEntry, button: HTMLElement) => {
		const { company } = entry;
		const name = entryName(entry);
		closeToast(company);
		if (!(await saved.remove(company))) {
			offer(company, toast.error, `${name} was not removed.`, "Try again", () =>
				remove(entry, button),
			);
			return;
		}
		// The button goes away. A user who moved on keeps the focus.
		const focused = document.activeElement;
		if (focused === button || focused === document.body) focusSection();
		offer(company, toast.success, `${name} is removed.`, "Undo", () =>
			restore(entry),
		);
	};

	const restore = async (entry: SavedCompanyEntry) => {
		const { company } = entry;
		const name = entryName(entry);
		closeToast(company);
		if (await saved.restore(company)) {
			toast.success(`${name} is saved.`);
			return;
		}
		offer(company, toast.error, `${name} was not saved.`, "Try again", () =>
			restore(entry),
		);
	};

	return (
		<CompaniesCard section={section}>
			{saved.state.status === "failed" || figures.state.status === "failed" ? (
				<LoadFailure
					text={
						saved.state.status === "failed"
							? "Your saved companies did not load."
							: "The figures of your saved companies did not load."
					}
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
