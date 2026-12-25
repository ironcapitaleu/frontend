import { Link } from "react-router";

/** The props of {@link Footer}. */
export interface FooterProps {
	/** Opens the feedback panel. */
	onSendFeedback: () => void;
}

/** The site footer: the copyright, the link to every company, the legal links, and the button that opens the feedback panel. */
function Footer({ onSendFeedback }: FooterProps) {
	return (
		<footer
			data-travel="footer"
			className="border-t border-border/50 print:hidden"
		>
			<div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
				<span className="text-sm text-muted-foreground text-center">
					© {new Date().getFullYear()} Arkadic. All rights reserved.
				</span>
				<Link
					to="/companies"
					className="text-sm text-muted-foreground hover:text-foreground transition-colors"
				>
					Companies
				</Link>
				<Link
					to="/privacy"
					className="text-sm text-muted-foreground hover:text-foreground transition-colors"
				>
					Privacy Policy
				</Link>
				<Link
					to="/sitemap"
					className="text-sm text-muted-foreground hover:text-foreground transition-colors"
				>
					Sitemap
				</Link>
				<button
					type="button"
					onClick={onSendFeedback}
					className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors"
				>
					Send feedback
				</button>
			</div>
		</footer>
	);
}

export default Footer;
