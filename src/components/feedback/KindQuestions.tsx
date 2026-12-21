import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { KindDraft } from "@/lib/feedback/draft";
import {
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
	OTHER_CHOICE,
} from "@/lib/feedback/questionnaire";
import {
	MAX_CAPTURE_NOTE_LENGTH,
	MAX_NOTE_LENGTH,
} from "@/lib/feedback/report";
import { cn } from "@/lib/utils";

/** The props of {@link KindQuestions}. */
export interface KindQuestionsProps {
	kind: FeedbackKind;
	/** Whether the visitor picked the kind. The questions of an unpicked kind fold away. */
	shown: boolean;
	draft: KindDraft;
	onChange: (draft: KindDraft) => void;
	/** The problem that keeps the answer from being sent, if any. */
	problem: string | null;
}

/**
 * The guided questions of one kind: chips to pick answers, a text field when "Other" is picked,
 * a written answer with an example, and for an idea the question why. The chips come first, so a
 * visitor can answer with taps alone.
 */
export function KindQuestions({
	kind,
	shown,
	draft,
	onChange,
	problem,
}: KindQuestionsProps) {
	const questions = FEEDBACK_QUESTIONS[kind];
	const picksOther = draft.choices.includes(OTHER_CHOICE.id);
	const problemId = `feedback-${kind}-problem`;

	return (
		<Reveal shown={shown}>
			<fieldset
				className="flex flex-col gap-4 border-t border-border py-6"
				{...(problem !== null && { "aria-describedby": problemId })}
			>
				<legend className="sr-only">{questions.title}</legend>
				<p aria-hidden="true" className="text-xs text-muted-foreground">
					{questions.title}
				</p>
				<div className="flex flex-col gap-2">
					<p id={`feedback-${kind}-choices`} className="text-sm font-medium">
						{questions.choiceQuestion}
					</p>
					<ToggleGroup
						multiple
						variant="outline"
						size="sm"
						spacing={2}
						aria-labelledby={`feedback-${kind}-choices`}
						value={[...draft.choices]}
						onValueChange={(choices) => onChange({ ...draft, choices })}
						className="w-full flex-wrap"
					>
						{questions.choices.map((choice) => (
							<ToggleGroupItem
								key={choice.id}
								value={choice.id}
								className="rounded-full px-3"
							>
								{choice.label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					<Reveal shown={picksOther}>
						<Input
							aria-label={`Other: ${questions.choiceQuestion}`}
							placeholder="Describe it"
							maxLength={MAX_CAPTURE_NOTE_LENGTH}
							value={draft.other}
							onChange={(event) =>
								onChange({ ...draft, other: event.target.value })
							}
						/>
					</Reveal>
				</div>
				<div className="flex flex-col gap-2">
					<Label htmlFor={`feedback-${kind}-detail`}>
						{questions.detailQuestion}
					</Label>
					<Textarea
						id={`feedback-${kind}-detail`}
						rows={3}
						maxLength={MAX_NOTE_LENGTH}
						placeholder={questions.detailHint}
						value={draft.detail}
						onChange={(event) =>
							onChange({ ...draft, detail: event.target.value })
						}
					/>
				</div>
				{questions.reasonQuestion === null ? null : (
					<div className="flex flex-col gap-2">
						<Label htmlFor={`feedback-${kind}-reason`}>
							{questions.reasonQuestion}
						</Label>
						<Textarea
							id={`feedback-${kind}-reason`}
							rows={2}
							maxLength={MAX_NOTE_LENGTH}
							placeholder={questions.reasonHint ?? ""}
							value={draft.reason}
							onChange={(event) =>
								onChange({ ...draft, reason: event.target.value })
							}
						/>
					</div>
				)}
				{problem === null ? null : (
					<p id={problemId} className="text-xs text-destructive">
						{problem}
					</p>
				)}
			</fieldset>
		</Reveal>
	);
}

/**
 * Folds its content away when `shown` is false. The height animates through the grid rows, and
 * folded content leaves the tab order.
 */
export function Reveal({
	shown,
	children,
}: {
	shown: boolean;
	children: ReactNode;
}) {
	return (
		<div
			className={cn(
				"grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
				shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
			)}
			{...(!shown && { inert: true })}
		>
			{/* The padding keeps the focus ring of a chip inside the clip. */}
			<div className="-mx-1 min-h-0 overflow-hidden px-1">{children}</div>
		</div>
	);
}
