import { StatusPage } from "@/components/status/StatusPage";
import { Button } from "@/components/ui/button";

/** The props of {@link ErrorPage}. */
export interface ErrorPageProps {
	/** Renders the page that failed again, or loads the document again if its code did not load. */
	onRetry: () => void;
}

/**
 * The page shown when a page throws while it renders. The roof of the mark
 * has slipped off the pillars: something broke.
 *
 * @param props - See {@link ErrorPageProps}.
 */
function ErrorPage({ onRetry }: ErrorPageProps) {
	return (
		<StatusPage
			mark="broken"
			code="ERROR"
			title="Something went wrong"
			text="The page could not load. Try again in a moment."
			action={
				<Button variant="outline" onClick={onRetry}>
					Try again
				</Button>
			}
		/>
	);
}

export default ErrorPage;
