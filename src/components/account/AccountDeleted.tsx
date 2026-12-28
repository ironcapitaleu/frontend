import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

/**
 * The content of the page after the deletion of the account. It confirms the
 * deletion and says what still works without an account.
 */
export function AccountDeleted() {
	return (
		<div className="flex-1 flex items-center justify-center px-4 py-16">
			<section className="flex flex-col items-center gap-4.5 text-center">
				<Heading level={1} variant="page">
					Your account is deleted
				</Heading>
				<Text
					font="sans"
					tone="muted"
					className="max-w-[48ch] text-center text-balance"
				>
					Your saved items are gone, and your API keys stop working within 60
					seconds. The screener and the company pages stay open to you.
				</Text>
				<Button
					variant="outline"
					className="btn-tactile pointer-coarse:min-h-11"
					render={<Link to="/" />}
				>
					Go to the home page
				</Button>
			</section>
		</div>
	);
}
