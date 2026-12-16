import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { CompanyMasthead } from "./CompanyMasthead";

const apple = parseCompanyFile(goldCompanyFiles.AAPL).company;
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA).company;
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL).company;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile1", isRotated: false } };

/**
 * The masthead of the company page on the gold fixtures. The stories cover
 * the desktop and the phone width in both themes, a company with four
 * tickers, and a long name in capitals.
 */
const meta: Meta<typeof CompanyMasthead> = {
	title: "Company/CompanyMasthead",
	component: CompanyMasthead,
	tags: ["autodocs"],
	args: { company: apple },
	decorators: [
		(Story) => (
			<div className="p-6">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof CompanyMasthead>;

/** Apple at 1280 px, in the light theme. The date of the data sits at the right. */
export const AppleDesktop: Story = {
	globals: { ...desktop, theme: "light" },
};

/** NVIDIA at 1280 px, in the dark theme. */
export const NvidiaDesktop: Story = {
	args: { company: nvidia },
	globals: { ...desktop, theme: "dark" },
};

/** Alphabet lists its four tickers, the main ticker first. */
export const FourTickers: Story = {
	args: { company: alphabet },
	globals: desktop,
};

/** Play test: at phone width the first line shows the first ticker and the currency only. */
export const Phone: Story = {
	args: { company: alphabet },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { phoneLine: true, desktopLine: false };

		const result = {
			phoneLine: canvas.getByText("GOOGL · USD").checkVisibility(),
			desktopLine: canvas.getByText(/^GOOGL, GOOG/).checkVisibility(),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** NVIDIA at phone width, in the dark theme. */
export const NvidiaPhone: Story = {
	args: { company: nvidia },
	globals: { ...phone, theme: "dark" },
};

/** A name in capitals with a word of 12 letters, the most `text-4xl` holds. */
const twelveLetterName = { ...apple, name: "SKYWORKS TECHNOLOGIES INC" };

/** A name in capitals with a word of 15 letters, the name of Regeneron. */
const longName = { ...apple, name: "REGENERON PHARMACEUTICALS INC" };

/** A name in capitals with a word of 18 letters. */
const longerName = { ...apple, name: "CROWN TELECOMMUNICATIONS CORP" };

/** A name in capitals with a word of 21 letters, too long for the smallest size. */
const longestName = { ...apple, name: "ACME ELECTROMECHANOTHERAPY CORP" };

/**
 * Whether each word of the heading fits on one line of it, so no word breaks.
 * It sets each word alone in the font of the heading and compares the widths.
 */
function everyWordFits(heading: HTMLElement): boolean {
	const font = getComputedStyle(heading).font;
	const words = (heading.textContent ?? "").split(/\s+/);
	return words.every((word) => {
		const probe = document.createElement("span");
		probe.style.font = font;
		probe.style.whiteSpace = "nowrap";
		probe.textContent = word;
		document.body.append(probe);
		const width = probe.getBoundingClientRect().width;
		probe.remove();
		return width <= heading.clientWidth;
	});
}

/** Play test: at phone width a name with a word of 12 letters keeps the word on one line. */
export const TwelveLetterNamePhone: Story = {
	args: { company: twelveLetterName },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const heading = within(canvasElement).getByRole("heading", { level: 1 });
		await document.fonts.ready;

		const expectedResult = true;

		const result = everyWordFits(heading);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: at phone width a name with a word of 15 letters keeps the word on one line. */
export const LongNamePhone: Story = {
	args: { company: longName },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const heading = within(canvasElement).getByRole("heading", { level: 1 });
		await document.fonts.ready;

		const expectedResult = true;

		const result = everyWordFits(heading);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: at phone width a name with a word of 18 letters keeps the word on one line. */
export const LongerNamePhone: Story = {
	args: { company: longerName },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const heading = within(canvasElement).getByRole("heading", { level: 1 });
		await document.fonts.ready;

		const expectedResult = true;

		const result = everyWordFits(heading);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: at phone width a word too long for every size breaks inside the
 * word, and the page does not scroll sideways.
 */
export const LongestNamePhone: Story = {
	args: { company: longestName },
	globals: { ...phone, theme: "light" },
	play: async () => {
		await document.fonts.ready;

		const expectedResult = true;

		const result = document.documentElement.scrollWidth <= window.innerWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** A long name in capitals at phone width, in the dark theme. */
export const LongNamePhoneDark: Story = {
	args: { company: longName },
	globals: { ...phone, theme: "dark" },
};
