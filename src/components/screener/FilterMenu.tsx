import { Check } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import { Distribution } from "./Distribution";
import { positionOf, ticksOf } from "./distribution.logic";
import { FilterPopover } from "./FilterPopover";
import {
	boundText,
	countMissing,
	fieldDefinition,
	type RangeDraft,
	rangeOptions,
	readDraft,
	UNEDITED,
} from "./filterMenu.logic";
import {
	comparableRows,
	describeActiveFilters,
	type FieldUnit,
	type FilterState,
	fieldLabel,
	fieldUnit,
	filterRows,
	formatBound,
	isMoney,
	type NumericRowField,
	OPEN_RANGE,
	type Range,
	setRange,
} from "./screener.logic";

/** What the error line asks for, per unit. */
const TEXT_HINT: Readonly<Record<FieldUnit, string>> = {
	amount: "Write an amount such as 1.5B or 300M.",
	ratio: "Write a percentage such as 20%.",
};

/** The two ends, each with the name of its text field. */
const ENDS = [
	{ end: "min", label: "From" },
	{ end: "max", label: "To" },
] as const;

/** Props for the {@link FilterMenu} component. */
export interface FilterMenuProps {
	/** The field that the menu filters by. */
	field: NumericRowField;
	/** The companies that the screener shows, before any filter. */
	rows: readonly ScreenerRow[];
	/** The filters in force. The counts of the menu respect the other filters. */
	filters: FilterState;
	/**
	 * Called with the new range of `field`. Two open ends remove the filter. The
	 * ends are as typed, so pass the range to `setRange`, which orders them.
	 */
	onRangeChange: (range: Range) => void;
	/** Called when the reader opens the menu. */
	onOpen?: () => void;
	/** Whether the button is out of use, as while the data loads. */
	disabled?: boolean;
}

/**
 * One filter of the screener: a button that names the field and its range,
 * and a menu that sets the range. The menu offers ready-made ranges, each
 * with the number of companies it gives, and the fields "From" and "To".
 * It also says how many companies report the figure. While the filter
 * is set, the button is inverted.
 *
 * A press on a ready-made range applies it at once, and a second press removes
 * it. The two text fields apply together, when the reader presses Enter, leaves
 * them, or presses "Show". Text that names no number gets an error line, and the
 * range stays as it was. If the menu closes with such text, the text is dropped.
 * Escape drops any text. "Show" gives the number of companies in the range.
 * Enter and "Show" also close the menu.
 */
export function FilterMenu({
	field,
	rows,
	filters,
	onRangeChange,
	onOpen,
	disabled = false,
}: FilterMenuProps) {
	const [open, setOpen] = React.useState(false);
	const active = describeActiveFilters(filters).find(
		(filter) => filter.field === field,
	);

	return (
		<FilterPopover
			label={fieldLabel(field)}
			value={
				active ? <span className="font-monospace">{active.value}</span> : null
			}
			title={fieldLabel(field)}
			description={fieldDefinition(field)}
			disabled={disabled}
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (next) onOpen?.();
			}}
		>
			<RangePicker
				field={field}
				rows={rows}
				filters={filters}
				onRangeChange={onRangeChange}
				onDone={() => setOpen(false)}
			/>
		</FilterPopover>
	);
}

/** Props for the {@link RangePicker} component. */
export interface RangePickerProps
	extends Omit<FilterMenuProps, "disabled" | "onOpen"> {
	/** Called when the reader is done, so the menu closes. */
	onDone: () => void;
	/** Whether the distribution stands in place of the ready-made ranges. */
	withBars?: boolean;
}

/**
 * The ready-made ranges or the larger distribution, and the two text fields. It
 * mounts with the menu, so each opening starts without a draft.
 */
