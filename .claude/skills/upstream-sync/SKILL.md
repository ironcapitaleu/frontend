---
name: upstream-sync
description: >
  This skill should be used when the user asks to "sync with arkad", "sync upstream",
  "check the gold standard repo", "pull config from the backend repo", or when the
  last-synced marker in .claude/upstream-sync.json is older than 7 days at the start
  of a session. It reviews what changed in the arkad repo (the gold-standard repo for
  cross-cutting conventions) and adapts relevant changes into this repository.
version: 0.2.0
argument-hint: "[check|sync]"
---

# Upstream Sync Skill

## Purpose

The arkad repository (`ironcapitaleu/arkad`, locally at `~/Projects/gold/arkad`) is the
**gold-standard repo** for cross-cutting conventions in this organization. Process
improvements land there first: Claude workflows, skills, PR/commit guidelines,
permission settings. This skill reviews what changed in arkad since the last sync and
adapts anything cross-cutting into this repository.

**Sync direction is one-way:** arkad → frontend. If something in this repo seems worth
upstreaming, flag it to the human — never edit the arkad repo from here.

## Cadence

- **Regularly, not constantly.** Target: about once a week (or when the human asks).
- At session start, if `.claude/upstream-sync.json` says `lastSyncedAt` is more than
  7 days ago, mention it once: "Upstream sync with arkad is N days old — want me to
  run /upstream-sync?" Do not block work on it; do not nag more than once per session.

## What Syncs (and How)

| Category | Files in arkad | Sync mode |
| --- | --- | --- |
| Claude CI workflows | `.github/workflows/claude.yaml` | **Adapt** — carry over fixes (action config, triggers, job conditions), keep frontend specifics (two-branch dev/main flow) |
| CI and Dependabot | `.github/workflows/ci.yaml`, `.github/dependabot.yaml` | **Adapt the idea**: which jobs a change needs, how jobs split, and how updates are grouped. Keep the npm commands, the target branch `dev`, and the job name `ci (ubuntu-22.04)`. Skip a step for Rust, Supabase, or container images. If the idea saves little here, skip it and say so in the report. The scheduled run changes neither file: it hands off the idea with the arkad commit |
| Process skills | Every skill in `.claude/skills/` that says how agents or people work, whatever the language: today `linear`, `pr-iterate`, `steward`, `handoff`, `epic`, `plain-english`, `adr`, `routine`, `testing`, `documentation` | **Adapt** — carry over each change, new rules included. Port a new process skill that arkad adds in its own PR, which waits for the owner (Step 2). Keep frontend-specific content (see Step 3) |
| Routines | `.claude/routines/<name>.md` | **Adapt** — carry over each change to the routine with the same file name here, in the sync PR, with no approval, new rules included (owner decision, 2026-11-21). Keep frontend-specific content (see Step 3). The adaptation includes changes to a routine's "Guardrails" and merge rules: list each such change under "Routine rule changes" in the sync PR, and send a push notification, so the owner sees it. Never change the YAML header: it records what this repository's scheduler holds. List an arkad header change under "Routine rule changes" instead. Match a twin through the arkad rename history (`git log --follow`), so a renamed arkad routine stays the twin of the frontend file with its old name. If arkad renames a routine that has a twin here, keep the frontend file name, adapt the content changes, and hand off the rename: the scheduled task points at the file name. An arkad routine with no routine of the same name here: skip it, and list it as worth imitating. Never adapt anything into `upstream-sync-and-release.md`: hand off such a change |
| Domain skills | Skills about Rust, the state machine, or the data domain: `state-*`, `transition-*`, `domain-concept`, `xbrl-standardization`, `accounting`, `performance` | **Skip** — Rust/backend-specific. But note *patterns* worth imitating (e.g., if arkad grows a scaffold skill pattern that would fit React components) |
| Permission settings | `.claude/settings.json` | **Adapt**: mirror the allow and deny lists, deny pushes to `dev` as well as `main`, keep the wildcard deny entries that match a separate flag in any position (not a combined flag such as `-uf`), a refspec to `main` or `dev` with or without options after it, and a delete through an empty source to a branch name with a slash (`git push origin :feat/x`), and swap cargo commands for this repo's equivalents (`npm run test:ci`, `npm run lint:check`, `npm run typing:check`, `npm run format:check`) |
| AGENTS.md | `AGENTS.md` | **Adapt selectively** — general sections (General Rules, Architecture Decision Records, Writing Style, Error Naming, Commit Guidelines, Branching & PR Size, PR Creation, PR Review Guidelines, Skills, Routines, Deviations) tend to evolve in parallel; diff them for improvements, and port a new general section. Rust-specific sections: skip, but consider whether the *idea* has a TypeScript analog worth proposing |
| PR template | `.github/pull_request_template.md` | **Adapt** — keep structure aligned |

## Procedure

### Step 1: Determine what changed upstream

Read `.claude/upstream-sync.json` for the last-synced arkad commit. Then:

