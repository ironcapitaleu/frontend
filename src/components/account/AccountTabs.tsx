import { NavLink } from "react-router";

import { API_KEYS_PATH, PROFILE_PATH } from "@/lib/account/paths";
import { cn } from "@/lib/utils";

const TABS = [
	{ label: "Profile", path: PROFILE_PATH },
	{ label: "API keys", path: API_KEYS_PATH },
] as const;

/**
 * The tab strip of the account area, above a hairline. Each tab is its own
 * address, so the strip is a `nav` of links, not an ARIA `tablist`. The link of
 * the current address carries `aria-current="page"` and an underline.
 */
export function AccountTabs() {
	return (
		<nav
			aria-label="Account sections"
			className="overflow-x-auto border-b border-border"
		>
			<ul className="flex w-max gap-1">
				{TABS.map(({ label, path }) => (
					<li key={path}>
						<NavLink
							to={path}
							className={({ isActive }) =>
								cn(
									"flex h-12 items-center whitespace-nowrap px-3 text-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:px-4",
									isActive
										? "font-medium text-foreground shadow-[inset_0_-2px_0_var(--color-foreground)]"
										: "text-muted-foreground hover:text-foreground",
								)
							}
						>
							{label}
						</NavLink>
					</li>
				))}
			</ul>
		</nav>
	);
}
