import { Pencil } from "lucide-react";

import { MAX_MARK_TEXT_LENGTH } from "@/lib/feedback/report";

/** The props of {@link NameField}. */
export interface NameFieldProps {
	/** Names the field for a screen reader. */
	label: string;
	/** The name in the field. */
	name: string;
	/** The name that the mark keeps when the field is empty. */
	defaultName: string;
	onChange: (name: string) => void;
	/** Called with the field when Enter ends the name. */
	onDone: (field: HTMLInputElement) => void;
	/** Called when the field loses the focus. */
	onBlur?: () => void;
}

/** The name of a mark. It reads as a title, and a click on it edits it. The pencil lights up under the mouse. */
export function NameField({
	label,
	name,
	defaultName,
	onChange,
	onDone,
	onBlur,
}: NameFieldProps) {
	return (
		<label className="group/name flex cursor-text items-center gap-1 border-b border-transparent focus-within:border-foreground">
			{/* A hidden copy of the name sets the width of the field, so the pencil follows the text. */}
			<span className="inline-grid min-w-0 text-base font-semibold">
				<span
					aria-hidden="true"
					className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre"
				>
					{name || defaultName}
				</span>
				<input
					type="text"
					// Without a size, a field is at least twenty characters wide.
					size={1}
					aria-label={label}
					autoComplete="off"
					maxLength={MAX_MARK_TEXT_LENGTH}
					placeholder={defaultName}
					value={name}
					onBlur={onBlur}
					onChange={(event) => onChange(event.target.value)}
					onKeyDown={(event) => {
						// Enter also confirms a word of an input method, such as a Japanese one.
						if (
							event.key === "Enter" &&
							!event.metaKey &&
							!event.ctrlKey &&
							!event.nativeEvent.isComposing
						) {
							event.preventDefault();
							onDone(event.currentTarget);
						}
					}}
					className="col-start-1 row-start-1 w-full min-w-0 bg-transparent text-ellipsis outline-none placeholder:text-muted-foreground"
				/>
			</span>
			<span
				aria-hidden="true"
				data-slot="name-pencil"
				className="flex-none rounded-sm p-1 text-muted-foreground transition-colors group-hover/name:bg-accent group-hover/name:text-accent-foreground"
			>
				<Pencil className="size-3.5" />
			</span>
		</label>
	);
}
