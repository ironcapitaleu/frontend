import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { countActiveFilters } from "@/components/screener/screener.logic";
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/sonner";
import { savingOfState } from "@/lib/auth/returnPath";
import type { ItemName } from "@/lib/domain/itemName";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import type { ScreenSettings } from "@/lib/savedItems/screenSettings";
import { NameForm } from "./NameForm";
import { SaveScreenButton } from "./SaveScreenButton";

/** Props for {@link SaveScreenDialog}. */
export interface SaveScreenDialogProps {
	gateway: SavedItemsGateway;
	settings: ScreenSettings;
	/** Sets the screener to the settings from before the sign-in. */
	onRestore: (settings: ScreenSettings) => void;
}

/**
 * The button "Save screen" and its dialog, for a signed-in user. The dialog asks
 * for a name and saves the screen. If the save fails, the dialog stays open with
 * the name and shows an error. While the save runs, nothing closes the dialog.
 *
 * If the user asked for a save before the sign-in, the router state carries the
 * settings. The component then calls `onRestore` with them and opens the dialog
 * by itself.
 */
export function SaveScreenDialog({
	gateway,
	settings,
	onRestore,
}: SaveScreenDialogProps) {
	const [open, setOpen] = useState(false);
	const [screenId, setScreenId] = useState("");
	const [pending, setPending] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);
	const location = useLocation();
	const navigate = useNavigate();

	const changeOpen = (next: boolean) => {
		if (pending) return;
		setSaveError(null);
		// Each try in one open dialog saves the same screen.
		setScreenId(crypto.randomUUID());
		setOpen(next);
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: Only the return from the sign-in opens the dialog, not a new callback
	useEffect(() => {
		const asked = savingOfState(location.state);
		if (asked === null || !("screen" in asked)) return;
		// A reload keeps the router state, and must not open the dialog again.
		navigate(location, { replace: true, state: null });
		onRestore(asked.screen);
		changeOpen(true);
	}, []);

	const save = async (name: ItemName) => {
		setSaveError(null);
		setPending(true);
		try {
			await gateway.saveScreen({ id: screenId, name, settings });
			setOpen(false);
			toast.success(`“${name.value}” is saved.`);
		} catch {
			setSaveError("The request did not work. Try again.");
		} finally {
			setPending(false);
		}
	};

	return (
		<AlertDialog open={open} onOpenChange={changeOpen}>
			<AlertDialogTrigger render={<SaveScreenButton />} />
			<AlertDialogContent>
				<NameForm
					title="Save this screen"
					submitLabel={{ idle: "Save screen", pending: "Saving…" }}
					hint={summaryOf(settings)}
					open={open}
					pending={pending}
					requestError={saveError}
					onSubmit={save}
				/>
			</AlertDialogContent>
		</AlertDialog>
	);
}

/** Says what a save holds. */
function summaryOf(settings: ScreenSettings): string {
	const count = countActiveFilters(
		settings.filters,
		settings.includeStoppedFilers,
	);
	if (count === 0) return "Saves the columns and the sort order.";
	const noun = count === 1 ? "filter" : "filters";
	return `Saves ${count} ${noun}, the columns, and the sort order.`;
}
