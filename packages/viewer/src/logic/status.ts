import type { GraphIndex } from "./graphIndex";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One glance: how big, what changed, and what is unknown. Radar names each baseline. */
export function statusSentence(index: GraphIndex): string {
  const { graph } = index;
  const parts = graph.parts.filter((p) => p.kind !== "unknown").length;
  const { repos, parts: changed } = graph.comparison;
  const sourceCount = repos.length || graph.repos.length;
  const sections = [count(parts, "part"), count(sourceCount, "repo")];

  const available = repos.filter((r) => r.status === "available");
  if (available.length === 0) {
    sections.push("comparison unavailable");
  } else {
    const refs = new Set(available.map((r) => r.baseline?.ref));
    const since = refs.size === 1 ? ` since ${[...refs][0]}` : "";
    sections.push(
      changed.length === 0 ? `no changes${since}` : `${changed.length} changed${since}`,
    );
    const agent = changed.filter((c) => c.agentTrailer).length;
    if (agent > 0) sections.push(count(agent, "agent trailer"));
    if (available.length < repos.length) {
      sections.push(`${available.length}/${repos.length} repos compared`);
    }
  }

  const unknown = graph.connections.filter((c) => c.resolution === "unknown").length;
  if (unknown > 0) sections.push(`${unknown} unknown`);
  return sections.join(" · ");
}
