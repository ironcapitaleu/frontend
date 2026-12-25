# ADR 0068: The App Creates the ID of a Saved Screen

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1026 |
| Ticket | [STA-1026](https://linear.app/state-machine/issue/STA-1026), accessed 2026-12-25 |

## Context

An account can hold several saved screens, and two of them can have the same name. So the name does
not identify a screen. A company needs no such ID, because its CIK identifies it
([ADR 0065](0065-a-saved-company-is-its-cik.md)).

The answer of a save can get lost, for example on a weak connection. The app then shows an error,
and the user tries again. The first save can have worked.

## Assumptions

- The app keeps the ID from the first try until the save succeeds, the user closes the dialog, or
  the user leaves the page.

## Decision

1. **The app creates a UUID for each new screen** and sends it with the save.
2. **A second try sends the same ID.**
3. **A save with an ID that the account already holds replaces the name and the settings** and keeps
   the date of the first save. The user can change the name between the two tries.

## Options Considered

| Option | Two screens with one name | Second try after a lost answer |
| ------ | ------------------------- | ------------------------------ |
| **The app creates the ID (chosen)** | Yes | Changes the same screen |
| The backend creates the ID | Yes | Creates a second screen |
| The name is the ID | No | Changes the same screen, if the user kept the name |

## Consequences

- The backend accepts an ID from the app. It keeps the IDs of each account apart, so a save never
  changes a screen of another account.
- The endpoint that saves a screen can be a `PUT` on the ID.
- `saveScreen` can also change the settings of a saved screen later, without a new method.
- If the user closes the dialog or leaves the page after a lost answer and saves again, the app
  creates a new ID. The account can then hold the screen twice, and the user removes one.

## Sources

- A change can take effect although its answer is lost: `src/lib/savedItems/gateway.ts` at commit
  `8da32d9`.
