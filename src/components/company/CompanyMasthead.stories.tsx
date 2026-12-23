import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { asOfLine, CompanyMasthead, identityLine } from "./CompanyMasthead";

const apple = parseCompanyFile(goldCompanyFiles.AAPL).company;
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA).company;
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL).company;
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META).company;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile1", isRotated: false } };

/**
 * The masthead of the company page on the gold fixtures. The stories cover
 * the desktop and the phone width in both themes, the tablet width, a company
 * with four tickers, a bank, an identity line longer than the masthead, and a long
 * name in capitals.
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

/** Play test: at tablet width the date line of Apple takes its own row, at the right. */
export const AppleTablet: Story = {
	globals: {
		viewport: { value: "tablet", isRotated: false },
		theme: "light",
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await document.fonts.ready;
		const name = canvas.getByRole("heading", { level: 1 });
		const dateLine = canvas.getByText(asOfLine(apple));
		const masthead = canvas.getByRole("banner");

		const expectedResult = { ownRow: true, dateAtRight: true };

		const dateBox = dateLine.getBoundingClientRect();
		const result = {
			ownRow: dateBox.top >= name.getBoundingClientRect().bottom,
			dateAtRight:
				Math.abs(dateBox.right - masthead.getBoundingClientRect().right) < 1,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Alphabet lists its four tickers, the main ticker first. */
export const FourTickers: Story = {
	args: { company: alphabet },
	globals: desktop,
};

/** The identity of Snowflake, whose fiscal year ends in January. */
const snowflake = {
	...apple,
	name: "Snowflake Inc.",
	tickers: ["SNOW"],
	cik: "0001640147",
	sic: "7372",
	fiscalYearEndMonth: 1,
};

/** The identity of Berkshire Hathaway, which has two tickers with a hyphen. */
const berkshire = {
	...apple,
	name: "BERKSHIRE HATHAWAY INC",
	tickers: ["BRK-B", "BRK-A"],
	cik: "0001067983",
	sic: "6331",
	template: "insurer" as const,
	fiscalYearEndMonth: 12,
};

/** The identity of JPMorgan Chase, a bank, with its common stock as the only ticker. */
const jpmorgan = {
	...apple,
	name: "JPMORGAN CHASE & CO",
	tickers: ["JPM"],
	cik: "0000019617",
	sic: "6021",
	template: "bank" as const,
	fiscalYearEndMonth: 12,
};

/** A bank at 1280 px. Its industry follows the ticker. */
export const BankDesktop: Story = {
	args: { company: jpmorgan },
	globals: { ...desktop, theme: "light" },
};

/** Play test: at phone width the first line keeps the industry of a bank. */
export const BankPhone: Story = {
	args: { company: jpmorgan },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = true;

		const result = canvas.getByText("JPM · Bank · USD").checkVisibility();

		await expect(result).toBe(expectedResult);
	},
};

const identityCompanies = [snowflake, apple, metaPlatforms, berkshire];

/** The number of text rows that an element draws. */
function rowCount(element: HTMLElement): number {
	const tops = [...element.getClientRects()].map((rect) => rect.top);
	return new Set(tops).size;
}

/** Play test: at 1280 px the identity line of each company stays on one row. */
export const IdentityLineOnOneRow: Story = {
	globals: { ...desktop, theme: "light" },
	render: (args) => (
		<div className="flex flex-col gap-6">
			{identityCompanies.map((company) => (
				<CompanyMasthead key={company.cik} {...args} company={company} />
			))}
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await document.fonts.ready;

		const expectedResult = [1, 1, 1, 1];

		const result = identityCompanies.map((company) =>
			rowCount(canvas.getByText(identityLine(company))),
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** A company with 24 tickers, whose identity line is longer than the masthead. */
const manyTickers = {
	...apple,
	tickers: Array.from({ length: 24 }, (_, index) => `ACME-${index + 10}`),
};

/** The width in px of each space in a text node. A space at a row end is 0 px wide. */
function spaceWidths(text: Text): number[] {
	return [...text.data.matchAll(/ /g)]
		.map(({ index }) => {
			const range = document.createRange();
			range.setStart(text, index);
			range.setEnd(text, index + 1);
			return range.getBoundingClientRect().width;
		})
		.filter((width) => width > 0);
}

/**
 * Play test: an identity line longer than the masthead wraps inside it, and no
 * row is stretched, so every space has the same width. The date line moves to
 * its own row and stays at the right.
 */
export const LongIdentityLineWraps: Story = {
	args: { company: manyTickers },
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const line = canvas.getByText(identityLine(manyTickers));
		const dateLine = canvas.getByText(asOfLine(manyTickers));
		const masthead = canvas.getByRole("banner");
		await document.fonts.ready;

		const expectedResult = {
			wraps: true,
			stretched: false,
			overflows: false,
			dateAtRight: true,
		};

		const widths = spaceWidths(line.firstChild as Text);
		const result = {
			wraps: rowCount(line) > 1,
			stretched: Math.max(...widths) - Math.min(...widths) > 0.5,
			overflows:
				line.getBoundingClientRect().right >
				masthead.getBoundingClientRect().right + 0.5,
			dateAtRight:
				Math.abs(
					dateLine.getBoundingClientRect().right -
						masthead.getBoundingClientRect().right,
				) < 1,
		};

		await expect(result).toEqual(expectedResult);
	},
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

/** A name in capitals with a wide word of 12 letters, the most `text-4xl` holds. */
const twelveLetterName = { ...apple, name: "ACME INCORPORATED" };

/** A name in capitals with a word of 15 letters, the name of Regeneron. */
const longName = { ...apple, name: "REGENERON PHARMACEUTICALS INC" };

/** A name in capitals with a word of 18 letters. */
const longerName = { ...apple, name: "CROWN TELECOMMUNICATIONS CORP" };

/** A name in capitals with a word of 21 letters, too long for the smallest size. */
const longestName = { ...apple, name: "ACME ELECTROMECHANOTHERAPY CORP" };

/**
 * Whether each word of the heading fits on one line of it, so no word breaks.
 * It sets each word alone in the font, letter spacing and case of the heading
 * and compares the widths.
 */
function everyWordFits(heading: HTMLElement): boolean {
	const style = getComputedStyle(heading);
	const words = (heading.textContent ?? "").split(/\s+/);
	return words.every((word) => {
		const probe = document.createElement("span");
		probe.style.font = style.font;
		probe.style.letterSpacing = style.letterSpacing;
		probe.style.textTransform = style.textTransform;
		probe.style.whiteSpace = "nowrap";
		probe.textContent = word;
		document.body.append(probe);
		const width = probe.getBoundingClientRect().width;
		probe.remove();
		return width <= heading.clientWidth;
	});
}

/** Play test body: every word of the masthead name fits on one line. */
async function playEveryWordFits({
	canvasElement,
}: {
	canvasElement: HTMLElement;
}): Promise<void> {
	const heading = within(canvasElement).getByRole("heading", { level: 1 });
	await document.fonts.ready;

	const expectedResult = true;

	const result = everyWordFits(heading);

	await expect(result).toBe(expectedResult);
}

/** Play test: at phone width a name with a word of 12 letters keeps the word on one line. */
export const TwelveLetterNamePhone: Story = {
	args: { company: twelveLetterName },
	globals: { ...phone, theme: "light" },
	play: playEveryWordFits,
};

/** Play test: at phone width a name with a word of 15 letters keeps the word on one line. */
export const LongNamePhone: Story = {
	args: { company: longName },
	globals: { ...phone, theme: "light" },
	play: playEveryWordFits,
};

/** Play test: at phone width a name with a word of 18 letters keeps the word on one line. */
export const LongerNamePhone: Story = {
	args: { company: longerName },
	globals: { ...phone, theme: "light" },
	play: playEveryWordFits,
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
