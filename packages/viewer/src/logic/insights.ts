import type { Evidence, FileChange, HttpRequest, Part } from "@archeion/core/contracts";
import { type GraphIndex, pathTo } from "./graphIndex";

export interface ReviewFinding {
  id: string;
  kind:
    | "dependency"
    | "responsibility"
    | "unmapped"
    | "connection"
    | "request"
    | "repeat"
    | "diagnostic";
  /** Diff notation, read at a glance: added, removed, changed, unresolved, failed. */
  sign: "+" | "-" | "~" | "?" | "!";
  /** The subject alone, for the one-line ledger row. */
  label: string;
  /** The full sentence, for assistive technology. */
  title: string;
  detail: string;
  basis: "comparison" | "current";
  severity: "error" | "warning" | "review";
  part: string | null;
  connection: string | null;
  request?: string;
  reuse?: ReuseCandidate[];
  evidence: Evidence[];
}

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export interface FileGrowth {
  added: number;
  removed: number;
}

/**
 * Files added and removed per part since the baseline, counted for everything containing them.
 * The size of a change, stated as a fact from Git: it is never a verdict on whether it was too big.
 */
export function fileGrowth(index: GraphIndex): Map<string, FileGrowth> {
  const files = new Map<string, FileChange>();
  for (const file of index.graph.comparison.files) {
    if (file.path.startsWith(".archeion/")) continue;
    const key = `${file.repo}|${file.path}`;
    // A new file also edited locally appears twice, and it is still one new file.
    if (!files.has(key) || file.status === "added" || file.status === "deleted") {
      files.set(key, file);
    }
  }
  const growth = new Map<string, FileGrowth>();
  for (const file of files.values()) {
    if (file.status !== "added" && file.status !== "deleted") continue;
    for (const owner of new Set(file.parts.flatMap((part) => pathTo(index, part)))) {
      const entry = growth.get(owner) ?? { added: 0, removed: 0 };
      if (file.status === "added") entry.added += 1;
      else entry.removed += 1;
      growth.set(owner, entry);
    }
  }
  return growth;
}

export const growthLabel = ({ added, removed }: FileGrowth) => {
  const counts = [added ? `+${added}` : null, removed ? `-${removed}` : null].filter(Boolean);
  return `${counts.join(" ")} ${added + removed === 1 ? "file" : "files"}`;
};

