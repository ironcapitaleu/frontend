import { Link } from "react-router";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PROFILE_PATH } from "@/lib/account/paths";
import type { PopupProps } from "@/lib/pages/popupOnDemand";
import type { AccountMenuProps } from "./AccountMenu";
import { AccountTrigger } from "./AccountTrigger";

/** The button and the menu of `AccountMenu`. */
export default function AccountPopup({
	email,
	onSignOut,
	className,
	triggerRef,
}: AccountMenuProps & PopupProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				ref={triggerRef}
				render={<AccountTrigger className={className} />}
			/>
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
