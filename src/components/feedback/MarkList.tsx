import { X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
	type DraftMark,
	givenName,
	markTitle,
	pageName,
} from "@/lib/feedback/marks";
import { FEEDBACK_QUESTIONS } from "@/lib/feedback/questionnaire";

import { KindIcon } from "./KindIcon";
import { NameField } from "./NameField";
import { ScreenshotThumbnail } from "./ScreenshotField";

/** The props of {@link MarkList}. */
export interface MarkListProps {
	/** The marks of the draft, in the order the visitor made them. */
	marks: readonly DraftMark[];
	/** Called with the new list when the visitor renames or removes a mark. */
	onChange: (marks: readonly DraftMark[]) => void;
}

/**
 * The marks of a report, grouped by page. Each mark shows its screenshot, the icon of its kind,
 * its name, and the note of the visitor. A click on the name renames the mark.
 */
export function MarkList({ marks, onChange }: MarkListProps) {
	const numbered = marks.map((mark, index) => ({ mark, number: index + 1 }));
	const pages = [...new Set(marks.map((mark) => pageName(mark.page)))];
	return (
		<div className="flex flex-col gap-8">
			{pages.map((page) => {
				const onPage = numbered.filter(
					({ mark }) => pageName(mark.page) === page,
				);
				return (
					<section key={page} aria-label={`Marks on ${page}`}>
						<div className="flex items-baseline justify-between gap-4 border-b-2 border-foreground pb-2 text-sm text-muted-foreground">
							<h3 className="font-sans text-sm font-normal text-muted-foreground">
								{page}
							</h3>
							<span>
								{onPage.length === 1 ? "1 mark" : `${onPage.length} marks`}
							</span>
						</div>
						<ul className="flex flex-col divide-y divide-border border-b border-border">
							{onPage.map(({ mark, number }) => (
								<MarkRow
									key={mark.id}
									mark={mark}
									number={number}
									onRename={(name) =>
										onChange(
											marks.map((other) =>
												other.id === mark.id ? { ...other, name } : other,
											),
										)
									}
									onRemove={() =>
										onChange(marks.filter((other) => other.id !== mark.id))
									}
								/>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

function MarkRow({
	mark,
	number,
	onRename,
	onRemove,
}: {
	mark: DraftMark;
	number: number;
	onRename: (name: string) => void;
	onRemove: () => void;
}) {
	// The text of the field while it has the focus, so an empty field stays empty until the visitor
	// leaves it.
	const [typed, setTyped] = useState<string | null>(null);
	return (
		<li className="flex items-start gap-4 py-4">
			{mark.image === null ? null : <ScreenshotThumbnail image={mark.image} />}
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<div className="flex min-w-0 items-center gap-2">
					{mark.kind === null ? null : (
						<KindIcon
							kind={mark.kind}
							label={FEEDBACK_QUESTIONS[mark.kind].shortTitle}
						/>
					)}
					<NameField
						label={`Name of mark ${number}`}
						name={typed ?? markTitle(mark, number)}
						defaultName={markTitle({ ...mark, name: "" }, number)}
						onChange={(name) => {
							setTyped(name);
							onRename(givenName(name, mark, number));
						}}
						onDone={(field) => field.blur()}
						onBlur={() => setTyped(null)}
					/>
				</div>
				<p className="text-sm break-words whitespace-pre-line text-muted-foreground">
					{mark.note}
				</p>
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				aria-label={`Remove mark ${number}, ${markTitle(mark, number)}`}
				onClick={onRemove}
			>
				<X />
			</Button>
		</li>
	);
}
