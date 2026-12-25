import { type FormEvent, useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router";

import { AuthErrorAlert } from "@/components/auth/AuthErrorAlert";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { Text, TextLink } from "@/components/ui/text";
import { useAuthContext } from "../../contexts/AuthContext";
import { usePageTravel } from "../../contexts/PageTravelContext";
import { useAuthAction } from "../../hooks/useAuthAction";
import { useSignInReturn } from "../../hooks/useSignInReturn";
import type { OAuthProvider } from "../../lib/auth/gateway";
import { parseSignInCode } from "../../lib/auth/signInCode";
import { Email } from "../../lib/domain/email";
import type { PendingSave } from "../../lib/savedItems/pendingSave";

const PROVIDERS: { id: OAuthProvider; label: string }[] = [
	{ id: "google", label: "Google" },
	{ id: "github", label: "GitHub" },
];

/**
 * The one page for sign-in and sign-up, without a password.
 *
 * A known email signs in and a new email creates the account, through the same
 * form. After the email step, the page asks for the 6-digit code from the mail.
 * After the sign-in, the visitor returns to the page they came from. If the
 * visitor asked to save an item, the first step says so. A signed-in
 * visitor who opens the page directly sees the email and a sign-out button.
 * While the first lookup of the user runs, the page shows no step.
 */
export default function LoginPage() {
	const { user, loading } = useAuthContext();
	const { returnPath, saving, keep, forget } = useSignInReturn();
	const [sentTo, setSentTo] = useState<Email | null>(null);

	return (
		<AuthPanel>
			{loading ? null : user && returnPath ? (
				<ReturnStep to={returnPath} saving={saving} onReturn={forget} />
			) : user ? (
				<SignedInStep email={user.email} />
			) : sentTo ? (
				<CodeStep email={sentTo} onExit={() => setSentTo(null)} />
			) : (
				<EmailStep
					// The line promises a return, so it needs a page to return to.
					promise={returnPath && saving ? promiseOf(saving) : null}
					onSent={setSentTo}
					onStart={keep}
				/>
			)}
		</AuthPanel>
	);
}

/** Says what the site does with the item `saving` after the sign-in. */
function promiseOf(saving: PendingSave): string {
	return "screen" in saving
		? "Then we bring you back to your screen, and you can save it."
		: `Then we save ${saving.name} and bring you back to its page.`;
}

/**
 * Leads to the page `to` and shows nothing. Calls `onReturn` on the way. The
 * router state carries a screen in `saving`, so no other tab can take it.
 */
function ReturnStep({
	to,
	saving,
	onReturn,
}: {
	to: string;
	saving: PendingSave | null;
	onReturn: () => void;
}) {
	const navigate = useNavigate();
	const { isTraveling } = usePageTravel();

	// biome-ignore lint/correctness/useExhaustiveDependencies: Only the end of a travel runs the step again, not a new callback
	useEffect(() => {
		// A page that the visitor left stays mounted during the travel to the home
		// page. A return from it pulls the visitor off the home page.
		if (isTraveling) return;
		onReturn();
		const state = saving && "screen" in saving ? { saving } : null;
		navigate(to, { replace: true, state });
	}, [isTraveling]);

	return null;
}

/** Offers the ways to sign in. Calls `onStart` before each of them. */
function EmailStep({
	promise,
	onSent,
	onStart,
}: {
	/** What happens after the sign-in, or `null` for no line about it. */
	promise: string | null;
	onSent: (email: Email) => void;
	onStart: () => void;
}) {
	const { sendSignInCode, signInWithProvider } = useAuthContext();
	const { pending, error, run, showError } = useAuthAction();
	const [input, setInput] = useState("");
	const inputId = useId();

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const email = Email.tryParse(input);
		if (email === null) {
			showError("Enter a valid email address.");
			return;
		}
		onStart();
		if (await run(() => sendSignInCode(email))) {
			onSent(email);
		}
	};

	return (
		<>
			<Heading level={1} variant="section" className="text-center">
				Sign in or create an account
			</Heading>
			{promise && (
				<Text font="sans" size="lg" className="text-center wrap-anywhere">
					{promise}
				</Text>
			)}
			<div className="flex flex-col gap-3">
				{PROVIDERS.map((provider) => (
					<PendingButton
						key={provider.id}
						variant="outline"
						className="w-full py-5"
						disabled={pending}
						onClick={() => {
							onStart();
							run(() => signInWithProvider(provider.id, window.location.href));
						}}
					>
						Continue with {provider.label}
					</PendingButton>
				))}
			</div>
			<FieldSeparator>or</FieldSeparator>
			<form className="flex flex-col gap-4" onSubmit={submit} noValidate>
				<Field>
					<FieldLabel htmlFor={inputId}>Email</FieldLabel>
					<Input
						id={inputId}
						type="email"
						autoComplete="email"
						placeholder="you@example.com"
						value={input}
						onChange={(event) => setInput(event.target.value)}
					/>
				</Field>
				<AuthErrorAlert message={error} />
				<PendingButton type="submit" className="w-full py-5" disabled={pending}>
					Continue with email
				</PendingButton>
			</form>
			<Text font="sans" size="sm" className="text-center">
				By continuing, you agree to the terms of service and the{" "}
				<TextLink render={<Link to="/privacy" />}>privacy policy</TextLink>.
			</Text>
		</>
	);
}

/** Asks for the code. Calls `onExit` after the sign-in or to change the email. */
function CodeStep({ email, onExit }: { email: Email; onExit: () => void }) {
	const { verifySignInCode } = useAuthContext();
	const { pending, error, run, showError } = useAuthAction();
	const [code, setCode] = useState("");
	const inputId = useId();

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const digits = parseSignInCode(code);
		if (digits === null) {
			showError("Enter the 6-digit code from the mail.");
			return;
		}
		if (await run(() => verifySignInCode(email, digits))) {
			onExit();
		}
	};

	return (
		<>
			<Heading level={1} variant="section" className="text-center">
				Check your email
			</Heading>
			<Text font="sans" size="lg" className="text-center">
				We sent a 6-digit code and a sign-in link to {email.value}. Enter the
				code, or open the link on this device.
			</Text>
			<form className="flex flex-col gap-4" onSubmit={submit} noValidate>
				<Field>
					<FieldLabel htmlFor={inputId}>Code</FieldLabel>
					<Input
						id={inputId}
						inputMode="numeric"
						autoComplete="one-time-code"
						value={code}
						onChange={(event) => setCode(event.target.value)}
					/>
				</Field>
				<AuthErrorAlert message={error} />
				<PendingButton type="submit" className="w-full py-5" disabled={pending}>
					Sign in
				</PendingButton>
			</form>
			<Button variant="link" onClick={onExit}>
				Use a different email
			</Button>
		</>
	);
}

function SignedInStep({ email }: { email: string | null }) {
	const { signOut } = useAuthContext();
	const { pending, error, run } = useAuthAction();

	return (
		<>
			<Heading level={1} variant="section" className="text-center">
				You are signed in
			</Heading>
			{email && (
				<Text font="sans" size="lg" className="text-center">
					Signed in as {email}.
				</Text>
			)}
			<AuthErrorAlert message={error} />
			<PendingButton
				variant="outline"
				className="w-full py-5"
				disabled={pending}
				onClick={() => run(signOut)}
			>
				Sign out
			</PendingButton>
		</>
	);
}
