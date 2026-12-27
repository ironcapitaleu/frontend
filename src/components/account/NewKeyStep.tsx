import { Check, Copy, Download } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import {
	AlertDialogDescription,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	connectCommand,
	DISCONNECT_COMMAND,
} from "@/lib/apiKeys/connectCommand";
import type { CreatedApiKey } from "@/lib/apiKeys/gateway";
import { saveTextFile } from "@/lib/saveTextFile";

/**
 * The step of a dialog that shows a new API key once, with "Copy key" and a
 * download as an `.env` file. Below the key, it shows the command that connects
 * Claude Code, with its own copy button. It moves the focus to its title when it
 * opens.
 */
export function NewKeyStep({
	created,
	onStored,
}: {
	created: CreatedApiKey;
	/** Called when the user says that the key is stored. */
	onStored: () => void;
}) {
	const { name, secret } = created;
	// The clipboard holds one text, so only the last copied one shows "Copied".
	const [copied, setCopied] = useState<"key" | "command" | null>(null);
	const title = useRef<HTMLHeadingElement>(null);

	// The button that had the focus is gone with the step before.
	useEffect(() => title.current?.focus(), []);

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
			<CopyableText
				subject="key"
				text={secret}
				variant="default"
				isCopied={copied === "key"}
				onCopied={() => setCopied("key")}
			>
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
			</CopyableText>
			<div className="text-sm text-muted-foreground">
				Anyone with this key can use your calls. Keep it out of public code.
			</div>
			<Separator />
			<div className="text-sm text-muted-foreground">
				<strong className="text-foreground">Connect Claude Code.</strong> If
				this computer already has the connection, first run{" "}
				<code className="font-monospace text-foreground wrap-anywhere">
					{DISCONNECT_COMMAND}
				</code>
				. Paste the command below, which contains the key, into a terminal.
			</div>
			<CopyableText
				subject="command"
				text={connectCommand(created)}
				variant="outline"
				isCopied={copied === "command"}
				onCopied={() => setCopied("command")}
			/>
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

/** A text to select by hand or to copy with a button, and the result of the copy. */
function CopyableText({
	subject,
	text,
	variant,
	isCopied,
	onCopied,
	children,
}: {
	/** What the text is, as the button and the messages name it. */
	subject: "key" | "command";
	text: string;
	variant: "default" | "outline";
	/** The clipboard holds this text. */
	isCopied: boolean;
	/** Called when the text is on the clipboard. */
	onCopied: () => void;
	/** More buttons beside the copy button. */
	children?: ReactNode;
}) {
	const [hasFailed, setHasFailed] = useState(false);
	const isDone = isCopied && !hasFailed;

	const copyText = async () => {
		try {
			await navigator.clipboard.writeText(text);
			setHasFailed(false);
			onCopied();
		} catch {
			setHasFailed(true);
		}
	};

	return (
		<>
			<code className="block rounded-lg border border-foreground p-3.5 font-monospace text-sm wrap-anywhere select-all">
				{text}
			</code>
			<div className="flex flex-wrap gap-2 *:flex-1">
				<Button
					variant={variant}
					className="btn-tactile pointer-coarse:min-h-11"
					onClick={copyText}
				>
					{isDone ? <Check /> : <Copy />}
					{isDone ? "Copied" : `Copy ${subject}`}
				</Button>
				{children}
			</div>
			<span aria-live="polite" className="sr-only">
				{isDone && `The ${subject} is copied.`}
			</span>
			{hasFailed && (
				<Alert variant="destructive">
					<AlertDescription>
						{`The copy did not work. Select the ${subject} and copy it yourself.`}
					</AlertDescription>
				</Alert>
			)}
		</>
	);
}
