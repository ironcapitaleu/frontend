import { useState } from "react";

import { ITEM_NAME_MAX_LENGTH, ItemName } from "@/lib/domain/itemName";
import { FieldForm, type FieldFormProps } from "./FieldForm";

/** Props for {@link NameForm}. */
export interface NameFormProps
	extends Pick<
		FieldFormProps,
		"title" | "submitLabel" | "hint" | "open" | "pending"
	> {
	/** The text in the field at the start. */
	defaultName?: string;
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
	defaultName,
	open,
	requestError,
	onSubmit,
	...form
}: NameFormProps) {
	const [nameError, setNameError] = useState<string | null>(null);
	const [wasOpen, setWasOpen] = useState(open);

	// A dialog that opens again while it closes keeps this form mounted.
	if (open !== wasOpen) {
		setWasOpen(open);
		setNameError(null);
	}

	const submit = (text: string) => {
		const name = ItemName.tryParse(text);
		if (name === null) {
			setNameError(`Enter a name of 1 to ${ITEM_NAME_MAX_LENGTH} characters.`);
			return;
		}
		setNameError(null);
		onSubmit(name);
	};

	return (
		<FieldForm
			{...form}
			label="Name"
			input={{ autoComplete: "off", defaultValue: defaultName }}
			open={open}
			error={nameError ?? requestError}
			invalid={nameError !== null}
			onSubmit={submit}
		/>
	);
}
