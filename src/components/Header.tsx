import { Menu, MessageSquare, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router";

import { Logo } from "./ui/logo";
import { ThemeToggle } from "./ui/theme-toggle";
import { useThemeContext } from "../contexts/ThemeContext";

const NAV_LINKS = [
	{ label: "Home", to: "/" },
	{ label: "Screener", to: "/screener" },
	{ label: "Side by Side", to: "/side-by-side" },
	{ label: "About", to: "/about" },
	{ label: "Contact", to: "/contact" },
	{ label: "Sign in", to: "/login" },
] as const;

/** The props of {@link Header}. */
export interface HeaderProps {
	/** Called when the visitor presses the Feedback button. */
	onFeedback: () => void;
}

/**
 * The site header: the brand mark, the links, the Feedback button, and the theme picker. Below
 * 768 px the links and the theme picker fold into a menu under the header, and the Feedback
 * button shrinks to its icon. The "Close menu" button, a link, or a tap outside the header closes
 * the menu.
 */
function Header({ onFeedback }: HeaderProps) {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const { choice, setChoice } = useThemeContext();
	const header = useRef<HTMLElement>(null);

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
		};
	}, [isMenuOpen]);

	return (
		<header ref={header} className="border-b border-border print:hidden">
			<div className="max-w-6xl mx-auto px-4">
				<nav
					aria-label="Main navigation"
					className="flex items-center justify-between h-16"
				>
					<Link to="/" aria-label="Arkadic home" className="rounded-md">
						<Logo size={36} motion="hover" />
					</Link>

					<div className="flex items-center gap-6">
						{/* Desktop nav */}
						<ul className="hidden md:flex items-center gap-6 list-none m-0 p-0">
							{NAV_LINKS.map(({ label, to }) => (
								<li key={to}>
									<NavLink
										to={to}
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
						</ul>

						<button
							type="button"
							aria-label="Feedback"
							onClick={onFeedback}
							className="btn-tactile flex h-9 items-center gap-1.5 rounded-lg border border-border px-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground max-md:w-9 max-md:justify-center max-md:px-0"
						>
							<MessageSquare size={16} aria-hidden="true" />
							<span className="max-md:hidden">Feedback</span>
						</button>

						{/* Desktop theme toggle */}
						<ThemeToggle
							value={choice}
							onChange={setChoice}
							className="hidden md:flex"
						/>

						{/* Hamburger button */}
						<button
							type="button"
							aria-label={isMenuOpen ? "Close menu" : "Open menu"}
							aria-expanded={isMenuOpen}
							aria-controls="mobile-menu"
							onClick={() => setIsMenuOpen((prev) => !prev)}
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
				className={`mobile-menu md:hidden border-t border-border${isMenuOpen ? " open" : ""}`}
			>
				<div className="overflow-hidden">
					<ul className="flex flex-col list-none m-0 p-0">
						{NAV_LINKS.map(({ label, to }) => (
							<li key={to}>
								<NavLink
									to={to}
									onClick={() => setTimeout(() => setIsMenuOpen(false), 300)}
									className={({ isActive }) =>
										`block px-6 py-4 text-sm transition-colors ${
											isActive
												? "text-foreground"
												: "text-muted-foreground hover:text-foreground"
										}`
									}
								>
									{label}
								</NavLink>
							</li>
						))}
					</ul>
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
