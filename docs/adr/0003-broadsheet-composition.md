# ADR 0003: Compose Pages with Rules and Striped Tables, Not Boxes

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-04 ([STA-701 comment `222c0294`](https://linear.app/state-machine/issue/STA-701/design-color-and-composition-of-the-arkadic-frontend#comment-222c0294), accessed 2026-12-04). Amendment 1: Accepted by the project lead on 2026-12-05 ([STA-703 comment `ac8bf806`](https://linear.app/state-machine/issue/STA-703#comment-ac8bf806), accessed 2026-12-05). Amendment 2: Accepted by the project lead on 2026-12-05 ([STA-703 comment `69ecb76c`](https://linear.app/state-machine/issue/STA-703#comment-69ecb76c), accessed 2026-12-05). Amendment 3: Decided by the owner in the chat on 2026-12-22 ([ironcapitaleu/frontend#686](https://github.com/ironcapitaleu/frontend/pull/686), accessed 2026-12-22). Amendment 4: Decided by the owner in the chat on 2026-12-22 ([ironcapitaleu/frontend#688](https://github.com/ironcapitaleu/frontend/pull/688), accessed 2026-12-22) |
| Date | 2026-12-04 |
| Deciders | The project lead |
| Ticket | [STA-701](https://linear.app/state-machine/issue/STA-701) |

## Context

The components of `src/components/ui` used the composition of shadcn: filled cards with a border
and a 10 px radius (`--radius: 0.625rem`), tabs on a filled track, pill buttons, and tables with a
hairline under each row. On 2026-12-04 the lead asked for a "luxurious editorial feel" and said
"it's rather about coloring, composition, etc. for me right now for the components" (STA-701,
accessed 2026-12-04).

The choice binds the restyle tickets STA-702 (frames, tables, radius) and STA-703 (controls), the
chart-first company page (STA-698), the chart-first screener (STA-699), and the comparison page.

Terms:

- **Rule**: a horizontal line in `foreground` ink, 1 px or 2 px, as in print.
- **Hairline**: a 1 px line in `border`.
- **Stripe**: the faint `muted` fill of every second table row.

## Decision

1. **Rules separate, boxes do not.** A section opens with a 2 px rule, its serif title under it.
   A section has no fill and no side borders. A double rule divides page regions.
2. **The radius base drops to `0.125rem` (2 px).**
3. **Tables follow print, with stripes.** A 2 px rule above the header, a 1 px rule under it, a
   1 px rule at the end. Every second row takes a stripe, which replaces the hairlines between
   rows. A selected row takes the `accent` fill and a 2 px `primary` mark at its start.
4. **Controls stay quiet.** Tabs are text with a 2 px `primary` underline on the active one.
   Buttons other than the primary action are outlined. The active preset is inverted.
5. **Only floating surfaces cast a shadow.**

## Amendment 1: Raise the Radius Base to 10 px

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-703 comment `ac8bf806`](https://linear.app/state-machine/issue/STA-703#comment-ac8bf806), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Ticket | [STA-703](https://linear.app/state-machine/issue/STA-703) |

**Context.** Decision 2 set the `--radius` base to 2 px. With STA-702 and STA-703 built on it, the
lead reviewed the controls on 2026-12-05 and said: "Everything looks so square". The lead compared
captures of the Financials tab and the screener from before the redesign (commit `4bf57e8`, 10 px
base), at the 2 px base, and with the 10 px base on the Broadsheet composition, in both themes. The
lead chose "Restore 10 px everywhere" and said: "10px is so much better" (session of 2026-12-05).

**Decision.** Decision 2 changes: the radius base is `0.625rem` (10 px). The scale multiplies it,
so `rounded-lg` is 10 px and `rounded-sm` is 5 px. Decisions 1, 3, 4, and 5 stay. Sections remain
open, with rules and no box, so the larger radius reaches the controls and floating surfaces, not
the frames.

**Options shown on 2026-12-05.** The 2 px base, a 3, 4, or 6 px radius on the controls only, a 3,
4, or 6 px base for the whole product, and the 10 px base for the whole product.

**Consequences.**

- Buttons, chips, toggles, badges, fields, and popovers take 10 px corners.
- A control 20 px tall, such as the switch, reaches a pill shape at the base. The rule on pills
  for avatars and status dots holds for `rounded-full`.
- Chart bars set no radius of their own, so the change does not reach them.

## Amendment 2: Selection Is Ink, the Action Is `primary`

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-05 ([STA-703 comment `69ecb76c`](https://linear.app/state-machine/issue/STA-703#comment-69ecb76c), accessed 2026-12-05) |
| Date | 2026-12-05 |
| Ticket | ([STA-703](https://linear.app/state-machine/issue/STA-703), accessed 2026-12-05) |

**Context.** Decision 4 inverts the active preset. It does not say how a toggle or a toggle group
shows its picked item. `DESIGN.md` §6 first gave them `primary`, the accent of the theme before
ADR 0002. Two callers, the screener filter rail and the Annual / Quarterly group of the Financials
tab, already overrode it with ink. The lead asked on 2026-12-05 which to keep and chose ink for
every control that picks one of a set (session of 2026-12-05).

**Decision.**

1. **A control that picks one of a set shows the picked item inverted in ink**
   (`bg-foreground text-background`): presets, a pressed `FilterChipToggle`, toggles, and toggle
   groups.
2. **`primary` marks only** the primary action, the active tab, focus, the selected row mark, and
   an on switch.

**Options shown on 2026-12-05.**

| Option | Picked item | Accent marks the toggles add to a page |
| ------ | ----------- | ------------------------------------- |
| **A: ink (chosen)** | inverted ink, like the active preset | none |
| B: `primary` | navy fill in light, periwinkle in dark | one per toggle group |
| C: ink, switch too | inverted ink, the switch in ink when on | none, and none from switches |

- A keeps one look for "picked" across presets, chips, and toggles.
- B repeats the accent once per toggle group, so the primary action and the active tab stand out
  less. In the light theme, navy (OKLCH L 0.347) beside ink (L 0.215) reads as two near-blacks.
- C drops the convention of an accent for an on switch. The switch is one small mark, so it does
  not repeat across a page.

**Consequences.**

- `toggleVariants` inverts a pressed item by default. The two callers drop their overrides.
- A new selection control follows Decision 1 of this amendment, not the accent.

**Note on Amendment 1.** Its last consequence reads "Chart bars set no radius of their own, so the
change does not reach them." The conclusion holds, for the opposite reason: since 2026-12-05 every
bar sets its own 2 px radius (`rounded-t-[2px]` / `rounded-b-[2px]`), so the base does not reach
it.

## Amendment 3: A Centered Toast Is a Pill

Date: 2026-12-22. Decided by the owner, in the chat
([ironcapitaleu/frontend#686](https://github.com/ironcapitaleu/frontend/pull/686), accessed
2026-12-22).

**Context.** The toast library gives each toast one fixed width of 356 px. The message "Report
discarded." sat at the left of an empty box. The owner asked to center it "or make it look a bit
better in general", tried the pill on the preview, and said: "I like the toast".

**Decision.** A centered toast is as wide as its text, with a radius of 1.5rem, so one line of text
gives a pill. The rule on pills for avatars and status dots holds for everything else.

**Consequences.**

- The shape sets a short message apart from the cards, bars, and dialogs of the page.
- A toast in a corner keeps the width and the radius of the library.

## Amendment 4: A Picked Kind of Feedback Takes Its Color

Date: 2026-12-22. Decided by the owner, in the chat
([ironcapitaleu/frontend#688](https://github.com/ironcapitaleu/frontend/pull/688), accessed
2026-12-22).

**Context.** Decision 1 of Amendment 2 inverts the picked item of a selection control in ink. The
buttons "Wrong data", "Bug" and "Idea" each carry an icon in the color of the kind, and the same
icon stands next to the mark in the panel. The owner compared pictures of several versions, and
chose the one where the picked item has a tint of its own color.

**Decision.** The picked kind of feedback takes a tint and a border in its `feedback-*` color, and its
text stays in `foreground`. This holds for the kind of a mark and for the kind in the feedback panel.
Every other selection control keeps the ink of Amendment 2.

**Consequences.**

- The color of a picked button matches the icon of the mark in the panel.
- A tint is a weaker sign than ink. The border and `aria-pressed` carry the state too.

## Amendment 5: The Alpha Tag Is a Pill

Date: 2026-12-25. Decided by the owner, in the chat
([ironcapitaleu/frontend#PRNO](https://github.com/ironcapitaleu/frontend/pull/PRNO), accessed
2026-12-25).

**Context.** The header shows the tag "Alpha" beside the brand mark. The first design gave it a
small radius. The owner found it a bit too edgy and asked for more of a radius.

**Decision.** The tag is a pill: a 1 px outline with `rounded-full`. The rule on pills holds for
every other tag, badge, and control.

**Consequences.**

- The shape sets the tag apart from the buttons and the badges of the pages.
- The tag leaves the header when the product leaves alpha, and this amendment then has no subject.

## Options Considered

Drawn on 2026-12-04 on the design canvas
([Arkadic: Color and Composition Directions](https://claude.ai/artifact/HLhsvG3771mcrC5cTHhNcU),
accessed 2026-12-04), each on Apple's Margins tab and the six-company screener from the gold
fixtures.

| Option | Sections | Radius | Tabs | Tables |
| ------ | -------- | ------ | ---- | ------ |
| **A: Broadsheet (chosen), with stripes** | open, 2 px ink rule on top | 2 px | text, underline | ink rules, striped rows |
| B: Private Bank | white cards, 1 px border | 10 px | segmented track | header band, hairlines |
| C: Gallery | open, hairline under the title | 0 | inverted block | no lines, wide rows |

- The lead chose A: "I like the open layout for 1 & 2" (2026-12-04). Screenshots 1 and 2 showed A.
- The lead then asked for stripes: "use slight off coloring for different rows in tables so that
  one row appears in a slightly different color than the ones above or below it", and "In an
  alternating way" (2026-12-04). A drew hairlines between rows. The stripes replace them.

## Consequences

- STA-702 and STA-703 restyle the components. Until both merge, the components keep the shadcn
  composition with the new colors.
- The stripe is `muted` on `background`. Text on a stripe keeps 4.5:1: `muted-foreground`,
  `positive`, and `negative` were checked on `muted` in both themes on 2026-12-04.
- The selected row uses `accent`, one step stronger than the stripe, so selection never reads as
  a stripe.
- Pills (`rounded-full`) stay for avatars and status dots only.

## Open Questions

- A table on a phone below 768 px turns into a list of cards (`DESIGN.md` §7). Whether those cards
  take rules or stripes is open. STA-702 answers it.

## Sources

- STA-701 description and the lead's answers in the session of 2026-12-04, accessed 2026-12-04.
- Contrast of text on `muted`, computed on 2026-12-04 with `contrast()` of the `dataviz` skill's
  `validate_palette.js`: light `muted-foreground` 6.03:1, `positive` 4.81:1, `negative` 5.52:1,
  dark `muted-foreground` 6.90:1, `positive` 7.44:1, `negative` 6.60:1.
