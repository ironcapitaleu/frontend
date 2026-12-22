import { ImagePlusIcon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	MAX_CAPTURE_NOTE_LENGTH,
	MAX_CAPTURES,
	SCREENSHOT_TYPES,
} from "@/lib/feedback/report";
import { carriesFiles, type DraftScreenshot } from "@/lib/feedback/screenshots";
import { cn } from "@/lib/utils";

/** The props of {@link ScreenshotField}. */
export interface ScreenshotFieldProps {
	readonly screenshots: readonly DraftScreenshot[];
	/** Takes the images the visitor chose, in their order. */
	readonly onAdd: (images: readonly Blob[]) => void;
	/** Takes the screenshots after a note changed or a screenshot was removed. */
	readonly onChange: (screenshots: readonly DraftScreenshot[]) => void;
	/** Why the last images stayed out, or `null`. */
	readonly problem: string | null;
	/** Whether images are still being added. The send waits for them. */
	readonly isAdding: boolean;
}

/**
 * The screenshots of a report: a zone that opens the file picker and lights up while a file is
 * dragged over it, and one row per screenshot with a thumbnail, a note and a remove button. The
 * zone hides once the report holds `MAX_CAPTURES` screenshots. The panel handles a paste or a
 * drop anywhere in it, so a drop beside the zone does not open the image in the tab.
 */
export function ScreenshotField({
	screenshots,
	onAdd,
	onChange,
	problem,
	isAdding,
}: ScreenshotFieldProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [isDragging, setIsDragging] = useState(false);
	const problemId = useId();

	return (
		<div className="flex flex-col gap-2">
			<p className="text-sm font-medium">
				Screenshots{" "}
				<span className="font-normal text-muted-foreground">(optional)</span>
			</p>
			{screenshots.length < MAX_CAPTURES ? (
				<Button
					type="button"
					variant="outline"
					className={cn(
						"btn-tactile h-auto w-full flex-col gap-1 border-dashed py-4 font-normal whitespace-normal text-muted-foreground",
						isDragging && "border-ring bg-accent",
					)}
					onClick={() => inputRef.current?.click()}
					onDragOver={(event) => {
						if (carriesFiles(event.dataTransfer)) {
							setIsDragging(true);
						}
					}}
					onDragLeave={() => setIsDragging(false)}
					onDrop={() => setIsDragging(false)}
					{...(problem === null ? {} : { "aria-describedby": problemId })}
				>
					<span className="flex items-center gap-2 text-foreground">
						<ImagePlusIcon aria-hidden />
						Paste, drop or choose a screenshot
					</span>
					<span className="text-xs">
						Up to {MAX_CAPTURES}. Mark what looks wrong before you take it.
					</span>
				</Button>
			) : null}
			<input
				ref={inputRef}
				type="file"
				accept={SCREENSHOT_TYPES.join(",")}
				multiple
				hidden
				data-testid="screenshot-input"
				onChange={(event) => {
					onAdd([...(event.target.files ?? [])]);
					event.target.value = "";
				}}
			/>
			{isAdding ? (
				<p className="text-xs text-muted-foreground" role="status">
					Adding the screenshot…
				</p>
			) : null}
			{problem === null ? null : (
				<p id={problemId} className="text-xs text-destructive" role="status">
					{problem}
				</p>
			)}
			{screenshots.length === 0 ? null : (
				<ul className="flex flex-col gap-2">
					{screenshots.map((screenshot, index) => (
						<li key={screenshot.id} className="flex items-center gap-3">
							<ScreenshotThumbnail image={screenshot.image} />
							<Input
								aria-label={`Note for screenshot ${index + 1}`}
								maxLength={MAX_CAPTURE_NOTE_LENGTH}
								placeholder="What should we look at?"
								value={screenshot.note}
								onChange={(event) =>
									onChange(
										screenshots.map((other) =>
											other.id === screenshot.id
												? { ...other, note: event.target.value }
												: other,
										),
									)
								}
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="btn-tactile size-11"
								aria-label={`Remove screenshot ${index + 1}`}
								onClick={() =>
									onChange(
										screenshots.filter((other) => other.id !== screenshot.id),
									)
								}
							>
								<XIcon aria-hidden />
							</Button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

/** A small preview of one screenshot. Its object URL lives as long as the preview. */
export function ScreenshotThumbnail({ image }: { readonly image: Blob }) {
	const [url, setUrl] = useState<string | null>(null);

	useEffect(() => {
		const objectUrl = URL.createObjectURL(image);
		setUrl(objectUrl);
		return () => URL.revokeObjectURL(objectUrl);
	}, [image]);

	return (
		<div className="h-10 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
			{url === null ? null : (
				<img src={url} alt="" className="size-full object-cover" />
			)}
		</div>
	);
}
