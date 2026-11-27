import type { Connection, Evidence, Graph, Part } from "@archeion/core/contracts";

// Bound extracted details while preserving the authored guidance and part index.
const DETAIL_LIMIT = 12;

const describe = (part: Part) => `${part.id} — ${part.does || part.name}`;

const location = ({ repo, file, line }: Evidence) =>
  `${repo}:${file}${line === null ? "" : `:${line}`}`;

export function renderContext(graph: Graph, id?: string): string | null {
  const lines: string[] = [];
  const section = (title: string, items: readonly string[], limit = items.length) => {
    if (items.length === 0) return;
    lines.push("", `## ${title}`, ...items.slice(0, limit).map((item) => `- ${item}`));
    if (items.length > limit) lines.push(`- ${items.length - limit} more. See Atlas.`);
  };

  if (id === undefined) {
    lines.push(`# ${graph.workspace.name}`);
    section("Parts", graph.parts.filter((part) => part.parent === null).map(describe));
    return lines.join("\n");
  }

  const part = graph.parts.find((part) => part.id === id);
  if (!part) return null;

  lines.push(`# ${part.name} (${id})`);
  if (part.does) lines.push(part.does);
  lines.push(`${part.kind} · ${part.provenance}`);
  if (part.parent) lines.push(`Parent: ${part.parent}`);
  section("Interface", part.interface ?? []);
  section("Logic & rules", part.rules);
  section("Reuse", part.reuse);
  section("Inside", graph.parts.filter((child) => child.parent === id).map(describe));

  const code = new Set(part.code.map(({ repo, glob }) => `${repo}:${glob}`));
  section("Code", [...code]);
  const sources = new Set(part.evidence.map(location).filter((source) => !code.has(source)));
  section("Sources", [...sources], DETAIL_LIMIT);

  const links = graph.connections.filter(({ from, to }) => from === id || to === id);
  const formatLink = ({ from, to, verb, via, reason }: Connection) =>
    `${from === id ? "This part" : from} ${verb} ${to === id ? "this part" : to}${via ? ` via ${via}` : ""}${reason ? ` — ${reason}` : ""}`;
  section(
    "Unresolved connections",
    links.filter((link) => link.resolution === "unknown").map(formatLink),
    DETAIL_LIMIT,
  );
  section(
    "Connections",
    links.filter((link) => link.resolution === "resolved").map(formatLink),
    DETAIL_LIMIT,
  );
  section(
    "Diagnostics",
    graph.diagnostics
      .filter((diagnostic) => diagnostic.part === id)
      .map(({ severity, code, message }) => `${severity} ${code}: ${message}`),
    DETAIL_LIMIT,
  );
  return lines.join("\n");
}
