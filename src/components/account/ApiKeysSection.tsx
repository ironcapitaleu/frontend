import { type ReactNode, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiKeys } from "@/hooks/useApiKeys";
import { MissingApiAccess } from "@/lib/apiKeys/errors";
import type { ApiKeyGateway, ApiKeyList } from "@/lib/apiKeys/gateway";
import { cn } from "@/lib/utils";
import { ApiKeyTable, REVOKED_COLUMN } from "./ApiKeyTable";

/**
 * The API keys of the signed-in account: the active keys, and the revoked keys
 * behind a button.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load.
 */
export function ApiKeysSection({ gateway }: { gateway: ApiKeyGateway }) {
	const { state, retry } = useApiKeys(gateway);

	if (state.status === "loading") {
		return (
			<KeysCard>
				<LoadingRows />
			</KeysCard>
		);
	}
	if (state.status === "failed") {
		return (
			<KeysCard>
				{state.failure instanceof MissingApiAccess ? (
					<p className="text-left text-base">
						Your plan has no API calls. Choose a plan with API calls to create a
						key.
					</p>
				) : (
					<div role="alert" className="flex flex-col items-start gap-4">
						<p className="text-left text-base">
							Your API keys did not load. This does not change your keys.
						</p>
						<Button
							variant="outline"
							className="btn-tactile pointer-coarse:min-h-11"
							onClick={retry}
						>
							Try again
						</Button>
					</div>
				)}
			</KeysCard>
		);
	}
	return (
		<KeysCard>
			<Keys list={state.list} />
		</KeysCard>
	);
}

function KeysCard({ children }: { children: ReactNode }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2 className="font-serif text-lg font-normal">API keys</h2>
				</CardTitle>
				<CardDescription>
					A key lets your code call the Arkadic API as you.
				</CardDescription>
			</CardHeader>
			<CardContent>{children}</CardContent>
		</Card>
	);
}

function Keys({ list: { keys, maxActive } }: { list: ApiKeyList }) {
	const active = keys.filter((key) => key.revokedAt === null);
	const revoked = keys.filter((key) => key.revokedAt !== null);
	const isFull = maxActive !== null && active.length >= maxActive;

	return (
		<div className="flex flex-col gap-4">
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
					<ApiKeyTable label="Active API keys" keys={active} />
					<p className="text-left text-sm text-muted-foreground">
						{countText(active.length, maxActive)}
						{!isFull &&
							" To replace a key, create the new one first, then revoke the old one."}
					</p>
				</>
			)}
			{revoked.length > 0 && <RevokedKeys keys={revoked} />}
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

function countText(active: number, maxActive: number | null): string {
	if (maxActive !== null) return `${active} of ${maxActive} active keys.`;
	return active === 1 ? "1 active key." : `${active} active keys.`;
}
