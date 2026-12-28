import { ExternalLink } from "lucide-react";
import * as React from "react";

import { LoadFailure } from "@/components/account/LoadFailure";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Sheet,
	SheetBody,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { usePhone } from "@/hooks/usePhone";
import { cn } from "@/lib/utils";
import { TALL_SELECT } from "./cardControls";

/** The sign of an amount in a calculation. */
export type Operator = "+" | "−" | "÷" | "×";

/** How a screen reader says a sign that prints. */
const SPOKEN = { "−": "minus", "÷": "divided by", "×": "times" } as const;

/** The filed facts and the calculation behind one value, as text ready to print. */
export interface ValueFacts {
	/** The name of the value in this period, when the select can have another one. */
	readonly name?: string;
	/** The value in full, such as `$1,120,314,000`, a ratio in percent, or a multiple, such as `12.3×`. */
	readonly value: string;
	/** The filed facts behind the value. Empty when the company file names none. */
	readonly facts: readonly FactRow[];
	/** The lines that the value adds, subtracts, or divides by, in the order of its formula. */
	readonly parts: readonly PartRow[];
	/** The lines at the top of the calculation, in place of `parts`. Examples are the sum of four quarters and the average of a balance. The name of a sum or an average holds its formula. */
	readonly lines?: readonly Omit<PartRow, "origin">[];
	/** What the calculation subtracts last, such as the 100% of the year before in a growth. */
	readonly less?: { readonly name: string; readonly value: string };
	/** Sentences under the result, such as one that names a line that the calculation misses. */
	readonly notes?: readonly string[];
	/** `true` when the value rests on an amount that our data does not hold, such as the revenue of the year before. */
	readonly lacksAmount?: boolean;
}

/** One amount as the company filed it. */
export interface FactRow {
	/** The element in words, such as `Payments to develop software`. */
	readonly name: string;
	/** The element, of US GAAP or of the company, such as `PaymentsToDevelopSoftware`. */
	readonly element: string;
	/** The part of the company that the fact covers, such as `Business segments: Cloud`. Without it, or empty, the fact covers the whole company. */
	readonly covers?: string;
	readonly period: string;
	readonly value: string;
	/** Such as `10-K, filed 20 Mar 2026`. */
	readonly filing: string;
	/** The filing on SEC EDGAR, or `null` when its address is not known. */
	readonly url: string | null;
}

/** One line of the formula of a value, such as the operating cash flow. */
export interface PartRow {
	readonly name: string;
	readonly operator: Operator;
	readonly value: string;
	/** How the line comes from the filed facts, or `null` when that is not known. */
	readonly origin: {
		readonly rules: readonly {
			readonly formula: string;
			readonly reason: string;
		}[];
		/** One step for each period that the line adds or subtracts. Empty for a line that the filing does not report. */
		readonly steps: readonly StepRow[];
		readonly leftOut: readonly LeftOutRow[];
	} | null;
}

/** The facts of one period in the calculation of a line. */
export interface StepRow {
	readonly period: string;
	readonly operator: Operator;
	readonly value: string;
	readonly facts: readonly {
		readonly name: string;
		/** The sign of the fact inside its step. */
		readonly operator: Operator;
		readonly value: string;
	}[];
}

/** A filed fact that does not count. */
export interface LeftOutRow {
	readonly name: string;
	readonly period: string;
	readonly value: string;
	/** One sentence that says why the fact does not count. */
	readonly reason: string;
}

/** One entry of a select: its key and its text. */
export interface FactsChoice {
	readonly key: string;
	readonly label: string;
}

/** Props for {@link ValueFactsSheet}. */
export interface ValueFactsSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The state of the load of the facts. The value shows in each state. */
	status: "loading" | "loaded" | "failed";
	/** Starts the load again after it failed. */
	onRetry: () => void;
	/** The facts of the chosen value, or `null` when the figure has no value in the period. */
	facts: ValueFacts | null;
	/** The figures that the reader can choose, in the order of the card. */
	figures: readonly FactsChoice[];
	figure: string;
	onFigure: (key: string) => void;
	/** The periods that the reader can choose, newest first. */
	periods: readonly FactsChoice[];
	period: string;
	onPeriod: (key: string) => void;
}

