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

/**
 * The name of a mark. It reads as a title, and a click on it edits it. A line
 * shows under it on hover. Below 768 px, and on each touch screen, the text has
 * 18 px, because iOS Safari zooms in on a field below 16 px.
 */
export function NameField({
	label,
	name,
	defaultName,
	onChange,
	onDone,
	onBlur,
}: NameFieldProps) {
	return (
		<label className="block w-full min-w-0 border-b border-transparent text-xl font-semibold md:text-base pointer-coarse:text-xl focus-within:border-foreground not-focus-within:hover:border-border">
			<input
				type="text"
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
				className="w-full min-w-0 bg-transparent text-ellipsis outline-none placeholder:text-muted-foreground"
			/>
		</label>
	);
}
