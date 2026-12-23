import { useState } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { FilterPopover } from "./FilterPopover";

/** Props for the {@link MoreMenu} component. */
export interface MoreMenuProps {
	/** Whether the screener shows the companies that stopped filing. */
	stoppedFilersShown: boolean;
	/** Called with the new state when the reader presses the switch. */
	onStoppedFilersChange: (shown: boolean) => void;
	/** Called when the reader opens the menu. */
	onOpen?: () => void;
	/** Whether the button is out of use, as while the data loads. */
	disabled?: boolean;
}

/**
 * The menu "More" of the filter row, for options that few readers need. It
 * holds the switch that adds the companies that stopped filing. While the
 * switch is on, the button is inverted, and it says so once the menu closes.
 */
export function MoreMenu({
	stoppedFilersShown,
	onStoppedFilersChange,
	onOpen,
	disabled,
}: MoreMenuProps) {
	const [open, setOpen] = useState(false);
	// The text waits until the menu closes. A button that grows under an open
	// menu moves the switch away from the pointer.
	const shownText = open ? "" : <span>incl. stopped filing</span>;
	return (
		<FilterPopover
			label="More"
			value={stoppedFilersShown ? shownText : null}
			quiet
			title="More filters"
			description="A company stopped filing if it filed no annual or quarterly report in the 15 months before the date of the data."
			disabled={disabled}
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (next) onOpen?.();
			}}
		>
			<div className="flex min-h-[36px] items-center gap-3 px-4 pointer-coarse:min-h-11">
				<Switch
					id="include-stopped-filers"
					checked={stoppedFilersShown}
					onCheckedChange={(checked) => onStoppedFilersChange(checked)}
				/>
				<Label htmlFor="include-stopped-filers" className="text-base">
					Include companies that stopped filing
				</Label>
			</div>
		</FilterPopover>
	);
}
