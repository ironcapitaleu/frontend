# ADR 0029: Dark Is the Default Theme

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-12 ([STA-830 comment `4eefb740`](https://linear.app/state-machine/issue/STA-830#comment-4eefb740), accessed 2026-12-12). Amendment 1: accepted by the project lead on 2026-12-13 ([ironcapitaleu/frontend#514](https://github.com/ironcapitaleu/frontend/pull/514), accessed 2026-12-13) |
| Date | 2026-12-12 |
| Deciders | The project lead |
| Ticket | ([STA-830](https://linear.app/state-machine/issue/STA-830/design-brand-foundation-designmd-adr-and-champagne-tokens), accessed 2026-12-12) |

## Context

A first visit, with no theme stored, followed the operating system through the `system` choice. A
visitor whose system is light saw the light theme. The new brand mark is champagne metal, and it
reads best on black. The choice binds the theme a first visit sees on every page, the pre-paint
script in `index.html`, and the order of the theme menu.

Terms:

- **Default theme**: the theme the site applies when the visitor has stored no choice, or when the
  stored value is not a known choice, or when storage cannot be read.

## Decision

1. **The default theme is dark.** A visitor who has stored no choice sees the dark theme, whatever
   the operating system prefers.
2. **Light and system stay available.** A stored choice wins over the default.
3. **The theme menu lists dark first,** then light, then system.

## Amendment 1: Dark Stays the Default Without the Metal Mark

| Field | Value |
| ----- | ----- |
| Date | 2026-12-13 |
| Ticket | None. The project lead chose it in a chat with the agent that wrote [ironcapitaleu/frontend#514](https://github.com/ironcapitaleu/frontend/pull/514) (accessed 2026-12-13) |

**Reason.** The context above rests in part on the champagne metal mark, which "reads best on
black". [ADR 0028](./0028-apex-brand-mark.md), Amendment 1, made the mark flat ink, drawn in the
text color of each theme. It reads the same on both themes, so that reason no longer holds.

**Decision.**

1. **Dark stays the default theme.** Parts 1 to 3 of the decision stand.
2. **The look of the mark is no reason for the default any more.** The lead keeps dark as the
   first look of the product.

**Options.** Asked on 2026-12-13: keep dark as the default, follow the operating system again in a
new ADR, or leave this ADR as it is. The lead chose to keep dark as the default.

**Consequences.** No change to the code. A first visit with no stored choice still sees dark.

## Options Considered

Shown on 2026-12-12 in section 16 of the prototype page
([Arkadic logo motion and color](https://claude.ai/artifact/1H4ddqTADd33Qhgsq7FkDS), accessed
2026-12-12): the screener page in light and in dark, with the new mark and the champagne accent.

| Option | First visit sees | The champagne metal mark sits on |
| ------ | ---------------- | -------------------------------- |
| **A: Dark (chosen)** | Dark | Black, its main finish |
| B: System (before) | The theme of the operating system | Black or ivory |
| C: Light | Light | Ivory, the deep champagne finish |

- The lead chose dark on 2026-12-12: "dark".
- With B, a visitor on a light system meets the deep champagne finish first, not the main one.

## Consequences

- A visitor on a light system who has stored nothing now sees dark. The menu brings back light or
  system in one pick.
- Printing keeps the light tokens, because the dark tokens apply to the screen only.
- When storage throws, the site falls back to dark, both in the pre-paint script and in the app.

## Open Questions

- Measured preference of visitors, once there are visitors, can reopen the default.

## Sources

- [Linear document "Arkadic brand: decisions and prototype record"](https://linear.app/state-machine/document/arkadic-brand-decisions-and-prototype-record-845142f81ba1)
  (accessed 2026-12-12): the decision and the screenshot of section 16.
- `src/lib/theme/theme.ts` at commit `f1409c1`: the `system` default before this decision.
