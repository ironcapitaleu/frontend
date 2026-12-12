import { useEffect, useState } from "react";

import HomeSearch from "@/components/HomeSearch";
import { ApexMark } from "@/components/ui/logo";
import { Text } from "@/components/ui/text";
import {
	isBuildInDue,
	markBuildInPlayed,
	sessionStorageOrNull,
} from "@/lib/brand/buildIn";
import { cn } from "@/lib/utils";

/**
 * Reports whether the hero plays its build-in on this load. It plays once per
 * visit: the first load of a session plays it, and later loads stand still.
 */
function useBuildInOnce(): boolean {
	const [due] = useState(() => isBuildInDue(sessionStorageOrNull()));

	useEffect(() => {
		markBuildInPlayed(sessionStorageOrNull());
	}, []);

	return due;
}

/**
 * The hero of the home page: the mark on its steps, the name close under the
 * steps, the line, then the search. On the first load of a visit the mark
 * builds in and the rest rises after it.
 */
function HeroSection() {
	const buildIn = useBuildInOnce();
	const rise = (delay: string) =>
		buildIn ? cn("apex-rise", delay) : undefined;

	return (
		<section className="flex flex-col items-center text-center w-full max-w-3xl">
			<h1
				className={cn(
					"flex flex-col items-center gap-3.5",
					buildIn && "apex-build",
				)}
			>
				<ApexMark width={104} finish="metal" className="w-22 sm:w-26 h-auto" />
				<span
					className={cn(
						"apex-wordmark-metal font-classic font-medium uppercase leading-none tracking-[0.18em] ps-[0.18em] text-4xl sm:text-5xl",
						rise("[animation-delay:700ms]"),
					)}
				>
					Arkadic
				</span>
			</h1>
			<Text
				font="sans"
				tone="muted"
				className={cn(
					"mt-4.5 text-center max-w-sm",
					rise("[animation-delay:900ms]"),
				)}
			>
				Research businesses.
			</Text>
			<div
				className={cn(
					"mt-7.5 flex w-full justify-center",
					rise("[animation-delay:1100ms]"),
				)}
			>
				<HomeSearch />
			</div>
		</section>
	);
}

function HomePage() {
	return (
		<div className="flex-1 flex items-center justify-center px-4">
			<HeroSection />
		</div>
	);
}

export default HomePage;
