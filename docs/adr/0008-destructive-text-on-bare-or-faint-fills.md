# ADR 0008: Set Destructive Text on a Bare Surface or a Tint of at Most 5%

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-703 comment `35d75040`](https://linear.app/state-machine/issue/STA-703#comment-35d75040), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Deciders | The project lead |
| Ticket | ([STA-703](https://linear.app/state-machine/issue/STA-703), accessed 2026-12-05) |

## Context

The controls of `src/components/ui` put `destructive` text on a tint of the same red: a
`bg-destructive/<percent>` fill, blended over the surface under it. With the Broadsheet tokens of
ADR 0002, the default tints of the component library hold the text under 4.5:1 in the light theme
([STA-703 comment `3b30be59`](https://linear.app/state-machine/issue/STA-703#comment-3b30be59),
accessed 2026-12-05). The lead added 4.5:1 on every fill, in both themes, to the Definition of Done
of STA-703 on 2026-12-04. The ticket keeps the token values, so the fix lies in the component
classes.

The choice binds four components today: `button`, `badge`, `dropdown-menu`, and `menubar`. It
binds every later component that sets `destructive` text on a fill.

Terms:

- **Tint**: a `bg-destructive/<percent>` fill.
- **Blended fill**: the tint composited over its surface in gamma-encoded sRGB, as a browser
  composites a translucent background.

## Decision

1. **`destructive` text sits on a bare surface or on a tint of at most 5%.** A tint of 5% keeps
   4.5:1 on `background` and `popover` in both themes. It does not keep it on `muted` in the light
   theme, so a component that can sit on `muted` takes no tint.
2. **The destructive button and badge are outlined, with no fill.** Hover darkens the outline. This
   also follows the outlined buttons of `DESIGN.md` §6.
3. **The focused destructive item of a menu takes a 5% tint** in both themes, over `popover`.
4. **`src/index.css.test.ts` checks each tint.** It lists the surfaces under each source file
   that tints a fill with `destructive`, blends each tint over each surface, and checks 4.5:1. A
   file under `src` with a tint that the list misses fails the test. A listed file with no tint
   fails too.

## Options Considered

Measured on 2026-12-05 from the tokens of `src/index.css` at commit `aa6d972`. The ratio is the
WCAG 2 contrast of `destructive` text on the blended fill.

| Tint | Light, `background` | Light, `popover` | Light, `muted` | Dark, `background` | Dark, `popover` | Dark, `muted` |
| ---- | ------------------- | ---------------- | -------------- | ------------------ | --------------- | ------------- |
| None | 4.95 | 5.22 | 4.65 | 6.80 | 6.26 | 6.01 |
| **5% (chosen maximum)** | 4.55 | 4.79 | 4.29 | 6.51 | 5.91 | 5.66 |
| 10% (light default before) | 4.18 | 4.40 | 3.94 | 6.14 | 5.52 | 5.28 |
| 20% (dark default before) | 3.51 | 3.68 | 3.32 | 5.25 | 4.69 | 4.48 |

- **A, no tint on buttons and badges, and 5% on menu items (chosen).** Every pair passes. The
  button and the badge match the outlined controls of §6.
- **B, 5% on every component.** A destructive button that rests on a `muted` row stripe falls to
  4.29 in the light theme on hover.
- **C, darker `destructive` token.** The ticket keeps the token values, and a darker red changes
  every error text of the product.
- **D, no tint on menu items either.** The focused destructive item then shows no focus at all,
  because a menu item draws no outline.

## Consequences

- Each destructive control passes 4.5:1 in both themes, and CI holds it there.
- The focused destructive menu item is fainter. Its tint differs from `popover` by 1.09:1 in the
  light theme and 1.06:1 in the dark theme, against 1.19:1 and 1.13:1 at the 10% and 20% tints of
  before.
- A new source file that tints a fill with `destructive` must name its surfaces in the test.
- The check reads each tint in both themes, so a tint set for one theme only, such as
  `dark:bg-destructive/20`, must pass in the light theme too.

## Open Questions

- The faint focus of the destructive menu item. A second focus mark, such as an inset outline,
  answers it in a later ticket if a review of the menus asks for one.
- A change of the `destructive`, `background`, `popover`, or `muted` token reopens the table above.
  The CI check fails first.

## Sources

- `src/index.css` at commit `aa6d972`: the token values.
- WCAG 2 contrast and relative luminance, as `src/index.css.test.ts` computes them.
- [STA-703 comment `3b30be59`](https://linear.app/state-machine/issue/STA-703#comment-3b30be59)
  (accessed 2026-12-05): the ratios of the default tints.
