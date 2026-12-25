import type { ReactNode } from "react";

import { Link } from "react-router";

import { Heading } from "@/components/ui/heading";
import { Container } from "@/components/ui/section";
import { Text, TextLink } from "@/components/ui/text";
import { useSendFeedback } from "@/contexts/SendFeedbackContext";
import { useScrollToHash } from "@/hooks/useScrollToHash";

/**
 * A real figure and the two filed values behind it, in billion USD. The owner chose Apple for this
 * example, and not the house example, Berkshire Hathaway.
 */
const EXAMPLE = {
	company: "Apple Inc., fiscal year 2026, in billion USD",
	figure: "Free cash flow",
	value: "136.056",
	parts: [
		{
			sign: "=",
			name: "Operating cash flow",
			tag: "NetCashProvidedByUsedInOperatingActivities",
			value: "145.097",
		},
		{
			sign: "−",
			name: "Capital expenditures",
			tag: "PaymentsToAcquirePropertyPlantAndEquipment",
			value: "9.041",
		},
	],
	filing: "Both lines: annual report (Form 10-K), filed 2026-11-03",
	url: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm",
} as const;

const STEPS = [
	{
		title: "The company files a report",
		text: "Companies listed in the United States report their accounts to the SEC, the market regulator. The reports are public.",
	},
	{
		title: "We keep the values as filed",
		text: "Companies use different names for the same account. We place each account under one common name, so that one company compares with another.",
	},
	{
		title: "We calculate with a fixed formula",
		text: "Free cash flow, for example, is operating cash flow minus capital expenditures. If one of the two is missing, we show no free cash flow. We do not estimate it.",
	},
] as const;

/** The company search is on the home page, so "Company pages" leads there. */
const TOOLS = [
	{
		name: "Company pages",
		to: "/",
		text: "Search for a company. Its page shows revenue, profit, cash, debt, and share count over the years, with the list of filings.",
	},
	{
		name: "Screener",
		to: "/screener",
		text: "Companies selected by size, growth, margins, and other measures.",
	},
	{
		name: "Side by Side",
		to: "/side-by-side",
		text: "Several companies compared on one chart.",
	},
] as const;

const MISSING = [
	"Only free cash flow opens its own source so far. For the other figures, the Filings tab of each company lists its reports.",
	"Some companies have gaps in their figures.",
	"Share prices are not included, and so there is no P/E ratio.",
	"The companies are those that report to the SEC.",
] as const;

/** The About page: what Arkadic gives, how a figure comes from a report, and what is missing. */
function AboutPage() {
	useScrollToHash();

	return (
		<Container width="wide" className="px-4">
			<Statement />
			<Band title="One figure, traced">
				<Lead>
					Every figure begins in a report that the company filed. Here is one,
					traced to its source.
				</Lead>
				<Receipt />
			</Band>
			<Band title="From the report to the figure">
				<Steps />
			</Band>
			<Band title="What Arkadic offers">
				<Tools />
			</Band>
			<Band title="What we leave to you">
				<Text
					tone="foreground"
					className="max-w-[24em] text-left text-2xl leading-snug md:text-3xl"
				>
					No advice to buy or sell. No ratings. No price targets.
				</Text>
				<Copy>
					We make the facts easy to find and easy to check. What they mean for
					you is your decision. We do not provide opinions.
				</Copy>
			</Band>
			<Band title="What is still missing" id="missing">
				<Missing />
			</Band>
			<Band title="Who we are">
				<Lead>
					A security is not a blinking number on a screen. It is a claim on a
					real business, with real economics, real risks, and a real future.
				</Lead>
				<Copy>
					We want to make it easy for you to look at the facts, and decide for
					yourself.
				</Copy>
				<Copy>
					Arkadic is made in Zürich, Switzerland, for people who want to
					understand a business before they own a part of it.
				</Copy>
			</Band>
		</Container>
	);
}

function Statement() {
	return (
		<div className="flex flex-col items-center gap-7 py-14 text-center md:gap-9 md:py-28">
			<Heading
				level={1}
				variant="hero"
				className="max-w-[15em] text-balance leading-[1.18] md:text-60"
			>
				Every successful investment begins with a deep understanding of the
				business.
			</Heading>
			<Text className="max-w-[30em] text-center text-xl leading-normal text-balance md:text-2xl md:leading-normal">
				Arkadic presents the financial record of public companies, drawn from
				their own filings. The judgement is yours.
			</Text>
		</div>
	);
}

