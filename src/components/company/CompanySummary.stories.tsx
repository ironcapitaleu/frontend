import type { Meta, StoryObj } from "@storybook/react-vite";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "@/test/fixtures/company/minimal-company-file";
import { CompanySummary } from "./CompanySummary";

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile1", isRotated: false } };

/**
 * The company page before the app runs, on the gold fixtures. The empty bar at the top holds the
 * place of the site header. The stories cover both themes, a phone, and a company with few
 * figures.
 */
const meta: Meta<typeof CompanySummary> = {
	title: "Company/CompanySummary",
	component: CompanySummary,
	tags: ["autodocs"],
	args: { file: parseCompanyFile(goldCompanyFiles.AAPL) },
};

export default meta;
type Story = StoryObj<typeof CompanySummary>;

/** Apple at 1280 px, in the light theme. The key figures sit in one row. */
export const Light: Story = { globals: { ...desktop, theme: "light" } };

/** Apple at 1280 px, in the dark theme. */
export const Dark: Story = { globals: { ...desktop, theme: "dark" } };

/** Alphabet on a phone. The key figures sit in two columns. */
export const Phone: Story = {
	args: { file: parseCompanyFile(goldCompanyFiles.GOOGL) },
	globals: { ...phone, theme: "light" },
};

/** A company without a revenue in its last year. The summary leaves the figure out. */
export const FewFigures: Story = {
	args: { file: parseCompanyFile(minimalCompanyFile()) },
	globals: { ...desktop, theme: "light" },
};
