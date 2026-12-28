import { type RefObject, useRef, useState } from "react";

import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { NAME_TAKEN_TEXT, useKeyAction } from "@/hooks/useKeyAction";
import type { CreatedApiKey } from "@/lib/apiKeys/gateway";
import { isSameKeyName } from "@/lib/apiKeys/sameKeyName";
import { ITEM_NAME_MAX_LENGTH, type ItemName } from "@/lib/domain/itemName";
import { NameForm } from "./NameForm";
import { NewKeyStep } from "./NewKeyStep";

/**
 * The button "Create key" and its dialog. The dialog asks for a name, creates
 * the key, and then shows the full key once. While it shows the full key, only
 * "I stored the key" closes it. It refuses a name in `takenNames` before any
 * request.
 */
export function CreateKeyDialog({
	disabled,
	takenNames = [],
	onOpen,
	onCreate,
	focusAfterCreate,
}: {
	/** Set it when the account can hold no more active keys. */
	disabled?: boolean;
	/**
	 * The names of the active keys. Upper and lower case and spaces at the ends
	 * make no difference. Leave it out when the names are not known.
	 */
	takenNames?: readonly string[];
	/** Runs when the dialog opens, for example to load the names again. */
	onOpen?: () => void;
	/** Creates the key. A rejection shows an error in the dialog. */
	onCreate: (name: ItemName) => Promise<CreatedApiKey>;
	/**
	 * Gets the focus after a request, and when the button is disabled as the
	 * dialog closes. A new key can fill the account and disable the button, also
	 * after a failed request.
	 */
	focusAfterCreate?: RefObject<HTMLElement | null>;
}) {
	const [open, setOpen] = useState(false);
	const [created, setCreated] = useState<CreatedApiKey | null>(null);
	const { pending, error, isNameTaken, run, clearError } = useKeyAction(
		// A failed request can still have created a key, and nobody saw that key.
		"The request did not work. Before you try again, close this dialog and look for the new key in the list. If it is there, revoke it.",
	);
	const hasRequested = useRef(false);

	const changeOpen = (next: boolean) => {
		if (pending || (open && created)) return;
		setCreated(null);
		clearError();
		if (next) {
			hasRequested.current = false;
			onOpen?.();
		}
		setOpen(next);
	};

	const create = async (name: ItemName) => {
		hasRequested.current = true;
		setCreated(await run(() => onCreate(name)));
	};

	const refusalOf = (name: ItemName) =>
		takenNames.some((taken) => isSameKeyName(taken, name.value))
			? NAME_TAKEN_TEXT
			: null;

	const close = () => {
		setOpen(false);
	};

	const returnFocus = () => {
		if (!focusAfterCreate || !(hasRequested.current || disabled)) return true;
		focusAfterCreate.current?.focus();
		return false;
	};

	return (
		<AlertDialog
			open={open}
			onOpenChange={changeOpen}
			onOpenChangeComplete={(isOpen) => {
				// Until the dialog is gone, it shows the step that the user left.
				if (!isOpen) setCreated(null);
			}}
		>
			<AlertDialogTrigger
				disabled={disabled}
				render={<Button className="btn-tactile pointer-coarse:min-h-11" />}
			>
				Create key
			</AlertDialogTrigger>
			<AlertDialogContent
				finalFocus={returnFocus}
				className="max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-lg"
			>
				{created ? (
					<NewKeyStep created={created} onStored={close} />
				) : (
					<NameForm
						title="Create an API key"
						submitLabel={{ idle: "Create key", pending: "Creating…" }}
						hint={`Name the place that uses the key. 1 to ${ITEM_NAME_MAX_LENGTH} characters.`}
						open={open}
						pending={pending}
						requestError={error}
						isNameRefused={isNameTaken}
						refusalOf={refusalOf}
						onSubmit={create}
					/>
				)}
			</AlertDialogContent>
		</AlertDialog>
	);
}
