import { type ReactNode, useRef } from "react";

import { AuthErrorAlert } from "@/components/auth/AuthErrorAlert";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { useAuthAction } from "@/hooks/useAuthAction";
import {
	type ProviderConnectionGateway,
	useProviderConnections,
} from "@/hooks/useProviderConnections";
import type { OAuthProvider, ProviderConnection } from "@/lib/auth/gateway";
import { AccountCardTitle } from "./AccountCardTitle";
import { LoadFailure } from "./LoadFailure";
import { LoadingRows } from "./LoadingRows";

const PROVIDERS: { id: OAuthProvider; name: string }[] = [
	{ id: "google", name: "Google" },
	{ id: "github", name: "GitHub" },
];

/**
 * The ways to sign in to the account: the code by email, which is always on, and
 * the Google and GitHub accounts with "Connect" or "Disconnect".
 *
 * An account that holds the email of the user has no "Disconnect", and its row says
 * why. A user can have several accounts at one provider, and each has its own row.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load.
 */
export function SignInMethods({
	gateway,
	email,
	returnTo,
}: {
	gateway: ProviderConnectionGateway;
	/** The address that gets the sign-in codes. */
	email: string;
	/** The URL to which a provider returns the user after "Connect". */
	returnTo: string;
}) {
	const { state, retry, disconnect } = useProviderConnections(gateway);
	const { pending, error, run } = useAuthAction();
	const section = useRef<HTMLElement>(null);

	const tryAgain = () => {
		// The button goes away when the load starts.
		section.current?.focus();
		retry();
	};

	const disconnectAccount = async (id: string, name: string) => {
		if (!(await run(() => disconnect(id)))) return;
		// The button of the account goes away with its row.
		section.current?.focus();
		toast.success(`${name} is disconnected.`);
	};

	return (
		<Card>
			<CardHeader>
				<AccountCardTitle>Sign-in methods</AccountCardTitle>
				<CardDescription>
					Each of these signs you in to the same account.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<section
					ref={section}
					tabIndex={-1}
					aria-label="Sign-in methods"
					className="flex flex-col gap-4 outline-none"
				>
					<AuthErrorAlert message={error} />
					<ul className="border-t">
						<MethodRow name="Email code" detail={email}>
							<span className="text-sm text-muted-foreground">Always on</span>
						</MethodRow>
						{state.status === "ready" &&
							PROVIDERS.map((provider) => (
								<ProviderRows
									key={provider.id}
									name={provider.name}
									connections={state.connections.filter(
										(connection) => connection.provider === provider.id,
									)}
									disabled={pending}
									onConnect={() =>
										run(() => gateway.connectProvider(provider.id, returnTo))
									}
									onDisconnect={(id) => disconnectAccount(id, provider.name)}
								/>
							))}
					</ul>
					{state.status === "loading" && (
						<LoadingRows label="Loading the sign-in methods" />
					)}
					{state.status === "failed" && (
						<LoadFailure
							text="Your Google and GitHub accounts did not load. This does not change them."
							onRetry={tryAgain}
						/>
					)}
				</section>
			</CardContent>
		</Card>
	);
}

/** The rows of one provider: one per connected account, or one with "Connect". */
function ProviderRows({
	name,
	connections,
	disabled,
	onConnect,
	onDisconnect,
}: {
	name: string;
	connections: ProviderConnection[];
	disabled: boolean;
	onConnect: () => void;
	onDisconnect: (id: string) => void;
}) {
	if (connections.length === 0) {
		return (
			<MethodRow name={name} detail="Not connected">
				<Button
					variant="outline"
					className="btn-tactile pointer-coarse:min-h-11"
					aria-label={`Connect ${name}`}
					disabled={disabled}
					onClick={onConnect}
				>
					Connect
				</Button>
			</MethodRow>
		);
	}
	return connections.map(({ id, email, removable }) => (
		<MethodRow
			key={id}
			name={name}
			detail={email ?? "Connected"}
			note={
				removable
					? null
					: `You cannot disconnect it, because your Arkadic email comes from this ${name} account.`
			}
		>
			{removable && (
				<Button
					variant="outline"
					className="btn-tactile pointer-coarse:min-h-11"
					aria-label={`Disconnect ${name}${email ? `, ${email}` : ""}`}
					disabled={disabled}
					onClick={() => onDisconnect(id)}
				>
					Disconnect
				</Button>
			)}
		</MethodRow>
	));
}

function MethodRow({
	name,
	detail,
	note = null,
	children,
}: {
	name: string;
	detail: string;
	note?: string | null;
	/** The action or the state at the right end of the row. */
	children: ReactNode;
}) {
	return (
		<li className="flex min-h-16 items-center justify-between gap-4 border-b py-3">
			<div className="min-w-0">
				<p className="text-left text-base font-medium">{name}</p>
				<p className="text-left text-sm text-muted-foreground wrap-anywhere">
					{detail}
				</p>
				{note && (
					<p className="text-left text-sm text-muted-foreground">{note}</p>
				)}
			</div>
			<div className="shrink-0">{children}</div>
		</li>
	);
}
