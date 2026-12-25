import { type FormEvent, useEffect, useId, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { countActiveFilters } from "@/components/screener/screener.logic";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { savingOfState } from "@/lib/auth/returnPath";
import { ITEM_NAME_MAX_LENGTH, ItemName } from "@/lib/domain/itemName";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import type { ScreenSettings } from "@/lib/savedItems/screenSettings";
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
	const [nameError, setNameError] = useState<string | null>(null);
	const [saveError, setSaveError] = useState<string | null>(null);
	const id = useId();
	const location = useLocation();
	const navigate = useNavigate();

	const clearErrors = () => {
		setNameError(null);
		setSaveError(null);
	};

	const changeOpen = (next: boolean) => {
		if (pending) return;
		clearErrors();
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

	const save = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// A closing dialog still takes a press of Enter for a moment.
		if (!open || pending) return;
		clearErrors();
		const input = new FormData(event.currentTarget).get("name");
		const name = ItemName.tryParse(String(input));
		if (name === null) {
			setNameError(`Enter a name of 1 to ${ITEM_NAME_MAX_LENGTH} characters.`);
			return;
		}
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
				<form onSubmit={save} noValidate className="grid gap-4">
					<AlertDialogHeader className="place-items-start text-left">
						<AlertDialogTitle className="font-serif text-xl font-normal">
							Save this screen
						</AlertDialogTitle>
					</AlertDialogHeader>
					<Field>
						<FieldLabel htmlFor={id}>Name</FieldLabel>
						<Input
							id={id}
							name="name"
							autoComplete="off"
							aria-invalid={nameError !== null}
							aria-describedby={`${id}-hint ${id}-error`}
						/>
						<FieldDescription id={`${id}-hint`}>
							{summaryOf(settings)}
						</FieldDescription>
						<FieldError id={`${id}-error`}>{nameError ?? saveError}</FieldError>
					</Field>
					<AlertDialogFooter>
						<AlertDialogCancel
							className="btn-tactile pointer-coarse:min-h-11"
							disabled={pending}
						>
							Cancel
						</AlertDialogCancel>
						<Button
							type="submit"
							className="btn-tactile pointer-coarse:min-h-11"
							disabled={pending}
						>
							{pending ? "Saving…" : "Save screen"}
						</Button>
					</AlertDialogFooter>
				</form>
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
