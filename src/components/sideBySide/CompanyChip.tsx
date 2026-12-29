import { X } from "lucide-react";

import {
	FADE_TRANSITION,
	FADED_CLASS,
	previewsOnHover,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { slotColor } from "./comparisonChart";

/** What a {@link CompanyChip} shows after the name. */
export type CompanyChipStatus =
	| { readonly kind: "drawn" }
	| { readonly kind: "loading" }
	| { readonly kind: "failed"; readonly onRetry?: () => void }
	| { readonly kind: "unknown" }
	| { readonly kind: "other-currency"; readonly currency: string };

/** Props for {@link CompanyChip}. */
export interface CompanyChipProps {
	/** The main ticker, or the ticker as typed when no company has it. */
	ticker: string;
	/** The name from `companies.json`. Leave it out for an unknown ticker. */
	name?: string;
	/** The color slot, `1` to `5`. */
	slot: number;
	/** What the chip shows after the name. */
	status: CompanyChipStatus;
	/** Removes the company and frees its slot. */
	onRemove: () => void;
	/**
	 * The focus of a company that can take it. With it, the body of the chip is
	 * a toggle button. Leave it out for a company that takes no focus.
	 */
	focus?: CompanyChipFocus;
}

/** The focus of one {@link CompanyChip}, from the focus of the page. */
export interface CompanyChipFocus {
	/** `true` when the focus names the company. */
	pressed: boolean;
	/** `true` when the focus fades the company. */
	faded: boolean;
	/** Adds the company to the focus or takes it out. */
	onToggle: () => void;
	/** Clears the focus, on `Escape`. */
	onClear: () => void;
	/** Starts the preview of the company with `true`, and ends it with `false`. */
	onPreview: (previews: boolean) => void;
}

/**
 * One company of Side by Side (DESIGN.md §9 "Regions" and "States"). The chip
 * carries the swatch of its slot, the ticker in mono, the name, and a ×
 * that removes the company. A loading file reads "Loading". A failed file
 * reads "Could not load" and keeps its swatch. It offers "Retry" when a
 * retry can help. A company
 * in another currency reads "Reports in EUR", with its currency. An unknown
 * ticker shows as a dashed chip with no swatch that reads "Unknown ticker".
 *
 * With a `focus`, the chip is the legend entry of its company (DESIGN.md §9
 * "Regions"): its body is a toggle button with `aria-pressed`, beside the ×.
 * A click sets the focus, and a hover with a fine pointer, or keyboard focus,
 * previews it. `Escape` clears the focus.
 */
export function CompanyChip({
	ticker,
	name,
	slot,
	status,
	onRemove,
	focus,
}: CompanyChipProps) {
	const unknown = status.kind === "unknown";
	const body = (
		<>
			{!unknown && (
				<span
					aria-hidden="true"
					className="size-2.5 rounded-xs"
					style={{ backgroundColor: slotColor(slot) }}
				/>
			)}
			<span className="font-monospace text-muted-foreground tabular-nums">
				{ticker}
			</span>
			{name && <span>{name}</span>}
		</>
	);
	return (
		<span
			data-slot="company-chip"
			className={cn(
				"inline-flex items-center gap-2 rounded-sm border py-1 pr-1 pl-2.5 text-xs",
				unknown
					? "border-dashed border-muted-foreground text-muted-foreground"
					: "border-muted-foreground",
				focus?.pressed && "bg-muted",
			)}
		>
			{focus ? (
				<button
					type="button"
					aria-label={name ?? ticker}
					aria-pressed={focus.pressed}
					className={cn(
						"btn-tactile -my-1 -ml-2.5 inline-flex items-center gap-2 self-stretch rounded-xs py-1 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring",
						FADE_TRANSITION,
						focus.faded && FADED_CLASS,
					)}
					onClick={focus.onToggle}
					onKeyDown={(event) => {
						if (event.key !== "Escape") return;
						// The focus uses the key, so it does not also leave a paused feedback mode.
						if (focus.pressed || focus.faded) event.preventDefault();
						focus.onClear();
					}}
					onPointerEnter={() => {
						if (previewsOnHover()) focus.onPreview(true);
					}}
					onPointerLeave={() => focus.onPreview(false)}
					onFocus={(event) => {
						if (event.currentTarget.matches(":focus-visible")) {
							focus.onPreview(true);
						}
					}}
					onBlur={() => focus.onPreview(false)}
				>
					{body}
				</button>
			) : (
				body
			)}
			<ChipStatus status={status} />
			<button
				type="button"
				aria-label={`Remove ${name ?? ticker}`}
				className="btn-tactile inline-flex size-6 items-center justify-center rounded-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
				onClick={onRemove}
			>
				<X aria-hidden="true" className="size-3.5" />
			</button>
		</span>
	);
}

function ChipStatus({ status }: { status: CompanyChipStatus }) {
	switch (status.kind) {
		case "loading":
			return <span className="text-muted-foreground">Loading</span>;
		case "failed":
			return (
				<>
					<span className="text-destructive">Could not load</span>
					{status.onRetry && (
						<button
							type="button"
							className="btn-tactile rounded-xs underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
							onClick={status.onRetry}
						>
							Retry
						</button>
					)}
				</>
			);
		case "unknown":
			return <span>Unknown ticker</span>;
		case "other-currency":
			return (
				<span className="text-muted-foreground">
					Reports in {status.currency}
				</span>
			);
		default:
			return null;
	}
}