```bash
git -C ~/Projects/gold/arkad fetch origin main 2>/dev/null || true
git -C ~/Projects/gold/arkad log <lastSyncedCommit>..origin/main --oneline -- \
  .github/workflows/ .github/dependabot.yaml .claude/ AGENTS.md .github/pull_request_template.md
```

If the local clone is missing, use `gh api repos/ironcapitaleu/arkad/commits` instead.

Then compare the process skills in arkad's `.claude/skills/` and the general sections of its
`AGENTS.md` with this repository. Each one missing here is a new item for Step 2, even if no
commit since the marker touched it. A section counts as present when this repository covers its
rules under any heading. A section this repository covers in part is a missing item too.

A port PR matches an item by its branch prefix `chore/upstream-port-<name>-`. A missing item
that an open port PR already ports is not a new item. Step 2 handles only the arkad commits for
it since the marker. If a closed,
unmerged port PR ported an item, the owner declined the rules in that PR. Skip those rules. A
rule that arkad adds after the close is a new item. The owner reopens the PR to ask for the
declined rules again.

If nothing relevant changed and nothing is missing, update the marker's `lastSyncedAt` and
stop — report "already in sync".

### Step 2: Review each relevant commit and missing item

For each relevant commit, and each missing item from Step 1, read the diff and classify:

- **Cross-cutting fix/improvement to text this repository has** → adapt it here (translate repo specifics)
- **New process skill, new general `AGENTS.md` section, or new `AGENTS.md` rule** → port it in
  its own port PR. A new skill or `AGENTS.md` rule can change how agents merge or release, so a
  person reads it first:
  - Branch: `chore/upstream-port-<name>-<YYYY-MM-DD>`, created from `origin/dev`. `<name>` is the
    skill folder name or the section heading in kebab case (`branching-pr-size`).
  - Add the `needs-human` label, and hand it off. The owner approves by removing the label.
  - Never merge a port PR that carries `needs-human`. Never remove the label from a port PR.
  - If an open port PR already ports the item, push the commit to that branch. Add
    `needs-human` again if the owner removed it. Name the commit in the sync report and in a
    comment on the port PR.
  - For a section this repository covers in part, port only the missing rules, into the section
    that holds the topic.
  - A new rule in an `AGENTS.md` section this repository has is a new rule too.
  - The sync PR carries the other items and merges as usual, so a new item never holds back a
    clear one.
- **Change to a skill this repository has** → adapt it in the sync PR with no approval, a new
  rule in the skill included (owner decision, 2026-11-21). The same holds for a change to the
  text of an `AGENTS.md` rule this repository has
- **Change to an arkad routine with a routine of the same name here** → adapt it in the sync PR
  with no approval, a new rule included. Never open a port PR for it (owner decision, 2026-11-21)
- **Unnamed skill** → the skills the table names keep their row. For a skill the table does not
  name, ask: does it still apply if the code were TypeScript? If yes, it is a process skill
- **Backend-specific** → skip, but record it in the sync report
- **Ambiguous** → ask the human with a one-line summary of what it does upstream

### Step 3: Apply adaptations

Make the changes on a dedicated branch (`chore/upstream-sync-<date>`), targeting `dev`
per this repo's branching strategy. Preserve this repo's deliberate divergences —
never blind-copy a file that has frontend adaptations. Known deliberate divergences:

- Linear skill: FRONTEND template with sitemap item, AGENTS.md guideline links
  (arkad links to Notion), frontend few-shot title examples
- pr-iterate skill: dev/main two-branch flow, Proactive Propagation section, PR target dev
- claude.yaml: any frontend-specific jobs
- adr skill: ADR numbering from `dev`, pages, components, public URLs, and the props of a shared
  component in place of crates, and no links to arkad's example ADRs
- testing and documentation skills: the frontend versions cover React, stories, and
  TypeScript docs. Carry over only changes to the process, such as review passes or test naming
- routine skill: the example header names the frontend repository and the `Default`
  environment
- routines: the YAML header, and every frontend fact in the body: the "Run order" line, the
  "Context" facts (repository, projects, the known GHSA advisories, the red `Security Check`
  rule), the frontend scope (Frontend Maintenance, MVP Integration, and `[FRONTEND]` tickets),
  the reports on frontend projects, the `dev`/`main` flow and the release, and npm commands in
  place of cargo

### Step 4: Update the marker and report

Write `.claude/upstream-sync.json`:

```json
{
  "upstream": "ironcapitaleu/arkad",
  "lastSyncedCommit": "<arkad main sha>",
  "lastSyncedAt": "<ISO date>"
}
```

Commit it with the adaptations. Report to the human: what was adapted, what was
skipped (and why), anything flagged as worth upstreaming to arkad.

## Critical Invariants

- One-way sync: never modify the arkad repo from this skill.
- Never blind-copy files that carry deliberate frontend divergences (see Step 3).
- All changes go through a PR into `dev` — never commit sync changes directly.
- Update `.claude/upstream-sync.json` in the same PR as the adaptations, so the marker
  never claims a sync that wasn't merged.
