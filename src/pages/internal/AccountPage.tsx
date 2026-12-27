import { AccountCardTitle } from "@/components/account/AccountCardTitle";
import { AccountLayout } from "@/components/account/AccountLayout";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";
import { PendingButton } from "@/components/ui/pending-button";
import { useSignOut } from "../../hooks/useSignOut";

/**
 * The account page of a signed-in user, at `/account/profile`: the email of the
 * account, "Sign out", and "Sign out on all devices".
 *
 * A signed-out visitor goes to the sign-in page and returns after the sign-in.
 * While the first lookup of the user runs, the page shows its title alone.
 */
export default function AccountPage() {
	return (
		<AccountLayout>{(user) => <Profile email={user.email} />}</AccountLayout>
	);
}

function Profile({ email }: { email: string | null }) {
	const { pending, signOut, signOutEverywhere } = useSignOut();

	return (
		<div className="max-w-3xl flex flex-col gap-12">
			{email && (
				<Card>
					<CardHeader>
						<AccountCardTitle>Email</AccountCardTitle>
						<CardDescription>
							If you sign in by email, we send the code here.
						</CardDescription>
					</CardHeader>
					<CardContent className="text-base break-all">{email}</CardContent>
				</Card>
			)}
			<Card>
				<CardHeader>
					<AccountCardTitle>Sessions</AccountCardTitle>
				</CardHeader>
				<CardContent className="flex flex-wrap gap-3">
					<PendingButton variant="outline" disabled={pending} onClick={signOut}>
						Sign out
					</PendingButton>
					<PendingButton
						variant="outline"
						disabled={pending}
						onClick={signOutEverywhere}
					>
						Sign out on all devices
					</PendingButton>
				</CardContent>
			</Card>
		</div>
	);
}
