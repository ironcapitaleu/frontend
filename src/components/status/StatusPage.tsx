import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { ApexMark } from "@/components/ui/logo";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/**
 * Which part of the mark tells the story:
 * - `missing`: the middle pillar is gone, because the page is not there.
 * - `broken`: the roof has slipped off the pillars, because something broke.
 */
export type StatusMarkState = "missing" | "broken";

const MARK_CLASS: Readonly<Record<StatusMarkState, string>> = {
	missing: "apex-missing",
	broken: "apex-slipped",
};

/** The props of {@link StatusPage}. */
export interface StatusPageProps {
	/** How the mark shows the status. */
	mark: StatusMarkState;
	/** The short code over the title, such as `404`. */
	code: string;
	/** The title of the page. */
	title: string;
	/** One line that says what happened and what to do. */
	text: string;
	/** An extra action before the links to the Screener and home, such as a retry. */
	action?: ReactNode;
}

/**
 * The layout of the 404 and error pages: the mark in metal, changed to tell
 * what went wrong, then the code, the title, the line, and the ways out.
 *
 * @param props - See {@link StatusPageProps}.
 */
export function StatusPage({
	mark,
	code,
	title,
	text,
	action,
}: StatusPageProps) {
	return (
		<div className="flex-1 flex items-center justify-center px-4 py-16">
			<section className="flex flex-col items-center gap-4.5 text-center">
				<ApexMark
					width={150}
					finish="metal"
					className={cn("w-30 sm:w-37.5 h-auto", MARK_CLASS[mark])}
				/>
				<span className="font-monospace text-xs tracking-[0.2em] text-muted-foreground">
					{code}
				</span>
				<Heading level={1} variant="page">
					{title}
				</Heading>
				<Text font="sans" tone="muted" className="max-w-[36ch] text-center">
					{text}
				</Text>
				<div className="flex flex-wrap justify-center gap-2.5">
					{action}
					<Button render={<Link to="/screener" />}>Go to the Screener</Button>
					<Button variant="outline" render={<Link to="/" />}>
						Home
					</Button>
				</div>
			</section>
		</div>
	);
}
