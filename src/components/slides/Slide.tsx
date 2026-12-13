import type { ReactNode } from "react";

import { ApexMark, Wordmark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

/**
 * The tone of a slide: `dark` for most slides, `light` for a slide with long
 * text. A slide keeps its tone in every theme of the app.
 */
export type SlideTone = "dark" | "light";

/** The props of {@link SlideFrame}. */
export interface SlideFrameProps {
	/** The tone of the slide. Defaults to `dark`. */
	tone?: SlideTone;
	children: ReactNode;
	className?: string;
}

/**
 * `SlideFrame` is the 16:9 frame of every slide. It sets the tone, and it is a
 * size container, so the layouts size their text and marks in `cqw` and the
 * slide reads the same at any width.
 *
 * @param props - See {@link SlideFrameProps}.
 */
export function SlideFrame({
	tone = "dark",
	children,
	className,
}: SlideFrameProps) {
	return (
		<section
			data-slot="slide"
			className={cn(
				tone,
				tone === "light"
					? "[color-scheme:light]"
					: "[color-scheme:dark] print:[color-scheme:light]",
				"@container relative aspect-video w-full overflow-hidden rounded-md bg-background text-foreground",
				className,
			)}
		>
			{children}
		</section>
	);
}

/** The small mark beside the name in the top corner of a content slide. */
function SlideLogo() {
	return (
		<span
			role="img"
			aria-label="Arkadic"
			className="flex items-center gap-[1.2cqw]"
		>
			<ApexMark width={40} finish="metal" className="h-auto w-[3.6cqw]" />
			<Wordmark aria-hidden="true" finish="metal" className="text-[2cqw]" />
		</span>
	);
}

/** The props of {@link TitleSlide}. */
export interface TitleSlideProps {
	/** The line under the logo, such as the title of the deck and its date. */
	subtitle: string;
}

/**
 * The first slide of a deck: the mark over the name in the middle, and one
 * line under it.
 *
 * @param props - See {@link TitleSlideProps}.
 */
export function TitleSlide({ subtitle }: TitleSlideProps) {
	return (
		<SlideFrame>
			<div className="absolute inset-0 flex flex-col items-center justify-center">
				<span
					role="img"
					aria-label="Arkadic"
					className="flex flex-col items-center gap-[1.6cqw]"
				>
					<ApexMark
						width={180}
						finish="metal"
						withSteps={false}
						className="h-auto w-[18cqw]"
					/>
					<Wordmark
						aria-hidden="true"
						finish="metal"
						className="ps-[0.18em] text-[5.6cqw]"
					/>
				</span>
				<h2 className="mt-[3.6cqw] text-[2.4cqw] font-normal text-muted-foreground">
					{subtitle}
				</h2>
			</div>
		</SlideFrame>
	);
}

/** The props of {@link SectionSlide}. */
export interface SectionSlideProps {
	/** The number of the section, such as `02`. */
	number: string;
	/** The title of the section. */
	title: string;
}

/**
 * The divider before a section: the number in metal, a hairline, and the
 * title. The small mark sits in the lower right corner.
 *
 * @param props - See {@link SectionSlideProps}.
 */
export function SectionSlide({ number, title }: SectionSlideProps) {
	return (
		<SlideFrame>
			<div className="absolute inset-0 flex items-center gap-[4.8cqw] px-[7.2cqw]">
				<span className="apex-wordmark-metal font-classic text-[12.8cqw] leading-none">
					{number}
				</span>
				<span aria-hidden="true" className="h-[14cqw] w-px bg-brand-flat" />
				<h2 className="font-classic text-[5.2cqw]">{title}</h2>
			</div>
			<ApexMark
				width={40}
				finish="metal"
				className="absolute right-[4.4cqw] bottom-[3.6cqw] h-auto w-[4.4cqw]"
			/>
		</SlideFrame>
	);
}

/** The props of {@link ContentSlide}. */
export interface ContentSlideProps {
	/** The page number in the top corner, such as `03`. */
	number: string;
	/** The title of the slide. */
	title: string;
	/** The body of the slide: text, a chart, or both. */
	children: ReactNode;
	/** The tone of the slide. Use `light` for a slide with long text. Defaults to `dark`. */
	tone?: SlideTone;
}

/**
 * A slide with content: the small logo and the page number on top, the title,
 * then the body. With a chart, place the points and the chart side by side in
 * the body.
 *
 * @param props - See {@link ContentSlideProps}.
 */
export function ContentSlide({
	number,
	title,
	children,
	tone = "dark",
}: ContentSlideProps) {
	return (
		<SlideFrame tone={tone}>
			<div className="absolute inset-0 flex flex-col gap-[2cqw] px-[5.2cqw] py-[4.4cqw]">
				<div className="flex items-center justify-between">
					<SlideLogo />
					<span className="font-monospace text-[1.8cqw] text-muted-foreground">
						{number}
					</span>
				</div>
				<h2 className="font-classic text-[4.4cqw] leading-tight">{title}</h2>
				<div className="min-h-0 flex-1 text-[2.2cqw] leading-relaxed text-muted-foreground">
					{children}
				</div>
			</div>
		</SlideFrame>
	);
}
