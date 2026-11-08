# Does Archeion solve what architects complain about?

Checked 7 November 2026 against complaints the owner supplied from r/ExperiencedDevs and
r/softwarearchitecture. They are anecdotes, not evidence of how common a problem is, and
**no architect has tried this yet**. The supplied list continued past "Deskilling and
Reduced Job Satisfaction", which was not visible and is not assessed here.

## The test

A throwaway copy of the test fixture simulated the first complaint. Asked for a small refund
change, an agent adds a schema, a converter and its interface, a factory, a receipt renderer,
a second payment client, a migration, a test, and two dependencies. It removes nothing and
does not touch the architecture knowledge.

| What the agent did | Radar before | Radar now |
|---|---|---|
| Added 6 files inside one module | `~ Payments client`, same as a one-line fix | `~ Payments client  +6 files` |
| Added 7 files across a service | `~ Orders service` | `~ Orders service  +7 files`, sorted first |
| Second client for an existing route | Nothing | `~ POST /charges` under Repeated requests, citing both files |
| Two dependencies | `+ AutoMapper`, `+ Polly` | Unchanged |
| Test outside every part | Listed as unmapped | Unchanged |
| Duplicate PDF renderer | Nothing | **Still nothing** |

Radar's map also shows `+7 files` on the part, so the size is visible with the panel closed.

## Complaint by complaint

### "AI creates over-engineered solutions": partly solved

Archeion now shows *where code grew and by how much*, what was added to the dependency tree,
and when a new file repeats a request. A reviewer can spot it in seconds.

It deliberately does not say a change is over-engineered. Six files can be right, so the
count is a fact for a person to judge, not a verdict. Limits:

- Files, not lines. Growth inside existing files shows only as `~`.
- Duplication is found only for the same request and method. A renderer that repeats another
  under a different name is missed, because similar names and prose prove nothing here.
- Reuse suggestions depend on authored `reuse` notes and declared relationships.
- New connections are not separated from old ones. That needs the planned reviewed checkpoint.

### "AI-generated code is often slop": not solved, on purpose

Unused variables, wrong comments, and amateur solutions are line-level. Linters, type checkers,
and code review catch them, and Archeion reads structure, not code quality. Claiming otherwise
would not survive first contact with this audience. Say so plainly and do not build a linter.

Its only contribution is one level up: `check` reports knowledge that no longer matches the
code, such as broken references and globs that match nothing.

### "Difficulty understanding AI's logic": the strongest fit, but unproven

The quote is about learning an incorrect mental model first. Archeion gives the correct one
before anyone reads a diff: what each part is for, what it connects to, its rules, and which
parts changed. Rules now sit in plain view in the inspector, because they are what a change
gets judged against.

The dependency is real: the model is only as good as the knowledge behind it. An agent can
write plausible but wrong knowledge. Provenance labels and reviewed changes reduce that risk;
they do not remove it. Whether this is actually faster than reading the diff is untested.

## What would make this true

In order of value:

1. **Run [the study](usability-test-plan.md).** Everything above is untested with real people.
2. **A first map without authoring.** The tool cannot help a team that has no map yet.
3. **The reviewed checkpoint**, so "new since I last approved" replaces "new since a Git branch".
   This is also what separates new connections from old ones.
4. **Lines changed per part**, if file counts prove too coarse in the study.

## How to talk about it

Claim: "See where an AI change grew, what it pulled in, and what it repeated, on a map of your
system, before you read the diff."

Do not claim: that it detects over-engineering, finds code slop, or proves duplication.