/**
 * The view behind one value of a chart or a table (DESIGN.md §8 "The filed facts of a
 * value"). It keeps two parts apart. "Filed facts" lists what the company
 * filed, each with a link to its filing on SEC EDGAR. "Our calculation" says
 * how the value comes from these facts, and names each fact that does not
 * count with the reason. While the facts load, placeholders stand in for both
 * parts. A failed load says so and offers "Try again", which moves the focus to
 * the part that loads. A value without known facts says so. The selects change
 * the value in place, so the keyboard reaches each value of the card.
 * The view is a sheet at the right, and at the bottom on a phone. Use it for a
 * value of a chart or a table. For the source of one claim, use `SourceCard`, which lists
 * at most ten inputs.
 */
export function ValueFactsSheet({
	open,
	onOpenChange,
	status,
	onRetry,
	facts,
	figures,
	figure,
	onFigure,
	periods,
	period,
	onPeriod,
}: ValueFactsSheetProps) {
	const phone = usePhone();
	const factsRegion = React.useRef<HTMLElement>(null);

	const tryAgain = () => {
		// The button goes away when the load starts.
		factsRegion.current?.focus();
		onRetry();
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side={phone ? "bottom" : "right"} className="print:hidden">
				<SheetBody className="flex flex-col gap-6">
					<header className="flex flex-col gap-3">
						<SheetTitle className="pr-12 font-serif text-xl font-normal">
							{facts?.name ?? labelOf(figures, figure)},{" "}
							{labelOf(periods, period)}
						</SheetTitle>
						<p
							aria-live="polite"
							className="text-left font-sans-serif text-2xl tabular-nums wrap-anywhere"
						>
							{facts?.value ?? "No value"}
						</p>
						{facts && (
							<SheetDescription className="text-left text-sm">
								What the company filed, and how we calculate the value from it.
							</SheetDescription>
						)}
						<div className="flex flex-wrap gap-2">
							<ChoiceSelect
								label="Figure"
								choices={figures}
								value={figure}
								onChange={onFigure}
							/>
							<ChoiceSelect
								label="Period"
								choices={periods}
								value={period}
								onChange={onPeriod}
							/>
						</div>
					</header>
					{facts && (
						<section
							ref={factsRegion}
							tabIndex={-1}
							aria-label="Facts and calculation"
							className="flex flex-col gap-6 outline-none"
						>
							{status === "loading" && <LoadingFacts />}
							{status === "failed" && (
								<LoadFailure
									text="The filed facts did not load."
									onRetry={tryAgain}
								/>
							)}
							{status === "loaded" && (
								<>
									<FiledFacts facts={facts.facts} />
									<Calculation {...facts} />
								</>
							)}
						</section>
					)}
				</SheetBody>
			</SheetContent>
		</Sheet>
	);
}

function LoadingFacts() {
	return (
		<div role="status" className="flex flex-col gap-3">
			<span className="sr-only">Loading the filed facts</span>
			{["w-32", "w-full", "w-full", "w-2/3"].map((width, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: the rows never change
				<Skeleton key={index} className={`h-5 ${width}`} />
			))}
		</div>
	);
}

function labelOf(choices: readonly FactsChoice[], key: string): string {
	return choices.find((choice) => choice.key === key)?.label ?? key;
}

