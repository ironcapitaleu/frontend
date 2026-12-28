import { type ReactNode, type RefObject, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";
import { useApiKeys } from "@/hooks/useApiKeys";
import { MissingApiAccess } from "@/lib/apiKeys/errors";
import type { ApiKey, ApiKeyGateway, ApiKeyList } from "@/lib/apiKeys/gateway";
import { cn } from "@/lib/utils";
import { AccountCardTitle } from "./AccountCardTitle";
import { ApiKeyTable, REVOKED_COLUMN } from "./ApiKeyTable";
import { CreateKeyDialog } from "./CreateKeyDialog";
import { LoadFailure } from "./LoadFailure";
import { LoadingRows } from "./LoadingRows";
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
	const [revokedIds, setRevokedIds] = useState<readonly string[]>([]);

	const revokeKey = async (id: string) => {
		await revoke(id);
		setRevokedIds((ids) => [...ids, id]);
	};

	const tryAgain = () => {
		// The button goes away when the load starts or works.
		section.current?.focus();
		return retry();
	};

	if (state.status === "loading") {
		return (
			<KeysCard section={section}>
				<LoadingRows label="Loading the API keys" />
			</KeysCard>
		);
	}
	if (state.status === "failed") {
		return (
			<KeysCard section={section}>
				{state.failure instanceof MissingApiAccess ? (
					<p className="text-left text-base">Your plan has no API calls.</p>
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
	const active = activeOf(list);
	const isFull = list.maxActive !== null && active.length >= list.maxActive;
	const isOutdated = reloadFailure !== null;
	// Until the next load, the list still shows a revoked key as active.
	const takenNames = active
		.filter((key) => !revokedIds.includes(key.id))
		.map((key) => key.name);
	return (
		<KeysCard
			section={section}
			action={
				<CreateKeyDialog
					disabled={isFull}
					// An outdated list can miss a revocation from another tab.
					takenNames={isOutdated ? undefined : takenNames}
					onOpen={retry}
					onCreate={create}
					focusAfterCreate={section}
				/>
			}
		>
			<Keys
				list={list}
				isFull={isFull}
				isOutdated={isOutdated}
				onRetry={tryAgain}
				onRevoke={revokeKey}
				section={section}
			/>
		</KeysCard>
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
				<AccountCardTitle>API keys</AccountCardTitle>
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
							" To replace a key, first create one with another name, then revoke the old one."}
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

function activeOf({ keys }: ApiKeyList) {
	return keys.filter((key) => key.revokedAt === null);
}

function countText(active: number, maxActive: number | null): string {
	if (maxActive !== null) return `${active} of ${maxActive} active keys.`;
	return active === 1 ? "1 active key." : `${active} active keys.`;
}
