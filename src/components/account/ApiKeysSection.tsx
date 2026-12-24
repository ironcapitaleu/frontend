import { type ReactNode, type RefObject, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiKeys } from "@/hooks/useApiKeys";
import { MissingApiAccess } from "@/lib/apiKeys/errors";
import type { ApiKey, ApiKeyGateway, ApiKeyList } from "@/lib/apiKeys/gateway";
import { cn } from "@/lib/utils";
import { ApiKeyTable, REVOKED_COLUMN } from "./ApiKeyTable";
import { CreateKeyDialog } from "./CreateKeyDialog";
import { RevokeKeyDialog } from "./RevokeKeyDialog";

/**
 * The API keys of the signed-in account: "Create key", the active keys with
 * "Revoke", and the revoked keys behind a button.
 *
 * If the load after a change fails, the section says that the list can be out of
 * date.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load.
 */
export function ApiKeysSection({ gateway }: { gateway: ApiKeyGateway }) {
	const { state, retry, create, revoke } = useApiKeys(gateway);
	const section = useRef<HTMLElement>(null);

	const tryAgain = () => {
		// The button goes away when the load starts or works.
		section.current?.focus();
		return retry();
	};

	if (state.status === "loading") {
		return (
			<KeysCard section={section}>
				<LoadingRows />
			</KeysCard>
		);
	}
	if (state.status === "failed") {
		return (
			<KeysCard section={section}>
				{state.failure instanceof MissingApiAccess ? (
					<p className="text-left text-base">
						Your plan has no API calls. Choose a plan with API calls to create a
						key.
					</p>
				) : (
					<LoadFailure
						text="Your API keys did not load. This does not change your keys."
						onRetry={tryAgain}
					/>
				)}
			</KeysCard>
		);
	}
	const { list, reloadFailure } = state;
	const isFull =
		list.maxActive !== null && activeOf(list).length >= list.maxActive;
	return (
		<KeysCard
			section={section}
			action={
				<CreateKeyDialog
					disabled={isFull}
					onCreate={create}
					focusWhenDisabled={section}
				/>
			}
		>
			<Keys
				list={list}
				isFull={isFull}
				isOutdated={reloadFailure !== null}
				onRetry={tryAgain}
				onRevoke={revoke}
				section={section}
			/>
		</KeysCard>
	);
}

function LoadFailure({
	text,
	onRetry,
}: {
	text: string;
	onRetry: () => Promise<void>;
}) {
	const [pending, setPending] = useState(false);

	const tryAgain = async () => {
		setPending(true);
		await onRetry();
		setPending(false);
	};

	return (
		<div role="alert" className="flex flex-col items-start gap-4">
			<p className="text-left text-base">{text}</p>
			<Button
				variant="outline"
				className="btn-tactile pointer-coarse:min-h-11"
				disabled={pending}
				onClick={tryAgain}
			>
				{pending ? "Loading…" : "Try again"}
			</Button>
		</div>
	);
}

function KeysCard({
	section,
	action,
	children,
}: {
	/** Takes the focus when the button that had it goes away. */
	section: RefObject<HTMLElement | null>;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2 className="font-serif text-lg font-normal">API keys</h2>
				</CardTitle>
				<CardDescription>
					A key lets your code call the Arkadic API as you.
				</CardDescription>
				{action && <CardAction>{action}</CardAction>}
			</CardHeader>
			<CardContent>
				<section
					ref={section}
					tabIndex={-1}
					aria-label="API keys"
					className="outline-none"
				>
					{children}
				</section>
			</CardContent>
		</Card>
	);
}

function Keys({
	list,
	isFull,
	isOutdated,
	onRetry,
	onRevoke,
	section,
}: {
	list: ApiKeyList;
	/** The account can hold no more active keys. */
	isFull: boolean;
	/** The last load failed, so the list can miss a change. */
	isOutdated: boolean;
	onRetry: () => Promise<void>;
	onRevoke: (id: string) => Promise<void>;
	section: RefObject<HTMLElement | null>;
}) {
	const active = activeOf(list);
	const revoked = list.keys.filter((key) => key.revokedAt !== null);
	const [asked, setAsked] = useState<ApiKey | null>(null);
	const [isAsking, setIsAsking] = useState(false);

	const askToRevoke = (key: ApiKey) => {
		setAsked(key);
		setIsAsking(true);
	};

	return (
		<div className="flex flex-col gap-4">
			{isOutdated && (
				<LoadFailure
					text="This list can be out of date, because the last load failed."
					onRetry={onRetry}
				/>
			)}
			{isFull && (
				<p className="rounded-lg border border-foreground px-3.5 py-3 text-left text-sm">
					{`You have ${active.length} active ${active.length === 1 ? "key" : "keys"}, the most an account can hold. Revoke one to create another.`}
				</p>
			)}
			{active.length === 0 ? (
				<p className="text-left text-base">
					You have no active API keys. Create one to read company figures from
					your own code.
				</p>
			) : (
				<>
					<ApiKeyTable
						label="Active API keys"
						keys={active}
						lastColumn={{
							title: <span className="sr-only">Action</span>,
							cell: (key) => (
								<Button
									variant="outline"
									className="btn-tactile pointer-coarse:min-h-11"
									aria-label={`Revoke ${key.name}`}
									aria-haspopup="dialog"
									onClick={() => askToRevoke(key)}
								>
									Revoke
								</Button>
							),
						}}
					/>
					<p className="text-left text-sm text-muted-foreground">
						{countText(active.length, list.maxActive)}
						{!isFull &&
							" To replace a key, create the new one first, then revoke the old one."}
					</p>
				</>
			)}
			{revoked.length > 0 && <RevokedKeys keys={revoked} />}
			{asked && (
				<RevokeKeyDialog
					// The list can hold a newer state of the key than the click.
					apiKey={list.keys.find((key) => key.id === asked.id) ?? asked}
					open={isAsking}
					onOpenChange={setIsAsking}
					onRevoke={onRevoke}
					focusAfterRevoke={section}
				/>
			)}
		</div>
	);
}

function RevokedKeys({ keys }: { keys: ApiKeyList["keys"] }) {
	const [isShown, setIsShown] = useState(false);
	const panelId = useId();

	return (
		<div>
			<Button
				variant="link"
				className="btn-tactile px-0 underline pointer-coarse:min-h-11"
				aria-expanded={isShown}
				aria-controls={panelId}
				onClick={() => setIsShown(!isShown)}
			>
				{isShown ? "Hide" : "Show"} {keys.length} revoked{" "}
				{keys.length === 1 ? "key" : "keys"}
			</Button>
			<div
				id={panelId}
				className={cn(
					"grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
					isShown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				)}
			>
				<div className="min-w-0 overflow-hidden" inert={!isShown}>
					<div className="pt-3">
						<ApiKeyTable
							label="Revoked API keys"
							keys={keys}
							lastColumn={REVOKED_COLUMN}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

function LoadingRows() {
	return (
		<div role="status" aria-label="Loading the API keys">
			{["w-2/3", "w-1/2", "w-3/5"].map((width) => (
				<div key={width} className="flex h-14 items-center justify-between">
					<Skeleton className={`h-4 ${width}`} />
					<Skeleton className="h-8 w-18" />
				</div>
			))}
		</div>
	);
}

function activeOf({ keys }: ApiKeyList) {
	return keys.filter((key) => key.revokedAt === null);
}

function countText(active: number, maxActive: number | null): string {
	if (maxActive !== null) return `${active} of ${maxActive} active keys.`;
	return active === 1 ? "1 active key." : `${active} active keys.`;
}
