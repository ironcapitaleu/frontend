import { Popover } from "@base-ui/react/popover";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button/variants";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { usePhone } from "@/hooks/usePhone";
import { cn } from "@/lib/utils";

/** Props for the {@link FilterPopover} component. */
export interface FilterPopoverProps {
	/** The name on the button. */
	label: string;
	/** What the menu has set, shown on the button. `null` when nothing is set. An empty string inverts the button and adds no text. */
	value: ReactNode;
	/** Whether the button drops its outline, for a menu that few readers need. */
	quiet?: boolean;
	/** Whether the button is small and shows only the value, or "Any", as under the bars of a column. */
	compact?: boolean;
	/** The heading of the menu. */
	title: string;
	/** One line below the heading. */
	description: string;
	/** Whether the button is out of use. */
	disabled?: boolean;
	/** Whether the menu is open. */
	open: boolean;
	/** Called when the reader opens or closes the menu. */
	onOpenChange: (open: boolean) => void;
	/** The controls of the menu. */
	children: ReactNode;
}

/**
 * A button that opens a menu with a heading and one line of description. The
 * button is inverted while `value` is not `null`. A compact button names
 * `label` for a screen reader only. Below 768 px, the menu is a sheet from the
 * bottom of the screen.
 */
export function FilterPopover({
	label,
	value,
	quiet = false,
	compact = false,
	title,
	description,
	disabled = false,
	open,
	onOpenChange,
	children,
}: FilterPopoverProps) {
	const phone = usePhone();
	const restVariant = quiet || compact ? "ghost" : "outline";
	const buttonClass = cn(
		buttonVariants({ variant: value === null ? restVariant : "inverted" }),
		"btn-tactile cursor-pointer",
		compact
			? "-mr-1.5 h-[24px] max-w-[calc(100%+0.75rem)] rounded-sm px-1.5 text-xs pointer-coarse:h-11 pointer-coarse:min-w-11"
			: "h-[36px] px-3 pointer-coarse:h-11",
		compact && value === null && "text-muted-foreground",
	);
	const buttonContent = compact ? (
		<>
			<span className="sr-only">{label}, range: </span>
			<span className="truncate">{value ?? "Any"}</span>
		</>
	) : (
		<>
			{label}
			{value}
			<ChevronDown aria-hidden="true" className="opacity-70" />
		</>
	);

	if (phone) {
		return (
			<Sheet open={open} onOpenChange={(next) => onOpenChange(next)}>
				<SheetTrigger disabled={disabled} className={buttonClass}>
					{buttonContent}
				</SheetTrigger>
				<SheetContent side="bottom">
					<div className="flex min-h-0 flex-col gap-3 overflow-y-auto pt-4 pb-6">
						<div className="flex flex-col gap-1 pr-20 pl-4">
							<SheetTitle className="font-sans text-base font-semibold">
								{title}
							</SheetTitle>
							<SheetDescription className="text-left text-sm">
								{description}
							</SheetDescription>
						</div>
						{children}
					</div>
				</SheetContent>
			</Sheet>
		);
	}

	return (
		<Popover.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
			<Popover.Trigger disabled={disabled} className={buttonClass}>
				{buttonContent}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner
					align="start"
					sideOffset={8}
					collisionPadding={16}
					className="z-50"
				>
					<Popover.Popup className="flex max-h-(--available-height) w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-popover py-4 text-popover-foreground shadow-md outline-none">
						<div className="flex flex-col gap-1 px-4">
							<Popover.Title className="font-sans text-base font-semibold">
								{title}
							</Popover.Title>
							<Popover.Description className="text-left text-sm text-muted-foreground">
								{description}
							</Popover.Description>
						</div>
						{children}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