/** Explain supported changes and current gaps without inferring runtime impact. */
export function reviewFindings(index: GraphIndex): ReviewFinding[] {
  const compared = new Set(
    index.graph.comparison.repos
      .filter((repo) => repo.status === "available")
      .map((repo) => repo.repo),
  );
  const findings: ReviewFinding[] = [];
  for (const dependency of index.graph.comparison.dependencies) {
    if (!compared.has(dependency.repo)) continue;
    const change =
      dependency.from === null ? "added" : dependency.to === null ? "removed" : "changed";
    const versions = `${dependency.from ?? "not present"} → ${dependency.to ?? "removed"}`;
    const owners = dependency.parts.filter((id) => index.parts.has(id));
    findings.push({
      id: `dependency:${dependency.repo}|${dependency.manifest}|${dependency.name}`,
      kind: "dependency",
      sign: change === "added" ? "+" : change === "removed" ? "-" : "~",
      label: dependency.name,
      title: `Dependency ${change}: ${dependency.name}`,
      detail: `${versions} · ${dependency.local ? "includes local changes" : "committed changes"}. Review the dependency choice with the affected responsibility.`,
      basis: "comparison",
      severity: "review",
      part: owners.length === 1 ? (owners[0] ?? null) : null,
      connection: null,
      evidence: [
        {
          kind: "manifest",
          repo: dependency.repo,
          file: dependency.manifest,
          line: null,
          detail: `${dependency.name}: ${versions}`,
        },
      ],
    });
  }
  for (const change of index.graph.comparison.parts) {
    if (change.status !== "added") continue;
    const part = index.parts.get(change.part);
    if (!part?.repos.some((repo) => compared.has(repo))) continue;
    findings.push({
      id: `responsibility:added:${part.id}`,
      kind: "responsibility",
      sign: "+",
      label: part.name,
      title: `New mapped responsibility: ${part.name}`,
      detail:
        part.does || "Review this new part's purpose, connections, and existing reuse options.",
      basis: "comparison",
      severity: "review",
      part: part.id,
      connection: null,
      evidence: part.evidence,
      reuse: reuseCandidates(index, part.id),
    });
  }
  for (const part of index.graph.comparison.removedParts) {
    if (!compared.has(part.repo)) continue;
    findings.push({
      id: `responsibility:removed:${part.id}`,
      kind: "responsibility",
      sign: "-",
      label: part.name,
      title: `Responsibility removed: ${part.name}`,
      detail:
        part.does ||
        "Review where this responsibility moved and whether its consumers still need it.",
      basis: "comparison",
      severity: "review",
      part: part.id,
      connection: null,
      evidence: [],
    });
  }
  const unmapped = new Map<string, typeof index.graph.comparison.files>();
  for (const file of index.graph.comparison.files) {
    if (!compared.has(file.repo) || file.parts.length > 0 || file.path.startsWith(".archeion/"))
      continue;
    const id = `unmapped:${file.repo}|${file.path}`;
    unmapped.set(id, [...(unmapped.get(id) ?? []), file]);
  }
  for (const [id, files] of unmapped) {
    const file = files[0];
    if (!file) continue;
    const stages = [...new Set(files.map((item) => item.stage))].sort(compareText).join(", ");
    findings.push({
      id,
      kind: "unmapped",
      sign: "~",
      label: `${file.repo}:${file.path}`,
      title: `Unmapped change: ${file.path}`,
      detail: `${stages}. No declared responsibility covers this file; review its place in the map.`,
      basis: "comparison",
      severity: "review",
      part: null,
      connection: null,
      evidence: [
        {
          kind: "code",
          repo: file.repo,
          file: file.path,
          line: null,
          detail: files
            .map((item) => `${item.status} · ${item.stage}`)
            .sort(compareText)
            .join("; "),
        },
      ],
    });
  }
  const requestConnections = new Set<string>();
  for (const request of index.graph.requests) {
    if (request.resolution !== "unresolved" && request.resolution !== "ambiguous") continue;
    if (request.connection) requestConnections.add(request.connection);
    findings.push({
      id: `request:${request.id}`,
      kind: "request",
      sign: "?",
      label: `${request.method} ${request.path}`,
      title: `${request.resolution === "ambiguous" ? "Ambiguous" : "Unresolved"} request: ${request.method} ${request.path}`,
      detail: request.reason || "The available evidence does not establish a unique endpoint.",
      basis: "current",
      severity: "warning",
      part: request.from,
      connection: request.connection,
      request: request.id,
      evidence: [request.caller, ...request.routes.flatMap((route) => route.evidence)],
    });
  }
  // A new file repeating a request the code already makes can be a parallel implementation, so it
  // is a question for review. Only the same method and path count; nothing is inferred from names.
  const addedFiles = new Set(
    index.graph.comparison.files
      .filter((file) => file.status === "added")
      .map((file) => `${file.repo}|${file.path}`),
  );
  const sameCall = new Map<string, HttpRequest[]>();
  for (const request of index.graph.requests) {
    const label = `${request.method} ${request.path}`;
    sameCall.set(label, [...(sameCall.get(label) ?? []), request]);
  }
  for (const [label, calls] of sameCall) {
    const fileOf = (call: HttpRequest) => `${call.caller.repo}|${call.caller.file}`;
    const fresh = calls.find((call) => addedFiles.has(fileOf(call)));
    const count = new Set(calls.map(fileOf)).size;
    if (!fresh || count < 2 || !compared.has(fresh.caller.repo)) continue;
    findings.push({
      id: `repeat:${label}`,
      kind: "repeat",
      sign: "~",
      label,
      title: `Request repeated in a new file: ${label}`,
      detail: `${count} files now make this request. Check whether the new one could reuse the existing call.`,
      basis: "comparison",
      severity: "review",
      part: fresh.from,
      connection: null,
      evidence: calls
        .map((call) => call.caller)
        .sort((a, b) => compareText(`${a.repo}|${a.file}`, `${b.repo}|${b.file}`)),
    });
  }
  for (const connection of index.graph.connections) {
    if (connection.resolution !== "unknown" || requestConnections.has(connection.id)) continue;
    const from = index.parts.get(connection.from);
    const to = index.parts.get(connection.to);
    findings.push({
      id: `connection:${connection.id}`,
      kind: "connection",
      sign: "?",
      label: `${from?.name ?? connection.from} → ${to?.name ?? connection.to}`,
      title: `Unresolved connection: ${from?.name ?? connection.from} → ${to?.name ?? connection.to}`,
      detail: connection.reason || "The available evidence does not establish this connection.",
      basis: "current",
      severity: "warning",
      part: from?.id ?? null,
      connection: connection.id,
      evidence: connection.evidence,
    });
  }
  for (const diagnostic of index.graph.diagnostics) {
    if (diagnostic.severity !== "error") continue;
    findings.push({
      id: `diagnostic:${diagnostic.repo}|${diagnostic.file}|${diagnostic.line}|${diagnostic.code}|${diagnostic.message}`,
      kind: "diagnostic",
      sign: "!",
      label: diagnostic.message,
      title: "Architecture check failed",
      detail: diagnostic.message,
      basis: "current",
      severity: "error",
      part: diagnostic.part && index.parts.has(diagnostic.part) ? diagnostic.part : null,
      connection: null,
      evidence:
        diagnostic.repo && diagnostic.file
          ? [
              {
                kind: diagnostic.file.startsWith(".archeion/") ? "knowledge" : "code",
                repo: diagnostic.repo,
                file: diagnostic.file,
                line: diagnostic.line,
                detail: diagnostic.code,
              },
            ]
          : [],
    });
  }
  const priority = (finding: ReviewFinding) =>
    finding.severity === "error" ? 0 : finding.basis === "comparison" ? 1 : 2;
  return findings.sort((a, b) => priority(a) - priority(b) || compareText(a.id, b.id));
}

