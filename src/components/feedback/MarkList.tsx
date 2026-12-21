import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { DraftMark } from "@/lib/feedback/marks";

import { ScreenshotThumbnail } from "./ScreenshotField";

/** The props of {@link MarkList}. */
export interface MarkListProps {
	/** The marks of the draft, in the order the visitor made them. */
	marks: readonly DraftMark[];
	/** Called when the visitor asks to mark the page. */
	onMark: () => void;
	/** Called with the new list when the visitor removes a mark. */
	onChange: (marks: readonly DraftMark[]) => void;
}

/**
 * The marks of a report in the feedback panel: a button that starts feedback mode, and each
 * saved mark with its number, where it sits, and what the visitor expected.
 */
export function MarkList({ marks, onMark, onChange }: MarkListProps) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between gap-4">
				<p className="text-sm font-medium">
					Marks on the page{" "}
					<span className="font-normal text-muted-foreground">(optional)</span>
				</p>
				<Button
					type="button"
					variant="outline"
					className="btn-tactile"
					onClick={onMark}
				>
					{marks.length === 0 ? "Mark on the page" : "Add a mark"}
				</Button>
			</div>
			{marks.length === 0 ? (
				<p className="text-xs text-muted-foreground">
					Point at a value that looks wrong, and say what you expected.
				</p>
			) : (
				<ol className="flex flex-col divide-y divide-border">
					{marks.map((mark, index) => (
						<li key={mark.id} className="flex items-start gap-3 py-2">
							<span className="mt-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-sm bg-foreground px-1 font-monospace text-[11px] leading-none text-background">
								{index + 1}
							</span>
							{mark.image === null ? null : (
								<ScreenshotThumbnail image={mark.image} />
							)}
							<span className="flex min-w-0 flex-1 flex-col gap-0.5">
								<span className="truncate text-xs text-muted-foreground">
									{[mark.label, mark.value]
										.filter((part) => part !== "")
										.join(" · ") || mark.page}
								</span>
								<span className="text-sm break-words">{mark.note}</span>
							</span>
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-label={`Remove mark ${index + 1}`}
								onClick={() =>
									onChange(marks.filter((other) => other.id !== mark.id))
								}
							>
								<X />
							</Button>
						</li>
					))}
				</ol>
			)}
		</div>
	);
}
