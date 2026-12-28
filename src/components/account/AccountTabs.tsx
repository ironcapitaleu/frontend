import { NavLink } from "react-router";

import { API_KEYS_PATH, PROFILE_PATH, USAGE_PATH } from "@/lib/account/paths";
import { tabLinkClass } from "../tabLinkClass";

const TABS = [
	{ label: "Profile", path: PROFILE_PATH },
	{ label: "API keys", path: API_KEYS_PATH },
	{ label: "Usage", path: USAGE_PATH },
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
							className={({ isActive }) => tabLinkClass(isActive)}
						>
							{label}
						</NavLink>
					</li>
				))}
			</ul>
		</nav>
	);
}
