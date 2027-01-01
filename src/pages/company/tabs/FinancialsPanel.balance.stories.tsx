import type { Meta } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import type { CompanyFile } from "../../../lib/company/companyFile";
import {
	FINANCIALS_PANEL_META,
	type Story,
	WIDTHS,
	apple,
	appleWithCurrentAssets,
	appleWithEvenCurrentParts,
	appleWithNegativeEquity,
	appleWithWideBand,
	appleWithoutCurrentLiabilitiesIn2024,
	blockKeys,
	blockOf,
	clickBlock,
	eachRowDrawsItsBar,
	hatchedKeys,
	jpmorgan,
	keptKeys,
	openOwnsAndOwes,
	owesLayout,
	pressCurrentRatio,
	withoutLines,
} from "../../../test/financialsPanelStories";
import { savedImage } from "../../../test/savedImage";
import { FinancialsPanel } from "./FinancialsPanel";

/** Apple's file with an equity of -$1M, far below 0.5% of the other parts. */
const appleWithTinyNegativeEquity: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "Equity"
					? apple.financials.annual.periods.map(() => -1_000_000)
					: apple.financials.annual.line(concept),
		},
	},
};

/** Apple's file with receivables that fall by $1M in each year. */
const appleWithSmallDrop: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "AccountsReceivable"
					? apple.financials.annual.periods.map(
							(_, index) => 40_000_000_000 - index * 1_000_000,
						)
					: apple.financials.annual.line(concept),
		},
	},
};

/**
 * Card 2.3 of the balance sheet on the gold company file of Apple: the columns
 * of what it owns and owes, their parts, and the ratio chips.
 */
const meta: Meta<typeof FinancialsPanel> = {
	...FINANCIALS_PANEL_META,
	title: "Pages/CompanyPage/FinancialsPanel/BalanceColumns",
	component: FinancialsPanel,
	tags: ["autodocs"],
};

export default meta;

/**
 * Play test: the file of `appleWithCurrentAssets` at 1280 px. The band ends
 * near the bottom of the columns, so its label sits above it, inside the
 * columns.
 */
