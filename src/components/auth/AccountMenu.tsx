import { ChevronDown, User } from "lucide-react";
import { Link } from "react-router";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	LABELED_TRIGGER_CLASS,
} from "@/components/ui/dropdown-menu";
import { PROFILE_PATH } from "@/lib/account/paths";
import { cn } from "@/lib/utils";

/** The props of {@link AccountMenu}. */
export interface AccountMenuProps {
	/** The email of the signed-in user. The menu names no user when it is `null`. */
	email: string | null;
	/** Called when the user picks "Sign out". */
	onSignOut: () => void;
	/** Optional extra classes for the trigger. */
	className?: string;
}

/**
 * The menu of a signed-in user: the email of the account, the link to the profile, and "Sign out".
 *
 * @param props - See {@link AccountMenuProps}.
 */
export function AccountMenu({ email, onSignOut, className }: AccountMenuProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger className={cn(LABELED_TRIGGER_CLASS, className)}>
				<User size={16} aria-hidden="true" />
				Account
				<ChevronDown size={14} aria-hidden="true" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-auto min-w-52 max-w-80">
				<DropdownMenuGroup>
					{email && (
						<>
							<DropdownMenuLabel>
								Signed in as
								<span className="block break-all text-sm font-normal text-foreground">
									{email}
								</span>
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
						</>
					)}
					<DropdownMenuItem render={<Link to={PROFILE_PATH} />}>
						Profile
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={onSignOut}>Sign out</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
