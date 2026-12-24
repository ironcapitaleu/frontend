import { ChevronDown, User } from "lucide-react";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
 * The menu of a signed-in user: the email of the account and "Sign out". It shares the look of the
 * theme menu, so the two controls read as a pair in the header.
 *
 * @param props - See {@link AccountMenuProps}.
 */
export function AccountMenu({ email, onSignOut, className }: AccountMenuProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className={cn(
					"flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer",
					className,
				)}
			>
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
					<DropdownMenuItem onClick={onSignOut}>Sign out</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
