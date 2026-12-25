import { type FormEvent, useId, useState } from "react";

import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { FailedAccountDeletion } from "@/lib/account/errors";
import type { AccountGateway } from "@/lib/account/gateway";
import { DeletionFailure } from "./DeletionFailure";

/** Props for {@link DeleteAccountDialog}. */
export interface DeleteAccountDialogProps {
	/** The email that the user types to confirm, or `null` for an account without one. */
	email: string | null;
	gateway: AccountGateway;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Called once the account is gone. End the session of this device here. */
	onDeleted: () => void;
}

/**
 * The dialog that asks before the deletion of the account. It says what the
 * deletion removes. "Delete account" works once the user typed their email, or
 * `delete` for an account without an email. Upper and lower case count as the same.
 *
 * While the request runs, nothing closes the dialog. After a failure, it stays open,
 * says whether the account is unchanged, and offers another try.
 */
export function DeleteAccountDialog({
	email,
	gateway,
	open,
	onOpenChange,
	onDeleted,
}: DeleteAccountDialogProps) {
	const [typed, setTyped] = useState("");
	const [pending, setPending] = useState(false);
	const [failure, setFailure] = useState<{ error: unknown } | null>(null);
	const [wasOpen, setWasOpen] = useState(open);
	const id = useId();

	// The reset waits for the next opening, so a closing dialog keeps its message.
	if (open !== wasOpen) {
		setWasOpen(open);
		if (open) setFailure(null);
	}

	// An empty email must not match the empty field.
	const phrase = email || "delete";
	const isConfirmed = typed.trim().toLowerCase() === phrase.toLowerCase();
	const isUnknown =
		failure !== null && !(failure.error instanceof FailedAccountDeletion);

	const close = () => {
		setTyped("");
		onOpenChange(false);
	};

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// The disabled submit button also blocks Enter, so the email is confirmed here.
		setFailure(null);
		setPending(true);
		try {
			await gateway.deleteAccount();
		} catch (error) {
			setFailure({ error });
			return;
		} finally {
			setPending(false);
		}
		close();
		onDeleted();
	};

	return (
		<AlertDialog open={open} onOpenChange={() => !pending && close()}>
			<AlertDialogContent>
				<form onSubmit={submit} noValidate className="grid gap-4">
					<AlertDialogHeader className="place-items-start text-left">
						<AlertDialogTitle className="font-serif text-xl font-normal">
							Delete your account?
						</AlertDialogTitle>
						<AlertDialogDescription
							render={<div />}
							className="grid gap-4 text-left"
						>
							<span>You cannot undo this.</span>
							<ul className="list-disc pl-5 text-base text-foreground marker:text-destructive">
								<li>Your saved companies and screens are deleted.</li>
								<li>Your API keys stop working within 60 seconds.</li>
								<li>
									A paid plan ends at once. Paddle takes no more payments.
								</li>
							</ul>
						</AlertDialogDescription>
					</AlertDialogHeader>
					{failure && <DeletionFailure error={failure.error} />}
					<Field>
						<FieldLabel htmlFor={id} className="wrap-anywhere">
							Type {phrase} to confirm
						</FieldLabel>
						<Input
							id={id}
							value={typed}
							onChange={(event) => setTyped(event.target.value)}
							autoComplete="off"
							autoCapitalize="none"
							spellCheck={false}
							readOnly={pending}
						/>
					</Field>
					<AlertDialogFooter>
						<AlertDialogCancel
							className="btn-tactile pointer-coarse:min-h-11"
							disabled={pending}
						>
							{isUnknown ? "Close" : "Keep account"}
						</AlertDialogCancel>
						<PendingButton
							type="submit"
							variant="destructive"
							disabled={!isConfirmed || pending}
							// Without the confirmation, Tab skips the button.
							focusableWhenDisabled={pending}
						>
							{pending ? "Deleting…" : failure ? "Try again" : "Delete account"}
						</PendingButton>
					</AlertDialogFooter>
				</form>
			</AlertDialogContent>
		</AlertDialog>
	);
}