export function RangePicker({
	field,
	rows,
	filters,
	onRangeChange,
	onDone,
	withBars = false,
}: RangePickerProps) {
	const [draft, setDraft] = React.useState<RangeDraft>(UNEDITED);
	const [showErrors, setShowErrors] = React.useState(false);
	const id = React.useId();
	const unit = fieldUnit(field);
	const range = filters.ranges[field] ?? OPEN_RANGE;
	const reading = React.useMemo(
		() => readDraft(draft, range, unit),
		[draft, range, unit],
	);
	const options = React.useMemo(
		() => (withBars ? [] : rangeOptions(rows, filters, field)),
		[rows, filters, field, withBars],
	);
	// Counts with the text of the fields, because "Show" applies it.
	const matchCount = React.useMemo(() => {
		const next = reading.valid
			? setRange(filters, field, reading.range)
			: filters;
		return filterRows(rows, next).length;
	}, [rows, filters, field, reading]);
	const hasError = showErrors && !reading.valid;

	const pick = (next: Range) => {
		setDraft(UNEDITED);
		setShowErrors(false);
		onRangeChange(next);
	};

	/** Applies the two text fields, and returns whether both name a bound. */
	const applyDraft = (): boolean => {
		if (!reading.valid) {
			setShowErrors(true);
			return false;
		}
		if (draft.min !== null || draft.max !== null) pick(reading.range);
		return true;
	};

	return (
		<>
			{withBars ? (
				<RangeBars
					field={field}
					rows={rows}
					filters={filters}
					onRangeChange={pick}
				/>
			) : null}
			{options.length > 0 ? (
				<fieldset className="flex flex-col px-2">
					<legend className="sr-only">Ready-made ranges</legend>
					{options.map((option) => (
						<button
							key={option.label}
							type="button"
							aria-pressed={option.active}
							// Keeps the focus in the text field. Its blur applies the text first,
							// and a press on a range that the text names then removes the filter.
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => pick(option.active ? OPEN_RANGE : option.range)}
							className="flex h-[34px] cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:font-medium pointer-coarse:h-11"
						>
							<Check
								aria-hidden="true"
								className={cn("size-4", option.active ? "" : "invisible")}
							/>
							<span className="flex-1">{option.label}</span>
							<span className="font-monospace text-muted-foreground">
								{option.count.toLocaleString("en-US")}
							</span>
						</button>
					))}
				</fieldset>
			) : null}
			<form
				noValidate
				className="flex flex-col gap-3 border-t border-border px-4 pt-3"
				onSubmit={(event) => {
					event.preventDefault();
					if (applyDraft()) onDone();
				}}
				onBlur={(event) => {
					if (!event.currentTarget.contains(event.relatedTarget)) applyDraft();
				}}
				onKeyDown={(event) => {
					// Escape closes the menu, and the focus then leaves the form.
					if (event.key === "Escape") setDraft(UNEDITED);
				}}
			>
				<div className="grid grid-cols-2 gap-3">
					{ENDS.map(({ end, label }) => (
						<div key={end} className="flex flex-col gap-1">
							<Label
								htmlFor={`${id}-${end}`}
								className="text-sm font-normal text-muted-foreground"
							>
								{label}
							</Label>
							<Input
								id={`${id}-${end}`}
								type="text"
								autoComplete="off"
								placeholder="Any"
								value={draft[end] ?? boundText(range[end], unit)}
								aria-invalid={hasError && reading[end]}
								aria-describedby={
									hasError && reading[end] ? `${id}-error` : undefined
								}
								onChange={(event) => {
									setShowErrors(false);
									setDraft((previous) => ({
										...previous,
										[end]: event.target.value,
									}));
								}}
								className="h-[40px] font-monospace text-foreground pointer-coarse:h-11"
							/>
						</div>
					))}
				</div>
				{hasError ? (
					<p
						id={`${id}-error`}
						role="alert"
						className="text-left text-sm text-destructive"
					>
						{TEXT_HINT[unit]}
					</p>
				) : null}
				<CoverageNote field={field} rows={rows} />
				<div className="flex justify-between">
					<Button
						type="button"
						variant="outline"
						className="btn-tactile h-[36px] px-3 pointer-coarse:h-11"
						// Keeps the focus in the text field, so no error line moves the button.
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => pick(OPEN_RANGE)}
					>
						Clear
					</Button>
					<Button
						type="submit"
						className="btn-tactile h-[36px] px-3 pointer-coarse:h-11"
					>
						Show{" "}
						<span className="font-monospace">
							{matchCount.toLocaleString("en-US")}
						</span>
					</Button>
				</div>
			</form>
		</>
	);
}

/**
 * How many companies report a figure. For money, only the companies in US
 * dollars count, because a range on money keeps no others.
 */
export function CoverageNote({
	field,
	rows,
}: Pick<FilterMenuProps, "field" | "rows">) {
	const reportedCount = React.useMemo(() => {
		const comparable = comparableRows(rows, field);
		return comparable.length - countMissing(comparable, field);
	}, [rows, field]);
	return (
		<p className="text-left text-sm text-muted-foreground">
			<span className="font-monospace">
				{reportedCount.toLocaleString("en-US")}
			</span>{" "}
			of{" "}
			<span className="font-monospace">
				{rows.length.toLocaleString("en-US")}
			</span>{" "}
			companies report it{isMoney(field) ? " in US dollars" : null}.
		</p>
	);
}

/** The larger distribution of a menu, with values named under its bars. */
function RangeBars({
	field,
	rows,
	filters,
	onRangeChange,
}: Pick<FilterMenuProps, "field" | "rows" | "filters" | "onRangeChange">) {
	const matched = React.useMemo(
		() => filterRows(rows, filters),
		[rows, filters],
	);
	return (
		<div className="flex flex-col gap-1 px-4">
			<Distribution
				field={field}
				rows={rows}
				matched={matched}
				range={filters.ranges[field] ?? OPEN_RANGE}
				onRangeChange={onRangeChange}
				className="h-[88px]"
				// Keeps the focus in the text field, so its text does not replace the drag.
				onMouseDown={(event) => event.preventDefault()}
			/>
			<DistributionTicks field={field} />
		</div>
	);
}

/** The values under the bars of a distribution, each at its place on the scale. */
export function DistributionTicks({ field }: { field: NumericRowField }) {
	return (
		<div
			aria-hidden="true"
			className="relative h-[18px] font-monospace text-xs text-muted-foreground"
		>
			{ticksOf(field).map((tick) => (
				<span
					key={tick}
					className="absolute -translate-x-1/2"
					style={{ left: `${positionOf(field, tick) * 100}%` }}
				>
					{formatBound(tick, fieldUnit(field))}
				</span>
			))}
		</div>
	);
}
