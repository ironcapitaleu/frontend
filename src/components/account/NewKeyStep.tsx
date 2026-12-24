import { Check, Copy, Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import {
	AlertDialogDescription,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { CreatedApiKey } from "@/lib/apiKeys/gateway";
import { saveTextFile } from "@/lib/saveTextFile";

/**
 * The step of a dialog that shows a new API key once, with "Copy key" and a
 * download as an `.env` file. It moves the focus to its title when it opens.
 */
export function NewKeyStep({
	created: { name, secret },
	onStored,
}: {
	created: CreatedApiKey;
	/** Called when the user says that the key is stored. */
	onStored: () => void;
}) {
	const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
	const title = useRef<HTMLHeadingElement>(null);

	// The button that had the focus is gone with the step before.
	useEffect(() => title.current?.focus(), []);

	const copyKey = async () => {
		try {
			await navigator.clipboard.writeText(secret);
			setCopy("done");
		} catch {
			setCopy("failed");
		}
	};

	return (
		<>
			<AlertDialogHeader className="place-items-start text-left">
				<AlertDialogTitle
					ref={title}
					tabIndex={-1}
					className="font-serif text-xl font-normal wrap-anywhere outline-none"
				>
					Your new key: {name}
				</AlertDialogTitle>
				<AlertDialogDescription className="text-left">
					<strong className="text-foreground">Copy the key now.</strong> We
					store no copy, so this is the only time you see it.
				</AlertDialogDescription>
			</AlertDialogHeader>
			<code className="block rounded-lg border border-foreground p-3.5 font-monospace text-sm wrap-anywhere select-all">
				{secret}
			</code>
			<div className="flex flex-wrap gap-2 *:flex-1">
				<Button
					className="btn-tactile pointer-coarse:min-h-11"
					onClick={copyKey}
				>
					{copy === "done" ? <Check /> : <Copy />}
					{copy === "done" ? "Copied" : "Copy key"}
				</Button>
				<Button
					variant="outline"
					className="btn-tactile pointer-coarse:min-h-11"
					// Browsers remove the dot at the start of a file name.
					onClick={() =>
						saveTextFile("arkadic.env", [`ARKADIC_API_KEY=${secret}\n`])
					}
				>
					<Download />
					Download .env file
				</Button>
			</div>
			<span aria-live="polite" className="sr-only">
				{copy === "done" && "The key is copied."}
			</span>
			{copy === "failed" && (
				<Alert variant="destructive">
					<AlertDescription>
						The copy did not work. Select the key and copy it yourself.
					</AlertDescription>
				</Alert>
			)}
			<div className="text-sm text-muted-foreground">
				Anyone with this key can use your calls. Keep it out of public code.
			</div>
			<Button
				variant="secondary"
				className="btn-tactile pointer-coarse:min-h-11"
				onClick={onStored}
			>
				I stored the key
			</Button>
		</>
	);
}
