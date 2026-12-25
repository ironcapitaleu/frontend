import {
	type ComponentProps,
	type FormEvent,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";

import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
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
import { useAuthAction } from "@/hooks/useAuthAction";
import type { AuthOutcome } from "@/lib/auth/gateway";
import { parseSignInCode } from "@/lib/auth/signInCode";
import { Email } from "@/lib/domain/email";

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
	const { pending, error, run, showError } = useAuthAction();

	const changeOpen = (next: boolean) => {
		if (pending) return;
		// The reset waits for the next opening, so a closing dialog keeps its step.
		if (next) {
			setOpening(opening + 1);
			setSentTo(null);
			showError(null);
		}
		setOpen(next);
	};

	const sendCode = async (input: string) => {
		const email = Email.tryParse(input);
		if (email === null) {
			showError("Enter a valid email address.");
			return;
		}
		if (Email.tryParse(currentEmail)?.equals(email)) {
			showError("This is already your email address.");
			return;
		}
		if (await run(() => onSendCode(email))) setSentTo(email);
	};

	const confirm = async (email: Email, input: string) => {
		const code = parseSignInCode(input);
		if (code === null) {
			showError("Enter the 6-digit code from the mail.");
			return;
		}
		if (await run(() => onConfirm(email, code))) {
			setOpen(false);
			onChanged(email);
		}
	};

	const state = { open, pending, error };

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
			<AlertDialogContent>
				{sentTo ? (
					<Step
						key={`code-${opening}`}
						{...state}
						title="Check your email"
						description={`Enter the 6-digit code we sent to ${sentTo.value}. Your old address works until then.`}
						label="Code"
						input={{
							inputMode: "numeric",
							autoComplete: "one-time-code",
							placeholder: "123456",
							className: "font-monospace",
						}}
						submitLabel={{ idle: "Change email", pending: "Changing…" }}
						onSubmit={(input) => confirm(sentTo, input)}
					/>
				) : (
					<Step
						key={`email-${opening}`}
						{...state}
						title="Change your email"
						label="New email"
						hint="We send a code to this address."
						input={{ type: "email", autoComplete: "email" }}
						submitLabel={{ idle: "Send code", pending: "Sending…" }}
						onSubmit={sendCode}
					/>
				)}
			</AlertDialogContent>
		</AlertDialog>
	);
}

/** One step of the dialog: a title, one field with its error, and two buttons. */
function Step({
	title,
	description,
	label,
	hint,
	input,
	submitLabel,
	open,
	pending,
	error,
	onSubmit,
}: {
	title: string;
	description?: string;
	label: string;
	/** One line below the field. */
	hint?: string;
	input: ComponentProps<typeof Input>;
	/** The text of the submit button, at rest and while the request runs. */
	submitLabel: { idle: string; pending: string };
	open: boolean;
	pending: boolean;
	error: string | null;
	/** Gets the text of the field. */
	onSubmit: (input: string) => void;
}) {
	const field = useRef<HTMLInputElement>(null);
	const id = useId();

	// The button that led to this step is gone, and the focus with it.
	useEffect(() => field.current?.focus(), []);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// A closing dialog still takes a press of Enter for a moment.
		if (open) onSubmit(field.current?.value ?? "");
	};

	return (
		<form onSubmit={submit} noValidate className="grid gap-4">
			<AlertDialogHeader className="place-items-start text-left">
				<AlertDialogTitle className="font-serif text-xl font-normal">
					{title}
				</AlertDialogTitle>
				{description && (
					<AlertDialogDescription className="text-left wrap-anywhere">
						{description}
					</AlertDialogDescription>
				)}
			</AlertDialogHeader>
			<Field>
				<FieldLabel htmlFor={id}>{label}</FieldLabel>
				<Input
					{...input}
					ref={field}
					id={id}
					readOnly={pending}
					aria-invalid={error !== null}
					aria-describedby={hint ? `${id}-hint ${id}-error` : `${id}-error`}
				/>
				{hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
				<FieldError id={`${id}-error`}>{error}</FieldError>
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
					{pending ? submitLabel.pending : submitLabel.idle}
				</Button>
			</AlertDialogFooter>
		</form>
	);
}
