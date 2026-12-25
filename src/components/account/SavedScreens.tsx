import { useRef, useState } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { useSavedScreens } from "@/hooks/useSavedScreens";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import { useUndoableRemoval } from "@/hooks/useUndoableRemoval";
import type { SavedItemsGateway, SavedScreen } from "@/lib/savedItems/gateway";
import { LoadFailure } from "./LoadFailure";
import { LoadingRows } from "./LoadingRows";
import { RenameScreenDialog } from "./RenameScreenDialog";
import { SavedScreensList } from "./SavedScreensList";

/**
 * The saved screens of the signed-in account, the newest save first. "Rename" opens
 * a dialog. "Delete" takes a screen off the list, and the toast after it offers
 * "Undo". A screen without readable settings gets no "Undo", because the app cannot
 * save it again.
 *
 * The numbers of companies come from the source of the nearest
 * `ScreenerSourceProvider`. Without its data, the list shows no numbers.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load. For another user, also pass a new `key`, because an open toast keeps the
 * old gateway.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function SavedScreens({ gateway }: { gateway: SavedItemsGateway }) {
	const saved = useSavedScreens(gateway);
	const figures = useScreenerSnapshot();
	const section = useRef<HTMLElement>(null);
	// The dialog keeps its screen while it closes.
	const [asked, setAsked] = useState<SavedScreen | null>(null);
	const [isAsking, setIsAsking] = useState(false);

	const { removeItem, closeToast, focusSection } =
		useUndoableRemoval<SavedScreen>({
			section,
			idOf: ({ id }) => id,
			nameOf: ({ name }) => `“${name}”`,
			removed: "deleted",
			remove: saved.remove,
			restore: saved.restore,
			canRestore: ({ settings }) => settings !== null,
		});

	const tryAgain = () => {
		// The button goes away when the load starts.
		focusSection();
		saved.retry();
		if (figures.state.status === "failed") figures.retry();
	};

	const askForName = (screen: SavedScreen) => {
		closeToast(screen);
		setAsked(screen);
		setIsAsking(true);
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2 className="font-serif text-lg font-normal">Screens</h2>
				</CardTitle>
				<CardDescription>
					Each screen runs on the latest data of the screener.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<section
					ref={section}
					tabIndex={-1}
					aria-label="Saved screens"
					className="outline-none"
				>
					{saved.state.status === "failed" ? (
						<LoadFailure
							text="Your saved screens did not load."
							onRetry={tryAgain}
						/>
					) : saved.state.status === "loading" ? (
						<LoadingRows label="Loading the saved screens" />
					) : saved.state.items.length === 0 ? (
						<NoScreens />
					) : (
						<SavedScreensList
							screens={saved.state.items}
							rows={
								figures.state.status === "loaded"
									? figures.state.snapshot.rows
									: null
							}
							removing={saved.state.removing}
							onRename={askForName}
							onDelete={removeItem}
						/>
					)}
				</section>
				{asked && (
					<RenameScreenDialog
						screen={asked}
						open={isAsking}
						onOpenChange={setIsAsking}
						onRename={saved.rename}
						focusAfterGone={section}
					/>
				)}
			</CardContent>
		</Card>
	);
}

function NoScreens() {
	return (
		<div className="flex flex-col items-start gap-4">
			<p className="text-left text-base">
				You have no saved screens. Set filters in the screener, then press “Save
				screen”.
			</p>
			<Button
				variant="outline"
				className="btn-tactile pointer-coarse:min-h-11"
				render={<Link to="/screener" />}
			>
				Open the screener
			</Button>
		</div>
	);
}
