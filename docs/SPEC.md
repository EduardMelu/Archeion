# Archeion specification

Archeion is a local architecture explorer. Atlas shows which parts own a
responsibility, how they connect, and what evidence supports the map. One logical
system may span several repositories.

## Atlas

- Open on the full map and drill into nested parts without losing context. Keep
  navigation and evidence reachable with a keyboard, including without WebGL.
- A module shows its purpose, reviewed interface when documented, important rules,
  dependencies, connections, and source evidence. Unknown relationships and
  ambiguous evidence remain visible.
- A map can highlight changed parts against an available Git baseline. Connected
  neighbours provide context. Syntax, change counts, and commit trailers do not
  establish runtime behavior, downstream impact, quality, or authorship.
- Saved investigations record notes and map positions. Opening one restores the
  available scope and selected part. Comparisons with saved fingerprints report
  when evidence is unavailable.

## Local operation

The CLI builds a graph from reviewed `.archeion/` notes and supported source
evidence. It writes the graph deterministically and serves Atlas on loopback
from the tool checkout. It makes no model calls and does not build the mapped
project. The generated graph and viewer files are local artifacts. For Archeion's setup, the target project can track
the reviewed notes and ignore rules.

See the [knowledge format](KNOWLEDGE-FORMAT.md) and [onboarding guide](AGENT-ONBOARDING.md)
for authoring and the [verification guide](../reports/ACCEPTANCE.md) for checks.
