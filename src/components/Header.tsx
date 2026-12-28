import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { AlphaTag } from "./AlphaTag";
import { AccountMenu } from "./auth/AccountMenu";
import { Logo } from "./ui/logo";
import { ThemeToggle } from "./ui/theme-toggle";
import { useAuthContext } from "../contexts/AuthContext";
import { useThemeContext } from "../contexts/ThemeContext";
import { useSignOut } from "../hooks/useSignOut";
import { PROFILE_PATH } from "../lib/account/paths";
import { type SignInState, signInState } from "../lib/auth/returnPath";
import { isTravel } from "../lib/brand/travel";
import { canTravelNow } from "../lib/brand/travelRun";

const NAV_LINKS = [
	{ label: "Home", to: "/" },
	{ label: "Screener", to: "/screener" },
	{ label: "Side by Side", to: "/side-by-side" },
	{ label: "About", to: "/about" },
	{ label: "Contact", to: "/contact" },
] as const;

const SIGN_IN_LINK = { label: "Sign in", to: "/login" } as const;

interface HeaderLink {
	label: string;
	to: string;
	/** The router state that the link carries. */
	state?: SignInState | null;
}

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
	`block px-6 py-4 text-sm transition-colors ${
		isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
	}`;

/**
 * The site header: the brand mark, the tag "Alpha", the links, the theme picker, and the account.
 * Signed out, the account is the link "Sign in". Signed in, it is the {@link AccountMenu}. While the
 * first lookup of the user runs, the header shows neither and keeps the room of the link, so a
 * signed-in user never sees "Sign in" flash. "Sign in" carries the current page, so the visitor
 * returns to it. If the site has no accounts, the header shows no account.
 *
 * Below 768 px the links, the account, and the theme picker fold into a menu under the header. The
 * "Close menu" button, a link, "Sign out", or a tap outside the header closes the menu.
 */
