# ADR 0065: A Saved Company Is Its CIK

| Field | Value |
| ----- | ----- |
| Date | 2026-12-24 |
| Decided by | The agent of STA-1026 |
| Ticket | [STA-1026](https://linear.app/state-machine/issue/STA-1026), accessed 2026-12-24 |

## Context

A signed-in user can save a company ([ADR 0061](0061-reading-needs-no-account.md)). The "Save"
button, the list of saved companies, and the backend need one record for a saved company. The app
knows a company by its CIK, its tickers, and its name. The CIK is the number that the SEC gives to a
company.

## Assumptions

- Each company of the app has one CIK of ten digits. A new ticker or a new name does not change it.

## Decision

1. **A saved company is its CIK and the time of the save.** The record holds no ticker, no name, and
   no figure.
2. **An account holds a company at most once.** A second save changes nothing, and the removal of a
   company that is not saved succeeds.

## Options Considered

| Option | Company without a ticker | Company that changes its ticker | Company with two tickers |
| ------ | ------------------------ | ------------------------------- | ------------------------ |
| **CIK (chosen)** | Works | Stays saved | One record |
| Ticker | Cannot be saved | The record points to no company, or to another one | Two records are possible |
| CIK with a copy of the name and the figures | Works | The copy goes out of date | One record |

## Consequences

- The list of saved companies reads each name, ticker, and figure from the files of the app.
- A company that leaves these files has a CIK in the list and nothing else. The list needs a text for
  this case.
- If a company continues under a new registrant with a new CIK, the record keeps the old CIK. The user
  saves the company again.
- The app can repeat a change after a failure without a check.

## Sources

- The company profile with its CIK and its list of tickers: `src/lib/company/companyFile.ts` at commit
  `33aa56b`.
