import { popupOnDemand } from "@/lib/pages/popupOnDemand";
import { AccountTrigger } from "./AccountTrigger";

/** The props of {@link AccountMenu}. */
export interface AccountMenuProps {
	/** The email of the signed-in user. The menu names no user when it is `null`. */
	email: string | null;
	/** Called when the user picks "Sign out". */
	onSignOut: () => void;
	/** Optional extra classes for the trigger. */
	className?: string;
}

const MenuOnDemand = popupOnDemand<AccountMenuProps>(
	({ email: _, onSignOut: __, ...props }) => <AccountTrigger {...props} />,
	"menu",
	() => import("./AccountPopup"),
);

/**
 * The menu of a signed-in user: the email of the account, the link to the profile, and "Sign out".
 * The code of the menu loads at the first use of the page.
 *
 * @param props - See {@link AccountMenuProps}.
 */
export function AccountMenu(props: AccountMenuProps) {
	return <MenuOnDemand {...props} />;
}