function Header() {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const [closesAtOnce, setClosesAtOnce] = useState(false);
	const location = useLocation();
	const { pathname } = location;
	const { choice, setChoice } = useThemeContext();
	const { user, loading, hasAccounts } = useAuthContext();
	const { signOut } = useSignOut();
	const canSignIn = hasAccounts && !loading && user === null;
	const links: readonly HeaderLink[] = canSignIn
		? [...NAV_LINKS, { ...SIGN_IN_LINK, state: signInState(location) }]
		: NAV_LINKS;
	const header = useRef<HTMLElement>(null);
	/** Closes the menu soon after a press on one of its links. `clearTimeout` takes no `null`. */
	const closeTimer = useRef<number>(undefined);

	useEffect(() => {
		const mediaQuery = window.matchMedia("(min-width: 768px)");
		const handleChange = (e: MediaQueryListEvent) => {
			if (e.matches) setIsMenuOpen(false);
		};
		mediaQuery.addEventListener("change", handleChange);
		return () => mediaQuery.removeEventListener("change", handleChange);
	}, []);

	useEffect(() => {
		if (!isMenuOpen) return;
		// A tap outside the header closes the menu, as the "Close menu" button
		// does. A tap while the theme menu is open closes only the theme menu.
		// The theme menu can leave the page before the click fires, so the
		// pointerdown records whether it was open, ahead of the handlers of the
		// theme menu. A click, not a pointerdown, closes the menu, so a scroll
		// of the page does not. The path of the click is read, not the target,
		// since the tap that opens the menu swaps the icon it lands on.
		let themeMenuWasOpen = false;
		const noteThemeMenu = () => {
			themeMenuWasOpen =
				document.querySelector('[data-slot="dropdown-menu-content"]') !== null;
		};
		const closeOnTapOutside = (event: MouseEvent) => {
			const inside =
				themeMenuWasOpen ||
				event.composedPath().includes(header.current as EventTarget);
			themeMenuWasOpen = false;
			if (!inside) setIsMenuOpen(false);
		};
		window.addEventListener("pointerdown", noteThemeMenu, true);
		document.addEventListener("click", closeOnTapOutside);
		return () => {
			window.removeEventListener("pointerdown", noteThemeMenu, true);
			document.removeEventListener("click", closeOnTapOutside);
			window.clearTimeout(closeTimer.current);
		};
	}, [isMenuOpen]);

	const followMenuLink = (to: string) => {
		// The mark travels to its place in the header, so a menu that still
		// closes would move the page below it on the way.
		const isTraveling = isTravel(pathname, to) && canTravelNow();
		setClosesAtOnce(isTraveling);
		if (isTraveling) setIsMenuOpen(false);
		else {
			window.clearTimeout(closeTimer.current);
			closeTimer.current = window.setTimeout(() => setIsMenuOpen(false), 300);
		}
	};

	const signOutFromMenu = () => {
		setIsMenuOpen(false);
		signOut();
	};

	return (
		<header ref={header} className="border-b border-border print:hidden">
			<div className="max-w-6xl mx-auto px-4">
				<nav
					aria-label="Main navigation"
					className="flex items-center justify-between h-16"
				>
					<div className="flex items-center gap-2.5">
						<Link
							to="/"
							aria-label="Arkadic home"
							data-travel="small-mark"
							className="rounded-md"
						>
							<Logo size={36} motion="hover" />
						</Link>
						<AlphaTag />
					</div>

					<div className="flex items-center gap-6">
						{/* Desktop nav */}
						<ul className="hidden md:flex items-center gap-6 list-none m-0 p-0">
							{links.map(({ label, to, state }) => (
								<li key={to}>
									<NavLink
										to={to}
										state={state}
										className={({ isActive }) =>
											isActive
												? "text-sm text-foreground transition-colors"
												: "text-sm text-muted-foreground hover:text-foreground transition-colors"
										}
									>
										{label}
									</NavLink>
								</li>
							))}
							{loading && (
								<li aria-hidden="true" className="invisible text-sm">
									{SIGN_IN_LINK.label}
								</li>
							)}
						</ul>

						{/* Desktop theme toggle */}
						<ThemeToggle
							value={choice}
							onChange={setChoice}
							className="hidden md:flex"
						/>

						{/* Desktop account menu */}
						{user && (
							<AccountMenu
								email={user.email}
								onSignOut={signOut}
								className="hidden md:flex"
							/>
						)}

						{/* Hamburger button */}
						<button
							type="button"
							aria-label={isMenuOpen ? "Close menu" : "Open menu"}
							aria-expanded={isMenuOpen}
							aria-controls="mobile-menu"
							onClick={() => {
								setClosesAtOnce(false);
								setIsMenuOpen((prev) => !prev);
							}}
							className="md:hidden flex items-center justify-center w-11 h-11 text-muted-foreground hover:text-foreground transition-colors"
						>
							{isMenuOpen ? <X size={22} /> : <Menu size={22} />}
						</button>
					</div>
				</nav>
			</div>

			{/* Mobile menu */}
			<nav
				id="mobile-menu"
				aria-label="Mobile navigation"
				{...(!isMenuOpen && { inert: true })}
				className={`mobile-menu md:hidden border-t border-border${isMenuOpen ? " open" : ""}${closesAtOnce ? " transition-none!" : ""}`}
			>
				<div className="overflow-hidden">
					<ul className="flex flex-col list-none m-0 p-0">
						{links.map(({ label, to, state }) => (
							<li key={to}>
								<NavLink
									to={to}
									state={state}
									onClick={() => followMenuLink(to)}
									className={mobileLinkClass}
								>
									{label}
								</NavLink>
							</li>
						))}
					</ul>
					{user && (
						<div className="border-t border-border">
							{user.email && (
								<p className="px-6 pt-4 text-sm text-muted-foreground break-all">
									Signed in as{" "}
									<span className="text-foreground">{user.email}</span>
								</p>
							)}
							<NavLink
								to={PROFILE_PATH}
								onClick={() => followMenuLink(PROFILE_PATH)}
								className={mobileLinkClass}
							>
								Profile
							</NavLink>
							<button
								type="button"
								onClick={signOutFromMenu}
								className="block w-full px-6 py-4 text-left text-sm text-muted-foreground hover:text-foreground transition-colors"
							>
								Sign out
							</button>
						</div>
					)}
					<div className="flex items-center justify-between px-6 py-4 border-t border-border">
						<span className="text-sm text-muted-foreground">Theme</span>
						<ThemeToggle value={choice} onChange={setChoice} />
					</div>
				</div>
			</nav>
		</header>
	);
}

export default Header;
