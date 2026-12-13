# ADR 0028: The Apex Brand Mark in Champagne Metal

| Field | Value |
| ----- | ----- |
| Status | Accepted by the project lead on 2026-12-12 ([STA-830 comment `4eefb740`](https://linear.app/state-machine/issue/STA-830#comment-4eefb740), accessed 2026-12-12). Amendment 1: accepted by the project lead on 2026-12-13 ([STA-829 comment `ddb779fb`](https://linear.app/state-machine/issue/STA-829#comment-ddb779fb), accessed 2026-12-13) |
| Date | 2026-12-12 |
| Deciders | The project lead |
| Ticket | ([STA-829](https://linear.app/state-machine/issue/STA-829/design-apex-brand-mark-and-brand-system), accessed 2026-12-12) |

## Context

The brand mark was a traced Greek temple with Ionic columns, black on a white disc
(`public/icon.svg` at `f1409c1`, 47,794 bytes). The header and the login panel show it as a round
image. The details of the columns blur at small sizes, and the white disc stands out as a bright
spot in the dark theme.

The choice binds every place that shows the mark: the header, the login panel, the favicon, the
app icons, loaders, the home page, error pages, chart exports, slides, and emails. The tickets
STA-830 to STA-834 build on it.

Terms:

- **Apex mark**: a roof in the shape of an apex over three pillars, standing on two steps.
- **Finish**: the fill of the mark, a metal gradient or a flat color.
- **Arrangement**: the mark alone, or the mark with the name ARKADIC.

## Decision

1. **The brand mark is the apex mark.** The middle pillar is pointed. The tops of the outer
   pillars and the ends of both steps are cut parallel to the slope of the roof.
2. **The mark has four finishes.** Champagne metal on dark surfaces, the default. Deep champagne
   metal on light surfaces. Flat black on light surfaces, as a fallback. White on dark surfaces,
   allowed but not preferred. Each metal is a diagonal gradient of five stops (see "Sources").
3. **Below 32 px, the mark takes the flat color of its finish.** The gradient does not read at
   that size.
4. **The browser tab shows the flat mark in the color of the browser theme**, deep champagne in a
   light browser and champagne in a dark one, with no tile or disc. Phone and app icons show the
   champagne mark on a black tile.
5. **Three arrangements.** The mark alone, with its steps. The mark over the name, without its
   steps, so the name takes the place of the base. The mark beside the name, with its steps. The
   name is set in Playfair Display, weight 500, in capitals, with a letter spacing of 0.18 em.
   There is no tagline.
6. **The mark moves in three ways only.** A build-in, once per visit, on the home page. A loader,
   in which the pillars rise and fall and the roof and steps pulse, for page and section loads. A
   hover, in which the roof lifts, the pillars grow, and the steps settle. Each is static when the
   visitor asks for reduced motion.
7. **Clear space and minimum size.** Clear space around the mark is three times the height of the
   top step. The mark is at least 16 px wide, the mark beside the name at least 120 px wide.

## Amendment 1: Flat Ink, and the Name as Typed

Date: 2026-12-13.

### Reason

A person who saw the site on 2026-12-12 said it "looks very scammy right now with all the gold",
and "a bit like a Spa or resort". The project lead relayed this in the session of 2026-12-12. The
metal mark, the name in spaced capitals, and the champagne accent together read as a luxury brand,
not a research tool. The lead chose flat ink for the mark on 2026-12-13, and found the name in
capitals "too aggressive and pushy".

### Decision

1. **The mark has one finish: flat ink in the text color.** It is `#1C1914` on light surfaces and
   `#F4F4F4` on dark ones, the hex forms of `--foreground` in each theme. This replaces parts 2
   and 3 of the decision. The mark has no metal and no gradient at any size.
2. **The browser tab shows the flat ink mark in the color of the browser theme.** Phone and app
   icons show the white mark on a black tile. This replaces part 4.
3. **The name is Arkadic as typed.** Playfair Display, weight 500, a capital A, lower case after
   it, and no added letter spacing. This replaces the setting of the name in part 5. The three
   arrangements stay.
4. **The search ring leaves the metal too.** The ring of the search field takes a grey of its own
   at rest and a flow of lighter and darker grey on focus.

Parts 1, 6, and 7 stay: the shape, the motion, and the clear space and sizes.

### Options Considered

Shown on 2026-12-12 and 2026-12-13 in screenshots of the app in both themes, on `dev` at
`086832b` for the name.

| Option | Finish of the mark | Reads as | Chosen by the lead |
| ------ | ------------------ | -------- | ------------------ |
| **Flat ink (chosen)** | Black on light, white on dark | A publication | Yes |
| Champagne metal (before) | Gradient | A luxury brand, "a Spa or resort" | No |
| Stone: limestone, marble, or slate | Grey or blue-grey stone | A monument | No |
| Ink with a cobalt or verdigris accent | Ink | A publication with a colored accent | No |

| Option for the name | Reads as | Chosen by the lead |
| ------------------- | -------- | ------------------ |
| **C: Arkadic, serif, as typed (chosen)** | A name or a journal title | Yes |
| A: ARKADIC, capitals, letter spacing 0.08 em | A sign, still loud | No |
| B: Capitals in weight 400 | Almost the same as A | No |
| D: Small capitals | Formal | No |
| E: Arkadic in Inter | Any startup, and the mark is the only classical part left | No |

- Flat ink keeps the classical voice in the shape of the mark, and leaves the signal of wealth out.
- The name as typed reads as a name and not as a call for attention. The serif keeps it next to
  the temple.

### Consequences

- `LogoFinish`, the metal ramps, and the rule for marks below 32 px leave the code.
- The favicon, the app icon, and the pictures of the emails change to flat ink. The email button
  changes to ink.
- The header shows the mark alone at every width. The home hero, the sign-in panel, and the emails
  still name the brand.
- The accent of the app is still champagne. A change of the accent and the paper is a change of the
  palette, not of the mark.

### Sources

- The lead's answers in the session of 2026-12-12 and 2026-12-13: the relayed feedback, the choice
  of flat ink, and the choice of name C.
- `src/index.css` at commit `086832b`: `--foreground` is `oklch(0.215 0.011 80.6)` in light and
  `oklch(0.967 0 0)` in dark, which convert to `#1C1914` and `#F4F4F4`.

## Options Considered

Shown on 2026-12-12 in the prototype page
([Arkadic logo motion and color](https://claude.ai/artifact/1H4ddqTADd33Qhgsq7FkDS), accessed
2026-12-12). Each option was drawn at 16 px to 220 px, in both themes, and in use.

| Option | Reads at 16 px | Fits the dark theme | Chosen by the lead |
| ------ | -------------- | ------------------- | ------------------ |
| **A: Apex mark, champagne metal (chosen)** | Yes, as a flat mark | Yes, no disc | Yes |
| B: Traced Ionic temple on a white disc (before) | No, the columns blur | No, the disc is a bright spot | No |
| C: Chevron roof over pillars | Yes | Yes | No, the lead preferred the apex for the mark alone |
| D: Two-tone apex mark | Yes | Yes | No, kept plain |
| E: Other metals: brushed gold, brass, steel, iron, gunmetal | Yes | Yes | No, champagne won |

- The apex keeps the classical temple of the brand in a few clean shapes, so it reads at every
  size.
- Champagne metal reads as quiet luxury on black. The lead: "I am really starting to love
  champagne metal on black for the apex mark" (2026-12-12).
- The flat fallbacks keep the mark on surfaces where a gradient does not print or render.

## Consequences

- `public/icon.svg` and every place that shows the old temple change to the apex mark.
- The mark needs a component that renders the finishes, arrangements, and motion, so no page
  draws its own copy.
- Two metal ramps join the tokens, fixed across themes, with one set that follows the theme.
- Emails cannot use the component or CSS variables, so they carry the same colors as fixed values.

## Open Questions

- A tagline can join the arrangements later. That adds an arrangement and leaves the mark.
- A print or merchandise use outside the screen can need its own color values.

## Sources

- [Linear document "Arkadic brand: decisions and prototype record"](https://linear.app/state-machine/document/arkadic-brand-decisions-and-prototype-record-845142f81ba1)
  (accessed 2026-12-12): every decision above, the paths of the mark, and the screenshots of the
  options.
- The lead's answers in the session of 2026-12-12, recorded in that document.
- `public/icon.svg` at commit `f1409c1`: the old mark, measured with `git show
  f1409c1:public/icon.svg | wc -c`.
- Champagne ramp: `#EADBB9 #CDB68C #A98F62 #D8C49C #B59C70`, flat `#C8B189`. Deep champagne ramp:
  `#B99B69 #8E7246 #6A522F #A4865A #7D6340`, flat `#8E7246`. Stops at 0, 0.3, 0.55, 0.78, 1, from
  the top left to the bottom right of the mark.
