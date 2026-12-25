import { type FormEvent, useId, useState } from "react";
import { Link } from "react-router";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TextLink } from "@/components/ui/text";
import { FailedAccountDeletion } from "@/lib/account/errors";

type Failure = "unchanged" | "unknown";

/**
 * The dialog that asks before the deletion of the account. It says what the
 * deletion removes. "Delete account" works once the user typed their email, or
 * `delete` for an account without an email. Upper and lower case count as the same.
 *
 * While the request runs, nothing closes the dialog. After a failure, it stays open
 * and says whether the account is unchanged or the result is unknown. The button then
 * says "Try again".
 */
export function DeleteAccountDialog({
	email,
	open,
	onOpenChange,
	onDelete,
}: {
	email: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/**
	 * Deletes the account. A rejection with a {@link FailedAccountDeletion} means that
	 * nothing changed.
	 */
	onDelete: () => Promise<void>;
}) {
	const [typed, setTyped] = useState("");
	const [pending, setPending] = useState(false);
	const [failure, setFailure] = useState<Failure | null>(null);
	const id = useId();

	const phrase = email ?? "delete";
	const isConfirmed = typed.trim().toLowerCase() === phrase.toLowerCase();

	const changeOpen = (next: boolean) => {
		if (pending) return;
		setTyped("");
		setFailure(null);
		onOpenChange(next);
	};

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// The disabled submit button also blocks Enter, so the email is confirmed here.
		setFailure(null);
		setPending(true);
		try {
			await onDelete();
			setTyped("");
		} catch (error) {
			setFailure(
				error instanceof FailedAccountDeletion ? "unchanged" : "unknown",
			);
		} finally {
			setPending(false);
		}
	};

	return (
		<AlertDialog open={open} onOpenChange={changeOpen}>
			<AlertDialogContent>
				<form onSubmit={submit} noValidate className="grid gap-4">
					<AlertDialogHeader className="place-items-start text-left">
						<AlertDialogTitle className="font-serif text-xl font-normal">
							Delete your account?
						</AlertDialogTitle>
						<AlertDialogDescription className="text-left">
							You cannot undo this.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<ul className="list-disc pl-5 text-left text-base marker:text-destructive">
						<li>Your saved companies and screens are deleted.</li>
						<li>Your API keys stop within 60 seconds.</li>
						<li>A paid plan ends today. Paddle takes no more payments.</li>
					</ul>
					{failure && <FailureAlert failure={failure} />}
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
							Keep account
						</AlertDialogCancel>
						<Button
							type="submit"
							variant="destructive"
							className="btn-tactile pointer-coarse:min-h-11"
							disabled={!isConfirmed || pending}
						>
							{pending ? "Deleting…" : failure ? "Try again" : "Delete account"}
						</Button>
					</AlertDialogFooter>
				</form>
			</AlertDialogContent>
		</AlertDialog>
	);
}

function FailureAlert({ failure }: { failure: Failure }) {
	return (
		<Alert variant="destructive" className="text-left">
			<AlertTitle>
				{failure === "unchanged"
					? "Your account was not deleted."
					: "We do not know if the deletion worked."}
			</AlertTitle>
			<AlertDescription className="text-left">
				{failure === "unchanged" && "Nothing changed. "}Try again, or{" "}
				<TextLink render={<Link to="/contact" />}>write to us</TextLink> if it
				fails again.
			</AlertDescription>
		</Alert>
	);
}
