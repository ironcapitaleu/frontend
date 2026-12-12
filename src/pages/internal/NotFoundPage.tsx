import { StatusPage } from "@/components/status/StatusPage";

/** The page for an address that matches no route. The mark misses its middle pillar. */
function NotFoundPage() {
	return (
		<StatusPage
			mark="missing"
			code="404"
			title="This page is not here"
			text="The link may be old, or the address has a typo."
		/>
	);
}

export default NotFoundPage;
