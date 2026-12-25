import { type FormEvent, useId, useState } from "react";

import {
	AlertDialogCancel,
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
import { ITEM_NAME_MAX_LENGTH, ItemName } from "@/lib/domain/itemName";

/** Props for {@link NameForm}. */
export interface NameFormProps {
	title: string;
	/** The text of the submit button, at rest and while the request runs. */
	submitLabel: { idle: string; pending: string };
	/** One line below the field. */
	hint?: string;
	/** The text in the field at the start. */
	defaultName?: string;
	/** Whether the dialog around the form is open. A closed form ignores a submit. */
	open: boolean;
	/** Whether the request runs. Both buttons are then off. */
	pending: boolean;
	/**
	 * The error of the last request. An error of the name hides it. Clear it when
	 * the next request starts.
	 */
	requestError: string | null;
	/** Gets each valid name. The form keeps an invalid one and says why. */
	onSubmit: (name: ItemName) => void;
}

/**
 * The content of a dialog that asks for a name: the title, the field with its
 * errors, "Cancel", and the submit button.
 *
 * Render it inside the content of an `AlertDialog`.
 */
export function NameForm({
	title,
	submitLabel,
	hint,
	defaultName,
	open,
	pending,
	requestError,
	onSubmit,
}: NameFormProps) {
	const [nameError, setNameError] = useState<string | null>(null);
	const [wasOpen, setWasOpen] = useState(open);
	const id = useId();

	// A dialog that opens again while it closes keeps this form mounted.
	if (open !== wasOpen) {
		setWasOpen(open);
		setNameError(null);
	}

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// A closing dialog still takes a press of Enter for a moment.
		if (!open) return;
		const input = new FormData(event.currentTarget).get("name");
		const name = ItemName.tryParse(String(input));
		if (name === null) {
			setNameError(`Enter a name of 1 to ${ITEM_NAME_MAX_LENGTH} characters.`);
			return;
		}
		setNameError(null);
		onSubmit(name);
	};

	return (
		<form onSubmit={submit} noValidate className="grid gap-4">
			<AlertDialogHeader className="place-items-start text-left">
				<AlertDialogTitle className="font-serif text-xl font-normal">
					{title}
				</AlertDialogTitle>
			</AlertDialogHeader>
			<Field>
				<FieldLabel htmlFor={id}>Name</FieldLabel>
				<Input
					id={id}
					name="name"
					autoComplete="off"
					defaultValue={defaultName}
					aria-invalid={nameError !== null}
					aria-describedby={hint ? `${id}-hint ${id}-error` : `${id}-error`}
				/>
				{hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
				<FieldError id={`${id}-error`}>{nameError ?? requestError}</FieldError>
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
