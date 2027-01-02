import { Download } from "lucide-react";
import * as React from "react";

import { PendingButton } from "@/components/ui/pending-button";
import { loadToast } from "@/components/ui/sonner/loadToast";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { drawPng, type PngCamera } from "@/lib/drawPng";
import { log } from "@/lib/log/log";
import { saveFile } from "@/lib/saveFile";
import { cn } from "@/lib/utils";
import { TALL_BUTTON } from "./cardControls";

/** The message when the browser cannot make the image. */
export const FAILED_IMAGE = "The image did not save. Try again.";

/** The name of the button, for a screen reader and in the tooltip. */
const NAME = "Save as image";

/** Props for {@link SaveImageButton}. */
export interface SaveImageButtonProps {
	/** Builds the picture. The button calls it on a click, so the page loads nothing for it before. */
	image: () => Promise<React.ReactElement>;
	/** The name of the file, such as `AAPL-revenue-by-segment.png`. */
	fileName: string;
	/** Draws the picture. Defaults to {@link drawPng}. */
	camera?: PngCamera;
}

/**
 * The "Save as image" button of a chart card, a download icon with its name in a
 * tooltip. A click builds the picture, draws it as a PNG image, and saves the
 * file. While that runs, another click does nothing. If it fails, a toast says
 * so, and the console holds the cause.
 */
export function SaveImageButton({
	image,
	fileName,
	camera = drawPng,
}: SaveImageButtonProps) {
	const [saving, setSaving] = React.useState(false);
	const save = async () => {
		setSaving(true);
		try {
			saveFile(fileName, await camera(await image()));
		} catch (error) {
			log("error", "chart_image_failure", "A chart image did not save", {
				file_name: fileName,
				error: error instanceof Error ? error.message : String(error),
			});
			(await loadToast())?.error(FAILED_IMAGE);
		} finally {
			setSaving(false);
		}
	};
	return (
		<Tooltip>
			<TooltipTrigger
				render={
					<PendingButton
						variant="outline"
						size="icon-sm"
						aria-label={NAME}
						className={cn(
							"max-md:w-11 pointer-coarse:w-11 print:hidden",
							TALL_BUTTON,
						)}
						disabled={saving}
						onClick={save}
					>
						<Download />
					</PendingButton>
				}
			/>
			<TooltipContent>{NAME}</TooltipContent>
		</Tooltip>
	);
}
