import { type RefObject, useRef, useState } from "react";

import { AlertDialog, AlertDialogContent } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/sonner";
import type { RenameResult } from "@/hooks/useSavedScreens";
import type { ItemName } from "@/lib/domain/itemName";
import type { SavedScreen } from "@/lib/savedItems/gateway";
import { NameForm } from "./NameForm";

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
	const [requestError, setRequestError] = useState<string | null>(null);
	const isGone = useRef(false);

	const changeOpen = (next: boolean) => {
		if (pending) return;
		setRequestError(null);
		onOpenChange(next);
	};

	const rename = async (name: ItemName) => {
		setRequestError(null);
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
				<NameForm
					title="Rename this screen"
					submitLabel={{ idle: "Rename", pending: "Renaming…" }}
					defaultName={screen.name}
					open={open}
					pending={pending}
					requestError={requestError}
					onSubmit={rename}
				/>
			</AlertDialogContent>
		</AlertDialog>
	);
}