/** A section under a 2 px ink rule: the title on the left, and the content beside it from 1024 px. */
function Band({
	title,
	id,
	children,
}: {
	title: string;
	id?: string;
	children: ReactNode;
}) {
	const titleId = id === undefined ? undefined : `${id}-title`;

	return (
		<section
			id={id}
			aria-labelledby={titleId}
			tabIndex={id === undefined ? undefined : -1}
			className="grid outline-none gap-6 border-t-2 border-foreground pt-8 pb-14 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-14 lg:pt-9 lg:pb-18"
		>
			<Heading id={titleId} className="text-3xl leading-tight text-balance">
				{title}
			</Heading>
			<div className="flex min-w-0 flex-col gap-5">{children}</div>
		</section>
	);
}

/** The opening sentence of a section, in the brand voice. */
function Lead({ children }: { children: ReactNode }) {
	return (
		<Text
			tone="foreground"
			className="max-w-[26em] text-left text-xl leading-normal text-pretty md:text-2xl md:leading-normal"
		>
			{children}
		</Text>
	);
}

/** A paragraph of the page. */
function Copy({ children }: { children: ReactNode }) {
	return (
		<Text
			font="sans"
			className="max-w-[62ch] text-left text-xl leading-relaxed"
		>
			{children}
		</Text>
	);
}

function Receipt() {
	return (
		<div className="rounded-lg border border-border px-4 py-5 text-lg md:px-7 md:py-6">
			<div className="text-muted-foreground">{EXAMPLE.company}</div>
			<div className="flex items-baseline justify-between gap-3 pt-3 pb-5">
				<span className="font-classic text-2xl font-semibold md:text-3xl">
					{EXAMPLE.figure}
				</span>
				<span className="font-monospace text-3xl font-medium md:text-5xl">
					{EXAMPLE.value}
				</span>
			</div>
			{EXAMPLE.parts.map(({ sign, name, tag, value }) => (
				<div
					key={tag}
					className="grid grid-cols-[1rem_minmax(0,1fr)_auto] items-baseline gap-3 border-t border-border py-4"
				>
					<span className="font-monospace text-muted-foreground">{sign}</span>
					<div className="min-w-0">
						<div className="text-xl">{name}</div>
						<div className="mt-1 font-monospace text-base break-all text-muted-foreground">
							{tag}
						</div>
					</div>
					<span className="font-monospace text-xl">{value}</span>
				</div>
			))}
			<div className="flex flex-col justify-between gap-x-6 gap-y-1 border-t border-foreground pt-4 leading-relaxed md:flex-row">
				<span className="text-muted-foreground">{EXAMPLE.filing}</span>
				<TextLink
					href={EXAMPLE.url}
					target="_blank"
					rel="noreferrer"
					className="py-2.5 underline-offset-4 md:py-0"
				>
					Open the filing on SEC EDGAR
				</TextLink>
			</div>
		</div>
	);
}

function Steps() {
	return (
		<ol className="m-0 flex list-none flex-col gap-7 p-0">
			{STEPS.map(({ title, text }, index) => (
				<li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
					<span
						aria-hidden="true"
						className="font-classic text-2xl leading-tight text-muted-foreground"
					>
						{index + 1}
					</span>
					<div className="flex flex-col gap-1.5">
						<strong className="text-xl font-semibold">{title}</strong>
						<Copy>{text}</Copy>
					</div>
				</li>
			))}
		</ol>
	);
}

function Tools() {
	return (
		<ul className="m-0 list-none p-0">
			{TOOLS.map(({ name, to, text }) => (
				<li
					key={name}
					className="grid items-baseline gap-x-6 gap-y-1 border-t border-border py-2 text-xl md:grid-cols-[10rem_minmax(0,1fr)]"
				>
					<TextLink
						render={<Link to={to} />}
						className="py-2.5 font-semibold underline-offset-4"
					>
						{name}
					</TextLink>
					<span className="pb-2 leading-relaxed text-muted-foreground">
						{text}
					</span>
				</li>
			))}
		</ul>
	);
}

function Missing() {
	const sendFeedback = useSendFeedback();

	return (
		<>
			<Copy>Arkadic is in alpha, and its coverage is not complete.</Copy>
			<ul className="m-0 list-none p-0">
				{MISSING.map((item) => (
					<li
						key={item}
						className="border-t border-border py-3.5 text-xl leading-relaxed text-muted-foreground"
					>
						{item}
					</li>
				))}
			</ul>
			<TextLink
				render={<button type="button" onClick={sendFeedback} />}
				className="cursor-pointer self-start py-2.5 text-left text-xl underline-offset-4"
			>
				Found a wrong figure? Send feedback
			</TextLink>
		</>
	);
}

export default AboutPage;
