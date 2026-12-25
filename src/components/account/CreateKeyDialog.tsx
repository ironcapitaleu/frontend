import { type FormEvent, type RefObject, useId, useRef, useState } from "react";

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
import { useKeyAction } from "@/hooks/useKeyAction";
import type { CreatedApiKey } from "@/lib/apiKeys/gateway";
import { ITEM_NAME_MAX_LENGTH, ItemName } from "@/lib/domain/itemName";
import { NewKeyStep } from "./NewKeyStep";

/**
 * The button "Create key" and its dialog. The dialog asks for a name, creates
 * the key, and then shows the full key once. While it shows the full key, only
 * "I stored the key" closes it.
 */
export function CreateKeyDialog({
	disabled,
	onCreate,
	focusAfterCreate,
}: {
	/** Set it when the account can hold no more active keys. */
	disabled?: boolean;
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
	const [nameError, setNameError] = useState<string | null>(null);
	const { pending, error, run, clearError } = useKeyAction(
		// A failed request can still have created a key, and nobody saw that key.
		"The request did not work. Before you try again, close this dialog and look for the new key in the list. If it is there, revoke it.",
	);
	const hasRequested = useRef(false);
	const id = useId();

	const changeOpen = (next: boolean) => {
		if (pending || (open && created)) return;
		setCreated(null);
		clearError();
		setNameError(null);
		if (next) hasRequested.current = false;
		setOpen(next);
	};

	const create = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// A closing dialog still takes a press of Enter for a moment.
		if (!open || pending) return;
		const input = new FormData(event.currentTarget).get("name");
		const name = ItemName.tryParse(String(input));
		if (name === null) {
			clearError();
			setNameError(`Enter a name of 1 to ${ITEM_NAME_MAX_LENGTH} characters.`);
			return;
		}
		setNameError(null);
		hasRequested.current = true;
		setCreated(await run(() => onCreate(name)));
	};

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
				className="max-w-[calc(100%-2rem)] data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-lg"
			>
				{created ? (
					<NewKeyStep created={created} onStored={close} />
				) : (
					<form onSubmit={create} noValidate className="grid gap-4">
						<AlertDialogHeader className="place-items-start text-left">
							<AlertDialogTitle className="font-serif text-xl font-normal">
								Create an API key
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
								Name the place that uses the key. 1 to {ITEM_NAME_MAX_LENGTH}{" "}
								characters.
							</FieldDescription>
							<FieldError id={`${id}-error`}>{nameError ?? error}</FieldError>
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
								{pending ? "Creating…" : "Create key"}
							</Button>
						</AlertDialogFooter>
					</form>
				)}
			</AlertDialogContent>
		</AlertDialog>
	);
}
