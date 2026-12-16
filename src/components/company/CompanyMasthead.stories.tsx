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

/** Play test: at 390 px the first line shows the first ticker and the currency only. */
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

/** NVIDIA at 390 px, in the dark theme. */
export const NvidiaPhone: Story = {
	args: { company: nvidia },
	globals: { ...phone, theme: "dark" },
};

/** A long name in capitals, such as the name of BNY Mellon. */
const longName = { ...apple, name: "BANK OF NEW YORK MELLON CORP" };

/** Play test: at 390 px a long name in capitals wraps inside the page and does not overflow it. */
export const LongNamePhone: Story = {
	args: { company: longName },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const heading = within(canvasElement).getByRole("heading", { level: 1 });

		const expectedResult = true;

		const result = heading.scrollWidth <= heading.clientWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** A long name in capitals at 390 px, in the dark theme. */
export const LongNamePhoneDark: Story = {
	args: { company: longName },
	globals: { ...phone, theme: "dark" },
};
