import { type ComponentProps, type FormEvent, useId } from "react";

import {
	AlertDialogCancel,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Props for {@link FieldForm}. */
export interface FieldFormProps {
	title: string;
	/** One or two sentences below the title. */
	description?: string;
	label: string;
	/** One line below the field. */
	hint?: string;
	/** The props of the field, such as its type and its text at the start. */
	input: Omit<
		ComponentProps<typeof Input>,
		"id" | "name" | "disabled" | "aria-invalid" | "aria-describedby"
	>;
	/** The text of the submit button, at rest and while the request runs. */
	submitLabel: { idle: string; pending: string };
	/** Whether the dialog around the form is open. A closed form ignores a submit. */
	open: boolean;
	/** Whether the request runs. Both buttons are then off. */
	pending: boolean;
	/** The error below the field, or `null` for none. */
	error: string | null;
	/** Whether the error comes from the text of the field. The field is then marked. */
	invalid: boolean;
	/** Gets the value of the field. The form does not check or trim it. */
	onSubmit: (text: string) => void;
}

/**
 * The content of a dialog that asks for one text: the title, an optional
 * description, the field with its error, "Cancel", and the submit button.
 *
 * Render it inside the content of an `AlertDialog`. For a name, use `NameForm`,
 * which also checks the text.
 */
export function FieldForm({
	title,
	description,
	label,
	hint,
	input,
	submitLabel,
	open,
	pending,
	error,
	invalid,
	onSubmit,
}: FieldFormProps) {
	const id = useId();
	// The description can appear in a dialog that is already open. A screen reader does
	// not always read it then, so the field names it too.
	const describedBy = [
		description && `${id}-description`,
		hint && `${id}-hint`,
		`${id}-error`,
	]
		.filter(Boolean)
		.join(" ");

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// A closing dialog still takes a press of Enter for a moment.
		if (!open) return;
		onSubmit(String(new FormData(event.currentTarget).get("text")));
	};

	return (
		<form onSubmit={submit} noValidate className="grid gap-4">
			<AlertDialogHeader className="place-items-start text-left">
				<AlertDialogTitle className="font-serif text-xl font-normal">
					{title}
				</AlertDialogTitle>
				{description && (
					<AlertDialogDescription
						id={`${id}-description`}
						className="text-left wrap-anywhere"
					>
						{description}
					</AlertDialogDescription>
				)}
			</AlertDialogHeader>
			<Field>
				<FieldLabel htmlFor={id}>{label}</FieldLabel>
				<Input
					{...input}
					id={id}
					name="text"
					aria-invalid={invalid}
					aria-describedby={describedBy}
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
