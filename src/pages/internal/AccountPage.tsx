import { Navigate, useLocation } from "react-router";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { useAuthContext } from "../../contexts/AuthContext";
import { usePageTravel } from "../../contexts/PageTravelContext";
import { useSignOut } from "../../hooks/useSignOut";
import { signInState } from "../../lib/auth/returnPath";

/**
 * The account page of a signed-in user, at `/account/profile`: the email of the
 * account, "Sign out", and "Sign out on all devices".
 *
 * A signed-out visitor goes to the sign-in page and returns after the sign-in.
 * While the first lookup of the user runs, the page shows its title alone.
 */
export default function AccountPage() {
	const { user, loading } = useAuthContext();
	const location = useLocation();
	const { isTraveling } = usePageTravel();

	// A page that the visitor left stays mounted during the travel to the home
	// page. A redirect from it pulls the visitor off the home page.
	if (!loading && user === null && !isTraveling) {
		return <Navigate to="/login" replace state={signInState(location)} />;
	}

	return (
		<div className="w-full max-w-6xl mx-auto px-4 py-10 flex flex-col gap-9">
			<Heading level={1} variant="hero" className="text-4xl md:text-5xl">
				Account
			</Heading>
			{user && <Profile email={user.email} />}
		</div>
	);
}

function Profile({ email }: { email: string | null }) {
	const { pending, signOut, signOutEverywhere } = useSignOut();

	return (
		<div className="max-w-3xl flex flex-col gap-12">
			{email && (
				<Card>
					<CardHeader>
						<CardTitle>
							<h2 className="font-serif text-xl font-normal">Email</h2>
						</CardTitle>
						<CardDescription>
							If you sign in by email, we send the code here.
						</CardDescription>
					</CardHeader>
					<CardContent className="text-base break-all">{email}</CardContent>
				</Card>
			)}
			<Card>
				<CardHeader>
					<CardTitle>
						<h2 className="font-serif text-xl font-normal">Sessions</h2>
					</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-wrap gap-3">
					<Button
						variant="outline"
						className="btn-tactile pointer-coarse:min-h-11"
						disabled={pending}
						onClick={signOut}
					>
						Sign out
					</Button>
					<Button
						variant="outline"
						className="btn-tactile pointer-coarse:min-h-11"
						disabled={pending}
						onClick={signOutEverywhere}
					>
						Sign out on all devices
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
