import { Search } from "lucide-react";
import type * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * The search field with the grey ring, the canonical modern spark of the
 * design language (DESIGN.md §5). At rest the ring is a still grey hairline, at
 * 3:1 on the page. While the field has focus a flow of greys, each at 3:1 on
 * the page, moves around it and a soft glow shows behind it. It forwards the
 * input props, except `type` (always `search`) and `className` (which styles
 * the wrapper), so a page controls it with `value` and `onChange`. Without
 * props it carries a general placeholder and label.
 */
function SearchBar({
	className,
	placeholder = "Search companies, tickers, funds…",
	"aria-label": ariaLabel = "Search",
	...inputProps
}: Omit<React.ComponentProps<typeof Input>, "type">) {
	return (
		<div
			className={cn(
				"relative w-full max-w-xl p-[1.5px] group/search",
				className,
			)}
		>
			<div
				aria-hidden="true"
				className="absolute -inset-1 rounded-2xl bg-search-flow opacity-0 blur-md transition-opacity duration-300 group-focus-within/search:opacity-55 pointer-events-none"
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 rounded-xl bg-search-ring pointer-events-none"
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 rounded-xl bg-search-flow opacity-0 transition-opacity duration-300 group-focus-within/search:opacity-100 pointer-events-none"
			/>
			<div className="relative flex items-center bg-background rounded-[calc(var(--radius-xl)-1.5px)]">
				<Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
				<Input
					type="search"
					placeholder={placeholder}
					className="h-12 pl-10 pr-2 md:pr-4 text-xl text-ellipsis bg-transparent border-none ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 rounded-xl"
					aria-label={ariaLabel}
					{...inputProps}
				/>
			</div>
		</div>
	);
}

export default SearchBar;
