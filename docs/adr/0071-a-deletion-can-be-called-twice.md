# ADR 0071: The Deletion of an Account Can Be Called Twice

| Field | Value |
| ----- | ----- |
| Date | 2026-12-25 |
| Decided by | The agent of STA-1030 |
| Ticket | [STA-1030](https://linear.app/state-machine/issue/STA-1030), accessed 2026-12-25 |

## Context

The deletion of an account has several steps. The plan ends, the API keys stop, and the backend
deletes the saved items and the sign-in. Paddle holds the plan, and the backend holds the rest. So no
database transaction covers all steps. If the plan ended and a later step fails, a rollback does not
bring the plan back.

The answer of the backend can also get lost, for example on a weak connection. The app then cannot
tell whether the account is gone.

The app shows a text after each failure. A text that says "Nothing changed" must be true. This
choice binds the port of the app, the endpoint of the backend, and the dialog.

## Assumptions

- The backend can tell a second call for a deleted account from a call without a sign-in, for
  example because the token of the session stays readable until it expires. If this does not hold,
  the app needs another way to learn that the account is gone.
- Paddle accepts the end of a plan that already ended, or the backend can read that it ended. Nobody
  has tested this yet.

## Decision

1. **The backend says explicitly that nothing changed.** It says so only if it knows that no step
   took effect, in this call or in an earlier one. If a step ended with an unknown result, such as a
   lost answer from Paddle, the result of the deletion is unknown too. Only after this explicit
   answer does the app show "Your account was not deleted. Nothing changed." An HTTP status alone is
   not enough, because a proxy can send one after the backend did the work.
2. **Every other failure has an unknown result.** The app says so and offers another try.
3. **A second call does the steps that are left.** It succeeds if the account is already gone.

## Options Considered

| Option | A step fails after the plan ended | The answer gets lost |
| ------ | --------------------------------- | -------------------- |
| **Explicit "nothing changed", repeatable call (chosen)** | The second try finishes the deletion | The second try succeeds |
| All or nothing | Not possible, because a rollback does not reach Paddle | The app still does not know the result |
| One text for all failures | The text cannot say whether something changed | The same |
| The backend accepts the request and deletes later | The backend tries again alone | The second try succeeds |

- The last option also works, but the app then cannot confirm that the account is gone. It needs a
  second request for the state of the deletion.

## Consequences

- The backend must be able to repeat each step without harm.
- The backend must know the state of each step, also from earlier calls, before it says that nothing
  changed.
- The user finishes a deletion that stopped before its end with "Try again". If the user closes the
  dialog instead, the account can stay half deleted, for example without its plan.
- The adapter of the app maps only the explicit answer of the backend to `FailedAccountDeletion`.

## Open Questions

- Who finishes a deletion that the user does not try again? The backend decides this when it builds
  the endpoint.
- Does the backend ask for a recent sign-in before a deletion? If it does, the port needs a second
  error, because another try does not help.
- What does the endpoint answer after the sign-in is gone? The first assumption depends on it.

## Sources

- A paid plan ends at once with the deletion: decision of the owner on 2026-12-24, in the
  description of [STA-1030](https://linear.app/state-machine/issue/STA-1030), accessed 2026-12-25.
- The app sends a save again after a lost answer in the same way:
  [ADR 0068](0068-the-app-creates-the-id-of-a-saved-screen.md).