export interface ReuseCandidate {
  part: Part;
  reasons: string[];
  connections: string[];
}

/** Related providers need explicit reuse guidance plus a declared relationship. */
export function reuseCandidates(index: GraphIndex, selected: string | null): ReuseCandidate[] {
  if (!selected || !index.parts.has(selected)) return [];
  const area = new Set([selected]);
  for (const id of area) {
    for (const child of index.children.get(id) ?? []) area.add(child.id);
  }
  const topics = new Set([...area].flatMap((id) => index.parts.get(id)?.topics ?? []));
  const candidates = new Map<string, ReuseCandidate>();
  for (const part of index.graph.parts) {
    if (part.id === selected || part.kind === "unknown" || !part.reuse.some((note) => note.trim()))
      continue;
    const shared = part.topics.filter((topic) => topics.has(topic)).sort(compareText);
    if (shared.length > 0)
      candidates.set(part.id, {
        part,
        reasons: shared.map((topic) => `Shared declared topic: ${topic}`),
        connections: [],
      });
  }
  for (const connection of index.graph.connections) {
    if (
      connection.resolution !== "resolved" ||
      !area.has(connection.from) ||
      connection.to === selected
    )
      continue;
    const part = index.parts.get(connection.to);
    if (!part || part.kind === "unknown" || !part.reuse.some((note) => note.trim())) continue;
    const candidate = candidates.get(part.id) ?? { part, reasons: [], connections: [] };
    candidate.connections.push(connection.id);
    candidate.reasons.push(
      `${index.parts.get(connection.from)?.name ?? connection.from} already ${connection.verb} this part`,
    );
    candidates.set(part.id, candidate);
  }
  return [...candidates.values()]
    .map((candidate) => ({
      ...candidate,
      reasons: [...new Set(candidate.reasons)].sort(
        (a, b) =>
          Number(a.startsWith("Shared")) - Number(b.startsWith("Shared")) || compareText(a, b),
      ),
      connections: [...new Set(candidate.connections)].sort(compareText),
    }))
    .sort(
      (a, b) =>
        Number(b.connections.length > 0) - Number(a.connections.length > 0) ||
        compareText(a.part.id, b.part.id),
    );
}
