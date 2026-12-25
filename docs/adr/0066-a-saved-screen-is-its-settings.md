# ADR 0066: A Saved Screen Is Its Settings

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1026 |
| Ticket | [STA-1026](https://linear.app/state-machine/issue/STA-1026), accessed 2026-12-25 |

## Context

A signed-in user can save a screen, which is the screener as the user set it. The "Save screen"
dialog, the list of saved screens, the sign-in of a visitor who asked for a save, and the backend
need one stored shape. The screener keeps its state in the page. Its URL holds no filter.

The settings are the search text, the range of each filter, the sort order, the columns, and the
switch for companies that stopped filing.

## Assumptions

- The data files of the screener keep the names of their fields. If a field gets a new name, the
  records need a migration.

## Decision

1. **A saved screen holds its settings.** It holds no company, no figure, and no count of results.
2. **A field has the name that it has in the screener data**, such as `netMarginTtm`. A bound has
   the unit of its field, so `0.2` on a ratio such as `netMarginTtm` means 20%.
3. **The app rejects settings with an unknown part.** It opens no screen with a part left out.
4. **The backend stores the settings as JSON and does not read them.**

## Options Considered

| Option | Shows the data of today | A new column or filter needs a backend change | Effect of an unknown filter |
| ------ | ----------------------- | --------------------------------------------- | --------------------------- |
| **Settings as JSON (chosen)** | Yes | No | The screen does not open |
| Settings as one database column per filter | Yes | Yes | The screen does not open |
| The list of the found companies | No, the list goes out of date | No | None |
| Settings, with unknown parts left out | Yes | No | The screen shows companies that the user excluded |

## Consequences

- A saved screen can find other companies on each day.
- The list of saved screens needs a text for a screen that does not open.
- A change of a field name in the screener data needs a migration of the saved screens.
- A new part of the settings, such as a filter that is not a range, is missing in each older record.
  If the app does not read a missing part as its default, and the backend does not migrate the
  records, no older screen opens.
- The backend cannot search or count by a filter without a read of the JSON.

## Sources

- The state of the screener: `src/pages/public/StockScreener.tsx` and
  `src/components/screener/screener.logic.ts` at commit `e360e33`.
