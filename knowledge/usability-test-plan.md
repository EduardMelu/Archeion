# Visual-first usability study

**Status: planned, not run.** No participant has seen this interface. Everything
about the audience in `PRODUCT.md` and `DESIGN.md` is a working assumption until
this study, or one like it, says otherwise.

**The question:** can architects and senior engineers answer real questions about a
system from the map alone, and does the result feel crafted rather than generated?

## What could be wrong

Ordered by how much it would cost if the assumption is false.

1. Hiding Radar's list behind one toggle does not cost reviewers any findings.
2. People discover hover without being told.
3. Eye names work without subtitles.
4. Showing repositories on request, instead of colouring them, does not hurt
   multi-repository understanding.
5. A calm screen helps people with ADHD stay on task. This is a hypothesis from
   general practice, not something established for this product.
6. The look reads as crafted, not generated or costume.

## Participants

Six people. This finds problems; it does not measure percentages.

- Software architects or senior engineers, aged 32-55, who review changes across
  more than one repository.
- Aim for at least three who describe themselves as having ADHD or attention
  difficulties. Self-description only and optional; ask nothing medical.
- Nobody who has worked on Archeion. Recruit through your own network.

## Session (45 minutes, remote, think aloud, recorded with consent)

**First impression (2 min).** Show the Atlas screenshot for five seconds, then hide
it. Ask what it is, what they remember, and for one word describing how it looks.

**Tasks (25 min).** Use the synthetic demo at 1440×900 or larger. Give no hints, and
do not explain the eyes.

| # | Ask | Success | Watch for |
|---|---|---|---|
| 1 | What does Orders service talk to? | Names its connections | Do they find hover, or click and read? |
| 2 | A styling library was swapped. Which one? | Names both libraries | Do they notice the Changes toggle and its counts? |
| 3 | Which backend endpoint does checkout call, and is anything unverified? | Names `POST /orders` and the dashed calls | Do they trust the dashed lines? |
| 4 | You need to render invoices. What already exists? | Finds Invoice PDF rendering | Which route: Sonar, Parts, or the inspector? |
| 5 | Which repository owns Fulfilment service? | Names it | Do they find the repository names? |
| 6 | On the [over-engineered scenario](problem-fit.md#the-test): an agent made this refund change. Is it bigger than it should be? Where would you look first? | Names Payments client and its new files without opening a diff | Do they notice `+6 files`, and do they trust it? |
| 7 | Interrupt after task 3 with two unrelated minutes, then: "Carry on. Where were you?" | Resumes without help | What do they look at first? |

**Reaction (10 min).** Show the previous and current design, in alternating order
between participants.

- What here looks generated or templated? Point at it.
- What looks like someone cared about it?
- Would you put this in front of your team? What would embarrass you?
- At what point, if any, did you lose focus?

**Wrap-up (5 min).** What would you do with this tomorrow? What did we not ask?

## Decide in advance

Agreeing these before the sessions stops the results being explained away. "Two"
means two of six, which is enough to act on and not enough to generalise from.

| If | Then |
|---|---|
| Two miss the toggle in task 2 | Open Radar's panel by default |
| Two never find hover in task 1 | Add a one-time hint on first load |
| Two cannot say what an eye does | Restore the subtitles |
| Two struggle with task 5 | Bring repository colour back on nodes |
| Task 4 is as quick through Parts or the inspector | Retire Sonar as an eye |
| Two use "generated", "AI", or "costume" about the same element | Change that element |
| Two say file counts mislead them in task 6 | Add lines changed per part |

## Afterwards

Group observations by theme, rank them by impact and effort, and write one page:
what was tested, what broke, and which rule above fired. Record task completion,
time, and first click per task, but report them as counts ("4 of 6"), never as
percentages or proof of effect.
