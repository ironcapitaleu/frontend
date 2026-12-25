import { type FormEvent, type RefObject, useId, useRef, useState } from "react";

import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import type { RenameResult } from "@/hooks/useSavedScreens";
import { ITEM_NAME_MAX_LENGTH, ItemName } from "@/lib/domain/itemName";
import type { SavedScreen } from "@/lib/savedItems/gateway";

/**
 * The dialog that asks for the new name of a saved screen. While the request runs,
 * nothing closes the dialog. If the request fails, the dialog stays open with the
 * text of the user and shows an error. If the screen is gone, the dialog closes
 * and a toast says so.
 *
 * Render it outside the row of the screen. If the screen is gone, the list removes
 * that row.
 */
export function RenameScreenDialog({
	screen,
	open,
	onOpenChange,
	onRename,
	focusAfterGone,
}: {
	screen: SavedScreen;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Sends the new name. It resolves `failed` for a failed request and never rejects. */
	onRename: (screen: SavedScreen, name: ItemName) => Promise<RenameResult>;
	/** Gets the focus when the screen is gone, because its button goes away. */
	focusAfterGone: RefObject<HTMLElement | null>;
}) {
	const [pending, setPending] = useState(false);
	const [nameError, setNameError] = useState<string | null>(null);
	const [requestError, setRequestError] = useState<string | null>(null);
	const isGone = useRef(false);
	const id = useId();

	const clearErrors = () => {
		setNameError(null);
		setRequestError(null);
	};

	const changeOpen = (next: boolean) => {
		if (pending) return;
		clearErrors();
		onOpenChange(next);
	};

	const rename = async (event: FormEvent<HTMLFormElement>) => {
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
		const result = await onRename(screen, name);
		setPending(false);
		if (result === "failed") {
			setRequestError("The request did not work. Try again.");
			return;
		}
		isGone.current = result === "gone";
		onOpenChange(false);
		if (isGone.current) toast.error(`“${screen.name}” is no longer saved.`);
		else toast.success(`The screen is now called “${name.value}”.`);
	};

	const returnFocus = () => {
		if (!isGone.current) return true;
		isGone.current = false;
		// A returned element does not work here. Base UI moves the focus on to the
		// first button in it.
		focusAfterGone.current?.focus({ preventScroll: true });
		return false;
	};

	return (
		<AlertDialog open={open} onOpenChange={changeOpen}>
			<AlertDialogContent finalFocus={returnFocus}>
				<form onSubmit={rename} noValidate className="grid gap-4">
					<AlertDialogHeader className="place-items-start text-left">
						<AlertDialogTitle className="font-serif text-xl font-normal">
							Rename this screen
						</AlertDialogTitle>
					</AlertDialogHeader>
					<Field>
						<FieldLabel htmlFor={id}>Name</FieldLabel>
						<Input
							id={id}
							name="name"
							autoComplete="off"
							defaultValue={screen.name}
							aria-invalid={nameError !== null}
							aria-describedby={`${id}-error`}
						/>
						<FieldError id={`${id}-error`}>
							{nameError ?? requestError}
						</FieldError>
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
							{pending ? "Renaming…" : "Rename"}
						</Button>
					</AlertDialogFooter>
				</form>
			</AlertDialogContent>
		</AlertDialog>
	);
}