export const BalanceColumnsLabelAbove: Story = {
	args: { file: appleWithCurrentAssets },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const column = card.querySelector('[data-part="column"]');
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = true;

		const columnBox = column?.getBoundingClientRect();
		const labelBox = label?.getBoundingClientRect();
		const bandBox = card
			.querySelector('[data-part="working-capital"]')
			?.getBoundingClientRect();
		const result =
			columnBox !== undefined &&
			labelBox !== undefined &&
			bandBox !== undefined &&
			labelBox.top >= columnBox.top &&
			labelBox.bottom <= bandBox.top;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the file of `appleWithWideBand` at 1280 px. The band spans most
 * of the columns, so neither end has room for its label, and the label sits
 * inside the band.
 */
export const BalanceColumnsLabelInside: Story = {
	args: { file: appleWithWideBand },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const bandBox = card
			.querySelector('[data-part="working-capital"]')
			?.getBoundingClientRect();
		const labelBox = card
			.querySelector('[data-part="working-capital-label"]')
			?.getBoundingClientRect();

		const expectedResult = true;

		const result =
			bandBox !== undefined &&
			labelBox !== undefined &&
			labelBox.top >= bandBox.top &&
			labelBox.bottom <= bandBox.bottom;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a file with equity below zero at 1280 px. Card 2.3 draws what
 * the company owes with its equity as bars side by side, and says why.
 */
export const NegativeEquity: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Balance sheet" }),
		);
		const card = canvas.getByRole("region", {
			name: "2.3 What It Owns and Owes",
		});
		const owes = within(card).getByRole("table", {
			name: "What it owes, and the equity",
		});

		const expectedResult = { reason: true, stacks: 1, sideBySide: true };

		const result = {
			reason:
				within(card).queryByText(
					"Shareholders’ equity is below zero, so the parts draw side by side.",
				) !== null,
			stacks: card.querySelectorAll('[data-part="stack"]').length,
			sideBySide: eachRowDrawsItsBar(owes),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the file of `NegativeEquity` at 390 px in the dark theme. Each
 * part draws its bar side by side, and no label wraps past two lines.
 */
export const NegativeEquityOnPhone: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = { bars: true, pastTwoLines: [] };

		const result = await owesLayout(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the file of `NegativeEquity` at a tablet width, where cards 2.3
 * and 2.4 share a row. Each part draws its bar side by side, and no label
 * wraps past two lines.
 */
export const NegativeEquityOnTablet: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { viewport: { value: "tablet", isRotated: false }, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { bars: true, pastTwoLines: [] };

		const result = await owesLayout(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A click on the FY2024 header
 * moves cards 2.3 and 2.4 to FY2024, and the pointer on the equity of card
 * 2.3 lights its row in the table.
 */
export const BalanceOfPinnedPeriod: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Balance sheet" }),
		);
		await userEvent.click(canvas.getByRole("button", { name: /^FY2024/ }));
		const owns = within(
			canvas.getByRole("region", { name: "2.3 What It Owns and Owes" }),
		);
		await userEvent.hover(
			owns.getByRole("rowheader", { name: "Shareholders’ equity" }),
		);
		const tableRow = within(
			canvas.getByRole("region", { name: "2.1 Balance Sheet" }),
		)
			.getByRole("rowheader", { name: "Total equity" })
			.closest("tr");

		const expectedResult = { header: true, caption: true, lit: true };

		const result = {
			header: owns.queryByText("FY2024") !== null,
			caption:
				canvas.queryByText("FY2024 against a year before · USD") !== null,
			lit: tableRow?.classList.contains("bg-accent") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Card 2.3 draws the assets and
 * the liabilities and equity as two columns on one scale. A striped band
 * spans the current assets and the current liabilities, and its label names
 * the working capital alone. The working capital chip comes first and is on.
 * The right column reads "Liabilities and Equity".
 */
export const BalanceColumns: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);

		const expectedResult = {
			columns: 2,
			band: true,
			chip: true,
			note: false,
			heading: true,
		};

		const result = {
			columns: card.querySelectorAll('[data-part="column"]').length,
			band: card.querySelector('[data-part="working-capital"]') !== null,
			chip:
				within(card)
					.getByRole("button", { name: /^Working capital/ })
					.getAttribute("aria-pressed") === "true",
			note: within(card).queryByText(/× current$/) !== null,
			heading: within(card).queryByText("Liabilities and Equity") !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. The pointer on the current
 * liabilities of card 2.3 fades every other part and lights the row of the
 * current liabilities in card 2.1.
 */
export const BalanceColumnsLightAPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const blocks = [
			...card.querySelectorAll<HTMLElement>('[data-part="block"]'),
		];
		const current = blocks.find(
			(block) => block.dataset.key === "currentLiabilities",
		);
		if (current === undefined)
			throw new Error("No block of current liabilities");
		await userEvent.hover(current);
		const row = within(
			within(canvasElement).getByRole("region", { name: "2.1 Balance Sheet" }),
		)
			.getByRole("rowheader", { name: "Current liabilities" })
			.closest("tr");

		const expectedResult = { faded: blocks.length - 1, kept: true, lit: true };

		const result = {
			faded: blocks.filter((block) => block.classList.contains("opacity-40"))
				.length,
			kept: !current.classList.contains("opacity-40"),
			lit: row?.classList.contains("bg-accent") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px in dark. The pointer on the
 * non-current liabilities of card 2.3 turns the current liabilities gray,
 * so the stronger tint of the faded part does not read as the tint of the
 * lit one.
 */
export const BalanceColumnsLightANonCurrentPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const block = (key: string) => blockOf(card, key);
		await userEvent.hover(block("nonCurrentLiabilities"));

		const expectedResult = { faded: true, lit: false };

		const result = {
			faded: block("currentLiabilities").classList.contains("grayscale"),
			lit: block("nonCurrentLiabilities").classList.contains("grayscale"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A press on the current ratio
 * chip names the current ratio in the band, and a press on the working
 * capital chip names the working capital again and turns the ratio off.
 */
export const BalanceColumnsWorkingCapitalChip: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const chips = within(card);
		await userEvent.click(
			chips.getByRole("button", { name: /^Current ratio/ }),
		);
		const label = () =>
			card.querySelector('[data-part="working-capital-label"] span')
				?.textContent;
		const ratioLabel = label();
		await userEvent.click(
			chips.getByRole("button", { name: /^Working capital/ }),
		);

		const expectedResult = {
			ratioLabel: "Current ratio",
			capitalLabel: "Working capital",
			ratioOff: "false",
		};

		const result = {
			ratioLabel,
			capitalLabel: label(),
			ratioOff: chips
				.getByRole("button", { name: /^Current ratio/ })
				.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Enter on the × of the only
 * chip of card 2.3 folds the part back and keeps focus inside the card.
 */
export const BalanceColumnsChipKeepsFocus: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		within(card)
			.getByRole("button", { name: "Fold Current assets back" })
			.focus();

		const expectedResult = true;

		await userEvent.keyboard("{Enter}");
		const result = card.contains(document.activeElement);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A press on "Quick ratio"
 * opens the current assets, and the × of their chip folds them back. A press
 * on the working capital chip then turns the quick ratio off for good, so it
 * stays off when the current assets open again.
 */
export const BalanceColumnsWorkingCapitalAfterFold: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const chips = within(card);
		await userEvent.click(chips.getByRole("button", { name: /^Quick ratio/ }));
		await userEvent.click(
			chips.getByRole("button", { name: "Fold Current assets back" }),
		);
		await userEvent.click(
			chips.getByRole("button", { name: /^Working capital/ }),
		);
		await clickBlock(card, "current");

		const expectedResult = { open: true, quick: "false", capital: "true" };

		const result = {
			open:
				chips.queryByRole("button", { name: "Fold Current assets back" }) !==
				null,
			quick: chips
				.getByRole("button", { name: /^Quick ratio/ })
				.getAttribute("aria-pressed"),
			capital: chips
				.getByRole("button", { name: /^Working capital/ })
				.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A click on the current assets
 * of card 2.3 puts their parts in their place, starting with the cash, and
 * shows a chip that folds them back.
 */
export const BalanceColumnsOpenAPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");

		const expectedResult = {
			first: "CashAndEquivalents",
			whole: false,
			chip: true,
		};

		const keys = blockKeys(card);
		const result = {
			first: keys[0],
			whole: keys.includes("current"),
			chip:
				within(card).queryByRole("button", {
					name: "Fold Current assets back",
				}) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Right after a click opens the
 * current assets, with the pointer still, no part draws faded.
 */
export const BalanceColumnsOpenFadesNothing: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");

		const expectedResult = 0;

		const result = card.querySelectorAll(
			'[data-part="block"].opacity-40',
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets open,
 * the pointer on the cash lights the row of the current assets in card 2.1,
 * since the cash row is closed there.
 */
export const BalanceColumnsLightAChild: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		await userEvent.hover(blockOf(card, "CashAndEquivalents"));
		const row = within(
			within(canvasElement).getByRole("region", { name: "2.1 Balance Sheet" }),
		)
			.getByRole("rowheader", { name: /^Current assets/ })
			.closest("tr");

		const expectedResult = true;

		const result = row?.classList.contains("bg-accent") ?? false;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets open,
 * a click on the cash folds them back into one part.
 */
export const BalanceColumnsFoldBackWithAChild: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		await clickBlock(card, "CashAndEquivalents");

		const expectedResult = "current";

		const result = blockKeys(card)[0];

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets open,
 * the × of their chip folds them back and the chip goes.
 */
export const BalanceColumnsFoldBackWithTheChip: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		await userEvent.click(
			within(card).getByRole("button", { name: "Fold Current assets back" }),
		);

		const expectedResult = { first: "current", chips: 0 };

		const result = {
			first: blockKeys(card)[0],
			chips: within(card).queryAllByRole("button", { name: /^Fold / }).length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Enter on the row of the
 * current liabilities in the table of card 2.3 opens them. The button reads
 * as expanded, and the accounts payable show as a row under it.
 */
export const BalanceColumnsOpenFromTheKeyboard: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const button = within(card).getByRole("button", {
			name: "Current liabilities",
		});
		button.focus();
		await userEvent.keyboard("{Enter}");

		const expectedResult = { expanded: "true", child: true };

		const result = {
			expanded: button.getAttribute("aria-expanded"),
			child:
				within(card).queryByRole("rowheader", { name: "Accounts payable" }) !==
				null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 390 px in the dark theme. The two
 * columns and the band between them fit the width of the card.
 */
export const BalanceColumnsOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const columns = [
			...card.querySelectorAll<HTMLElement>('[data-part="column"]'),
		];

		const expectedResult = { columns: 2, fit: true };

		const result = {
			columns: columns.length,
			fit: columns.every(
				(column) =>
					column.getBoundingClientRect().right <=
					card.getBoundingClientRect().right + 1,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. The "Current ratio" chip of
 * card 2.3 keeps the current assets and the current liabilities in full
 * color, fades the other parts, and names the ratio between the columns.
 */
export const BalanceColumnsCurrentRatio: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = {
			kept: ["current", "currentLiabilities"],
			label: true,
		};

		const result = {
			kept: keptKeys(card),
			label: label?.textContent?.startsWith("Current ratio") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current ratio on, a
 * click opens the current assets, and their parts keep full color, since
 * they all count above the line.
 */
export const BalanceColumnsCurrentRatioOpenPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		await clickBlock(card, "current");

		const expectedResult = true;

		const kept = keptKeys(card);
		const result =
			kept.includes("CashAndEquivalents") &&
			kept.includes("currentLiabilities") &&
			!kept.includes("equity");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current ratio on, the
 * "?" next to its formula opens the sentence on what the ratio tells.
 */
export const BalanceColumnsCurrentRatioExplains: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		await userEvent.click(
			within(card).getByRole("button", {
				name: "What the current ratio tells",
			}),
		);

		const expectedResult = true;

		const result = within(card)
			.getByText(/^The current ratio states/)
			.checkVisibility();

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet on a 390 px phone in the dark theme. The
 * "Current ratio" chip of card 2.3 keeps the current parts in full color and
 * fades the others.
 */
export const BalanceColumnsCurrentRatioOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: BalanceColumnsCurrentRatio.play,
};

/**
 * Play test: the file of `appleWithoutCurrentLiabilitiesIn2024` at 1280 px.
 * With the current ratio on, a pin of FY2024, which has no current ratio,
 * hides the chip and fades no part, so no ratio stays on that nothing can
 * turn off.
 */
export const BalanceColumnsCurrentRatioPinWithoutRatio: Story = {
	args: { file: appleWithoutCurrentLiabilitiesIn2024 },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /^FY2024/ }),
		);

		const blocks = [
			...card.querySelectorAll<HTMLElement>('[data-part="block"]'),
		];

		const expectedResult = { chip: false, drawn: true, faded: 0 };

		const result = {
			chip:
				within(card).queryByRole("button", { name: /^Current ratio/ }) !== null,
			drawn: blocks.length > 0,
			faded: blocks.filter((block) => block.classList.contains("opacity-40"))
				.length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets
 * folded, the "Quick ratio" chip is locked, and a line under the chips says
 * that it opens the current assets.
 */
export const BalanceColumnsQuickRatioLocked: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const chip = within(card).getByRole("button", { name: /^Quick ratio/ });

		const expectedResult = { state: "locked", hint: true };

		const result = {
			state: chip.dataset.state,
			hint:
				within(card).queryByText(
					"A press on Quick ratio or Cash ratio opens the current assets.",
				) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A press on the locked "Quick
 * ratio" chip opens the current assets, keeps the cash, the investments, the
 * receivables, and the current liabilities in full color, and hatches the
 * rows that the ratio leaves out.
 */
export const BalanceColumnsQuickRatio: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Quick ratio/ }),
		);
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = {
			hatched: ["Inventory", "otherCurrentAssets"],
			kept: [
				"CashAndEquivalents",
				"ShortTermInvestments",
				"AccountsReceivable",
				"Inventory",
				"otherCurrentAssets",
				"currentLiabilities",
			],
			label: true,
		};

		const result = {
			hatched: hatchedKeys(card),
			kept: keptKeys(card),
			label: label?.textContent?.startsWith("Quick ratio") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px in dark. With the current ratio
 * on, the parts outside the ratio draw gray, and the parts of the ratio keep
 * their hue.
 */
export const BalanceColumnsCurrentRatioGray: Story = {
	globals: { ...WIDTHS.desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Current ratio/ }),
		);
		await Promise.all(
			card.getAnimations({ subtree: true }).map(({ finished }) => finished),
		);
		const gray = (key: string) =>
			getComputedStyle(blockOf(card, key)).filter.includes("grayscale(1)");

		const expectedResult = { equity: true, current: false };

		const result = { equity: gray("equity"), current: gray("current") };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet on a 390 px phone in the dark theme. The
 * "Cash ratio" chip opens the current assets and hatches the receivables
 * with the other rows that it leaves out.
 */
export const BalanceColumnsCashRatioOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Cash ratio/ }),
		);

		const expectedResult = [
			"AccountsReceivable",
			"Inventory",
			"otherCurrentAssets",
		];

		const result = hatchedKeys(card);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the quick ratio on, the
 * × of the "Current assets" chip folds them back, which locks the chip again
 * and turns the ratio off.
 */
export const BalanceColumnsQuickRatioFoldBack: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Quick ratio/ }),
		);
		await userEvent.click(
			within(card).getByRole("button", { name: "Fold Current assets back" }),
		);

		const expectedResult = { state: "locked", faded: 0 };

		const result = {
			state: within(card).getByRole("button", { name: /^Quick ratio/ }).dataset
				.state,
			faded: card.querySelectorAll('[data-part="block"].opacity-40').length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. The "Liabilities to equity" chip of
 * card 2.3 keeps the liabilities and the equity in full color, fades the
 * assets, and names the ratio between the columns.
 */
export const BalanceColumnsLiabilitiesToEquity: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Liabilities to equity/ }),
		);
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = {
			kept: ["currentLiabilities", "nonCurrentLiabilities", "equity"],
			label: true,
		};

		const result = {
			kept: keptKeys(card),
			label: label?.textContent?.startsWith("Liabilities to equity") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet on a 390 px phone in the dark theme. The
 * "Liabilities to equity" chip keeps the liabilities and the equity in full color
 * and fades the assets.
 */
export const BalanceColumnsLiabilitiesToEquityOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: BalanceColumnsLiabilitiesToEquity.play,
};

/**
 * Play test: the file of `appleWithEvenCurrentParts` at 1280 px. The current
 * parts of card 2.3 end almost level, so the working capital band draws as
 * one rule of 1 px, not as two rules pressed together.
 */
export const BalanceColumnsThinBand: Story = {
	args: { file: appleWithEvenCurrentParts },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);

		const expectedResult = 1;

		const result = Math.round(
			card
				.querySelector('[data-part="working-capital"]')
				?.getBoundingClientRect().height ?? 0,
		);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: card 2.3 of the balance sheet saves its columns at 1280 px, and the image names the address of the balance sheet. No block fades in, so the image is not blank. */
export const SavedImageOfTheColumns: Story = {
	args: { file: appleWithCurrentAssets },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);

		const expectedResult = {
			title: "What It Owns and Owes",
			source: "Source: SEC filings",
			opensPage: true,
			isAnimated: false,
		};

		const { title, source, text, isAnimated } = await savedImage(
			canvasElement,
			/^2\.3/,
		);
		const result = {
			title: title?.split(" · ")[0],
			source,
			opensPage: text?.includes("arkadic.com/companies/AAPL/balance-sheet"),
			isAnimated,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: with equity below zero, the image of card 2.3 says why, and draws a bar beside each amount of both wholes, on a phone in the dark theme. */
export const SavedImageOfNegativeEquityOnPhoneDark: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);

		const expectedResult = { reason: true, rowsWithoutBar: 0 };

		const { text, rowsWithoutBar } = await savedImage(canvasElement, /^2\.3/);
		const result = {
			reason: text?.includes("equity is below zero"),
			rowsWithoutBar,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: with equity just below zero, the bar of the equity stays visible and below the zero line in the image of card 2.3, and the bars of both wholes share one scale. */
export const SavedImageOfTinyNegativeEquity: Story = {
	args: { file: appleWithTinyNegativeEquity },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);
		const { annual } = apple.financials;
		const latestOf = (concept: string) => annual.line(concept).at(-1) ?? 0;

		const expectedResult = {
			isVisible: true,
			staysBelowZero: true,
			sharesTheScale: true,
		};

		const { bars = [] } = await savedImage(canvasElement, /^2\.3/);
		const [currentAssets, , currentLiabilities, , equity] = bars;
		const result = {
			isVisible: equity.width >= 1,
			staysBelowZero: equity.right <= equity.zero + 0.5,
			sharesTheScale:
				Math.abs(
					currentAssets.width / currentLiabilities.width -
						latestOf("CurrentAssets") / latestOf("CurrentLiabilities"),
				) < 0.02,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a small drop next to large changes stays visible and below the zero line in the image of card 2.4. */
export const SavedImageOfASmallDrop: Story = {
	args: { file: appleWithSmallDrop },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);

		const expectedResult = { isVisible: true, staysBelowZero: true };

		const { bars = [] } = await savedImage(canvasElement, /^2\.4/);
		const [, receivables] = bars;
		const result = {
			isVisible: receivables.width >= 1,
			staysBelowZero: receivables.right <= receivables.zero + 0.5,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a part of 5% has no room for its amount, so the image of card 2.3 gives the amount under the columns. */
export const SavedImageOfASmallPart: Story = {
	args: { file: appleWithCurrentAssets },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);

		const expectedResult = true;

		const { text } = await savedImage(canvasElement, /^2\.3/);
		const result = text?.includes(
			"Amounts without room in the chart: Non-current assets $20.2B.",
		);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: JPMorgan files each part of card 2.3, so its image does not say that we calculated values. */
export const SavedImageOfABank: Story = {
	args: { file: jpmorgan },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);

		const expectedResult = { source: "Source: SEC filings", note: undefined };

		const { source, note } = await savedImage(canvasElement, /^2\.3/);
		const result = { source, note };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a file without current liabilities has no band, so the note of the image of card 2.3 names the ratio that is on. */
export const SavedImageOfARatioWithoutABand: Story = {
	args: {
		file: {
			...apple,
			financials: {
				...apple.financials,
				annual: withoutLines(
					apple.financials.annual,
					new Set(["CurrentLiabilities"]),
				),
			},
		},
	},
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Liabilities to equity/ }),
		);

		const expectedResult = true;

		const { text } = await savedImage(canvasElement, /^2\.3/);
		const result = text?.includes(
			"Total liabilities ÷ Shareholders’ equity. A faded or hatched part is not in the ratio.",
		);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: card 2.4 of the balance sheet saves its bars, and the note says that we calculated each change. */
export const SavedImageOfTheChange: Story = {
	args: { file: appleWithCurrentAssets },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await openOwnsAndOwes(canvasElement);

		const expectedResult = {
			title: "Change in a Year",
			note: "Arkadic calculated the values from the filings.",
		};

		const { title, note } = await savedImage(canvasElement, /^2\.4/);
		const result = { title: title?.split(" · ")[0], note };

		await expect(result).toEqual(expectedResult);
	},
};
