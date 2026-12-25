import { useEffect, useRef, useState } from "react";

import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuthAction } from "@/hooks/useAuthAction";
import { InvalidSignInCode } from "@/lib/auth/errors";
import type { AuthOutcome } from "@/lib/auth/gateway";
import { parseSignInCode } from "@/lib/auth/signInCode";
import { Email } from "@/lib/domain/email";
import { FieldForm } from "./FieldForm";

/** Props for {@link ChangeEmailDialog}. */
export interface ChangeEmailDialogProps {
	/** The address of the account now. The dialog refuses it as the new one. */
	currentEmail: string;
	/** Sends a 6-digit code to the new address. The account keeps its old address. */
	onSendCode: (email: Email) => Promise<AuthOutcome>;
	/** Changes the address of the account, if `code` is the one from the mail. */
	onConfirm: (email: Email, code: string) => Promise<AuthOutcome>;
	/** Called with the new address after the change. The dialog is then closed. */
	onChanged: (email: Email) => void;
}

/**
 * The button "Change" and its dialog. The first step asks for the new address and
 * sends a code there. The second step asks for the code and changes the address.
 *
 * A failed step stays open and shows its error. While a request runs, nothing
 * closes the dialog. Each opening starts at the first step with an empty field.
 */
export function ChangeEmailDialog({
	currentEmail,
	onSendCode,
	onConfirm,
	onChanged,
}: ChangeEmailDialogProps) {
	const [open, setOpen] = useState(false);
	const [opening, setOpening] = useState(0);
	const [sentTo, setSentTo] = useState<Email | null>(null);
	const [invalid, setInvalid] = useState(false);
	const codeField = useRef<HTMLInputElement>(null);
	const { pending, error, run, showError } = useAuthAction();

	// The button that led to the second step is gone, and the focus with it.
	useEffect(() => {
		if (sentTo) codeField.current?.focus();
	}, [sentTo]);

	const changeOpen = (next: boolean) => {
		if (pending) return;
		// The reset waits for the next opening, so a closing dialog keeps its step.
		if (next) {
			setOpening(opening + 1);
			setSentTo(null);
			showError(null);
			setInvalid(false);
		}
		setOpen(next);
	};

	/** Shows `message` as an error of the text in the field. */
	const refuse = (message: string) => {
		showError(message);
		setInvalid(true);
	};

	const sendCode = async (input: string) => {
		const email = Email.tryParse(input);
		if (email === null) {
			refuse("Enter a valid email address.");
			return;
		}
		if (Email.tryParse(currentEmail)?.equals(email)) {
			refuse("This is already your email address.");
			return;
		}
		setInvalid(false);
		if (await run(() => onSendCode(email))) setSentTo(email);
	};

	const confirm = async (email: Email, input: string) => {
		const code = parseSignInCode(input);
		if (code === null) {
			refuse("Enter the 6-digit code from the mail.");
			return;
		}
		setInvalid(false);
		const isChanged = await run(async () => {
			const outcome = await onConfirm(email, code);
			setInvalid(outcome.error instanceof InvalidSignInCode);
			return outcome;
		});
		if (isChanged) {
			setOpen(false);
			onChanged(email);
		}
	};

	const state = { open, pending, error, invalid };

	return (
		<AlertDialog open={open} onOpenChange={changeOpen}>
			<AlertDialogTrigger
				render={
					<Button
						variant="outline"
						className="btn-tactile pointer-coarse:min-h-11"
					/>
				}
			>
				Change
			</AlertDialogTrigger>
			<AlertDialogContent className="max-w-[calc(100%-2rem)] data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-lg">
				{sentTo ? (
					<FieldForm
						key="code"
						{...state}
						title="Check your email"
						description={`Enter the 6-digit code we sent to ${sentTo.value}. Your old address works until you enter the code.`}
						label="Code"
						input={{
							ref: codeField,
							readOnly: pending,
							inputMode: "numeric",
							autoComplete: "one-time-code",
							placeholder: "123456",
							className: "font-monospace",
						}}
						submitLabel={{ idle: "Change email", pending: "Changing…" }}
						onSubmit={(input) => confirm(sentTo, input)}
					/>
				) : (
					<FieldForm
						key={opening}
						{...state}
						title="Change your email"
						label="New email"
						hint="We send a code to this address."
						input={{ type: "email", autoComplete: "email", readOnly: pending }}
						submitLabel={{ idle: "Send code", pending: "Sending…" }}
						onSubmit={sendCode}
					/>
				)}
			</AlertDialogContent>
		</AlertDialog>
	);
}
