import { Columns3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { ALL_COLUMNS, type NumberColumn } from "./ScreenerTable.logic";
import type { NumericRowField } from "./screener.logic";

/** Props for the {@link ColumnPicker} component. */
export interface ColumnPickerProps {
	/** The number columns that the table shows. */
	columns: readonly NumberColumn[];
	/** Called with the field of the column that the reader turns on or off. */
	onToggle: (field: NumericRowField) => void;
	className?: string;
}

/**
 * The button "Columns" and its menu. The menu lists every number column in the
 * order of the table, with a check mark at each one that shows. It stays open
 * after a press, so the reader changes several columns at once. The company
 * column always shows, so the menu does not list it.
 */
export function ColumnPicker({
	columns,
	onToggle,
	className,
}: ColumnPickerProps) {
	return (
		// Not modal, so the reader can scroll the table while the menu is open.
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger
				render={
					<Button
						variant="outline"
						className={cn(
							"btn-tactile h-[36px] px-3 pointer-coarse:h-11",
							className,
						)}
					/>
				}
			>
				<Columns3 aria-hidden="true" />
				Columns
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" sideOffset={8} className="w-[270px] p-2">
				{ALL_COLUMNS.map((column) => (
					<DropdownMenuCheckboxItem
						key={column.field}
						checked={columns.includes(column)}
						onCheckedChange={() => onToggle(column.field)}
						className="h-[34px] cursor-pointer pr-2.5 pl-9 text-base pointer-coarse:h-11 [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:right-auto [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:left-2.5"
					>
						{column.label}
					</DropdownMenuCheckboxItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
