# ADR 0055: The Industrial Template Has No Label

| Field | Value |
| ----- | ----- |
| Date | 2026-12-23 |
| Decided by | The agent of STA-921. The project lead asked in the chat to show the industry templates to readers |
| Ticket | [STA-921](https://linear.app/state-machine/issue/STA-921), accessed 2026-12-23 |

## Context

From schema version 4, gold writes one of five industry templates for each company: `industrial`,
`bank`, `insurer`, `broker_dealer`, or `real_estate`
([`company.schema.json`](https://github.com/ironcapitaleu/arkad/blob/c79142de087ba7a8b3e352d09b496d427a844c4a/gold/contract/company.schema.json),
accessed 2026-12-23). A company with no template row has `null`.

`industrial` is the template of most companies: 5,323 of the 6,030 that ADR 0142 of
`ironcapitaleu/arkad` counts. A company gets it from a balance sheet with current assets, or if no
rule of another template fits. So it covers both Apple and UnitedHealth, a health insurer.

The screener is the next place that can show the template. It must use the same words.

## Assumptions

- `industrial` keeps this wide scope. If it becomes the template of manufacturers alone, a label for
  it is correct.
- A new template of gold reaches the page before the app knows it.

## Decision

1. **Four templates have a label:** `Bank`, `Insurer`, `Broker-dealer`, and `Real estate`.
2. **`industrial` has no label.** The page treats it as a company without a stated industry.
3. **A template that the app does not know reads as `null`.** The label is absent, and the page
   loads.

## Options Considered

| Option | Why it lost |
| ------ | ----------- |
| **No label for `industrial` (chosen)** | |
| "Industrial" | A reader takes it for an industry. It is wrong for UnitedHealth and for Apple |
| "General" or "Other" | It says nothing about the company and takes room on a phone |
| An error on an unknown template | A new template of gold takes down the page of each such company |

## Consequences

- The masthead of most companies does not change.
- A reader cannot tell `industrial` from a `null` or an unknown template. The company file holds the
  difference.
- A new template needs a label in the app before readers see it.

## Open Questions

- Whether the screener needs a filter value for the companies without a label.

## Sources

- The rules and the counts:
  [ADR 0142 of `ironcapitaleu/arkad`](https://github.com/ironcapitaleu/arkad/blob/1c1442986bbf1684a1ae42c045a4c26e977a4ff1/docs/adr/0142-industry-template-per-filing.md),
  accessed 2026-12-23.