function ChoiceSelect({
	label,
	choices,
	value,
	onChange,
}: {
	label: string;
	choices: readonly FactsChoice[];
	value: string;
	onChange: (key: string) => void;
}) {
	return (
		<Select value={value} onValueChange={(next) => onChange(String(next))}>
			<SelectTrigger
				aria-label={label}
				className={cn("btn-tactile", TALL_SELECT)}
			>
				<SelectValue>{() => labelOf(choices, value)}</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{choices.map((choice) => (
					<SelectItem key={choice.key} value={choice.key}>
						{choice.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

/** A part of the view, with a rule and a serif title. */
function Part({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	const id = React.useId();
	return (
		<section
			aria-labelledby={id}
			className="flex flex-col gap-3 border-t-2 border-foreground pt-3"
		>
			<h3 id={id} className="font-serif text-lg">
				{title}
			</h3>
			{children}
		</section>
	);
}

/**
 * A name at the left and an amount at the right, with its sign in front. An
 * amount below zero after a sign stands in parentheses, so two signs never meet.
 */
function AmountLine({
	name,
	operator,
	value,
}: {
	name: React.ReactNode;
	operator?: Operator;
	value: string;
}) {
	const signed = operator !== undefined && operator !== "+";
	return (
		<div className="flex items-baseline justify-between gap-4">
			<span className="min-w-0 wrap-anywhere">{name}</span>
			<span className="shrink-0 font-monospace">
				{signed && (
					<>
						<span aria-hidden="true">{operator} </span>
						<span className="sr-only">{SPOKEN[operator]} </span>
					</>
				)}
				{signed && value.startsWith("−") ? `(${value})` : value}
			</span>
		</div>
	);
}

function FiledFacts({ facts }: { facts: readonly FactRow[] }) {
	return (
		<Part title="Filed facts">
			{facts.length === 0 ? (
				<p className="text-left text-sm">
					The filed facts behind this value are not in our data.
				</p>
			) : (
				<ul className="flex flex-col divide-y divide-border text-sm">
					{facts.map((fact) => (
						<li
							key={`${fact.element} ${fact.covers} ${fact.period} ${fact.filing}`}
							className="flex flex-col gap-1 py-3 first:pt-0"
						>
							<AmountLine name={fact.name} value={fact.value} />
							<p className="text-left font-monospace text-xs text-muted-foreground wrap-anywhere">
								{fact.element}
							</p>
							{fact.covers && (
								<p className="text-left text-sm text-muted-foreground wrap-anywhere">
									{fact.covers}
								</p>
							)}
							<p className="flex flex-wrap items-center justify-between gap-x-4 text-left text-sm text-muted-foreground">
								<span>{fact.period}</span>
								{fact.url === null ? (
									<span>{fact.filing}</span>
								) : (
									<a
										href={fact.url}
										target="_blank"
										rel="noreferrer"
										aria-label={`${fact.filing}: ${fact.name}, opens SEC EDGAR in a new tab`}
										className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 pointer-coarse:min-h-11"
									>
										{fact.filing}
										<ExternalLink className="size-3.5" aria-hidden="true" />
									</a>
								)}
							</p>
						</li>
					))}
				</ul>
			)}
		</Part>
	);
}

function Calculation({
	parts,
	lines = parts,
	less,
	notes = [],
	value,
}: Pick<ValueFacts, "parts" | "lines" | "less" | "notes" | "value">) {
	// If no line has known facts, "Filed facts" already says so.
	const explained = parts.some(({ origin }) => origin !== null) ? parts : [];
	return (
		<Part title="Our calculation">
			<div className="flex flex-col gap-1 text-sm">
				{lines.map((line) => (
					<AmountLine key={line.name} {...line} />
				))}
				{less && <AmountLine {...less} operator="−" />}
				<div className="border-t border-border pt-1 font-semibold">
					<AmountLine name="Result" value={value} />
				</div>
			</div>
			{notes.map((note) => (
				<p key={note} className="text-left text-sm text-muted-foreground">
					{note}
				</p>
			))}
			{explained.map((part) => (
				<PartOrigin key={part.name} part={part} />
			))}
		</Part>
	);
}

function PartOrigin({ part: { name, origin } }: { part: PartRow }) {
	return (
		<div className="flex flex-col gap-3 border-t border-border pt-3 text-sm">
			<h4 className="font-semibold">{name}</h4>
			{origin === null ? (
				<p className="text-left text-sm">
					We do not know which filed facts give this amount.
				</p>
			) : (
				<>
					{origin.rules.map(({ formula, reason }) => (
						<div key={formula} className="flex flex-col gap-1">
							<p className="text-left text-sm">{formula}</p>
							<p className="text-left text-sm text-muted-foreground">
								{reason}
							</p>
						</div>
					))}
					{origin.steps.length > 0 && (
						<h5 className="text-muted-foreground">Facts that count</h5>
					)}
					{origin.steps.map((step) => (
						<div key={step.period} className="flex flex-col gap-1">
							<AmountLine
								name={step.period}
								operator={step.operator}
								value={step.value}
							/>
							<div className="pl-4 text-muted-foreground">
								{step.facts.length === 1 && step.facts[0].operator === "+"
									? step.facts[0].name
									: step.facts.map((fact) => (
											<AmountLine key={fact.name} {...fact} />
										))}
							</div>
						</div>
					))}
					{origin.leftOut.length > 0 && (
						<>
							<h5 className="text-muted-foreground">Facts that do not count</h5>
							<ul className="flex flex-col gap-3">
								{origin.leftOut.map((fact) => (
									<li
										key={`${fact.name} ${fact.period}`}
										className="flex flex-col gap-1"
									>
										<AmountLine name={fact.name} value={fact.value} />
										<p className="text-left text-sm text-muted-foreground">
											{fact.period}. {fact.reason}
										</p>
									</li>
								))}
							</ul>
						</>
					)}
				</>
			)}
		</div>
	);
}
