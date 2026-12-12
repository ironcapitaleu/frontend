# ADR 0029: Dark Is the Default Theme

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-12 ([STA-830 comment `4eefb740`](https://linear.app/state-machine/issue/STA-830#comment-4eefb740), accessed 2026-12-12) |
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
