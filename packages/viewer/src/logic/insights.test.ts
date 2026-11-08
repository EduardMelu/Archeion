import { describe, expect, it } from "vitest";
import { indexGraph } from "./graphIndex";
import { fileGrowth, reuseCandidates, reviewFindings } from "./insights";
import { link, part, testGraph } from "./testGraph";

const change = (
  path: string,
  status: "added" | "modified" | "deleted",
  parts: string[],
  stage: "committed" | "unstaged" = "committed",
) => ({ repo: "r", path, previousPath: null, status, stage, parts });

describe("the size of a change", () => {
  it("counts files added and removed for a part and everything containing it", () => {
    const graph = testGraph();
    graph.comparison.files = [
      change("src/deep/Schema.cs", "added", ["deep"]),
      change("src/deep/Converter.cs", "added", ["deep"]),
      change("src/deep/Old.cs", "deleted", ["deep"]),
      change("src/deep/Existing.cs", "modified", ["deep"]),
    ];
    const index = indexGraph(graph);
    const growth = fileGrowth(index);
    expect(growth.get("deep")).toEqual({ added: 2, removed: 1 });
    const parent = index.parts.get("deep")?.parent;
    if (!parent) throw new Error("The test part has no parent.");
    expect(growth.get(parent)).toEqual({ added: 2, removed: 1 });
  });

  it("counts a file once, whatever stages it appears in, and ignores knowledge files", () => {
    const graph = testGraph();
    graph.comparison.files = [
      change("src/deep/Schema.cs", "added", ["deep"]),
      change("src/deep/Schema.cs", "modified", ["deep"], "unstaged"),
      change(".archeion/parts/deep.md", "added", ["deep"]),
    ];
    expect(fileGrowth(indexGraph(graph)).get("deep")).toEqual({ added: 1, removed: 0 });
  });

  it("reports nothing for edits to existing files, so a small fix stays small", () => {
    const graph = testGraph();
    graph.comparison.files = [change("src/deep/Existing.cs", "modified", ["deep"])];
    expect(fileGrowth(indexGraph(graph)).has("deep")).toBe(false);
  });
});

describe("repeated requests", () => {
  const request = (id: string, file: string) => ({
    id,
    from: "page-a",
    method: "POST",
    path: "/charges",
    target: "api",
    resolution: "target-known" as const,
    reason: null,
    caller: { kind: "code" as const, repo: "r", file, line: 3, detail: "POST /charges" },
    routes: [],
    connection: null,
  });

  it("flags a new file making a request the code already makes, citing both", () => {
    const graph = testGraph();
    graph.requests = [request("old", "src/Client.cs"), request("new", "src/ClientV2.cs")];
    graph.comparison.files = [change("src/ClientV2.cs", "added", ["page-a"])];
    const finding = reviewFindings(indexGraph(graph)).find((item) => item.kind === "repeat");
    expect(finding).toMatchObject({ sign: "~", label: "POST /charges", part: "page-a" });
    expect(finding?.evidence.map((item) => item.file)).toEqual([
      "src/Client.cs",
      "src/ClientV2.cs",
    ]);
  });

  it("stays quiet when no new file is involved, or when only one file makes the call", () => {
    const graph = testGraph();
    graph.requests = [request("old", "src/Client.cs"), request("other", "src/Other.cs")];
    graph.comparison.files = [change("src/Client.cs", "modified", ["page-a"])];
    expect(reviewFindings(indexGraph(graph)).some((item) => item.kind === "repeat")).toBe(false);

    graph.requests = [request("new", "src/ClientV2.cs")];
    graph.comparison.files = [change("src/ClientV2.cs", "added", ["page-a"])];
    expect(reviewFindings(indexGraph(graph)).some((item) => item.kind === "repeat")).toBe(false);
  });
});

describe("architecture review findings", () => {
  it("keeps failed individual requests visible even when their shared map connection resolves", () => {
    const graph = testGraph();
    graph.requests = [
      {
        id: "failed-call",
        from: "page-a",
        method: "POST",
        path: "/api/missing",
        target: "api",
        resolution: "unresolved",
        reason: "No supported route matches this call.",
        caller: {
          kind: "code",
          repo: "r",
          file: "src/page.ts",
          line: 14,
          detail: "POST /api/missing",
        },
        routes: [],
        connection: "page-a|calls|handler",
      },
      {
        id: "ambiguous-call",
        from: "mailer",
        method: "GET",
        path: "/carrier",
        target: null,
        resolution: "ambiguous",
        reason: "Caller ownership is ambiguous.",
        caller: { kind: "code", repo: "r", file: "src/mailer.ts", line: 7, detail: "GET /carrier" },
        routes: [],
        connection: "mailer|calls|unknown:carrier",
      },
      {
        id: "known-target",
        from: "page-a",
        method: "POST",
        path: "/external",
        target: "api",
        resolution: "target-known",
        reason: "No supported routes were extracted.",
        caller: {
          kind: "code",
          repo: "r",
          file: "src/page.ts",
          line: 18,
          detail: "POST /external",
        },
        routes: [],
        connection: "page-a|calls|handler",
      },
    ];
    const findings = reviewFindings(indexGraph(graph));
    const requests = findings.filter((finding) => finding.kind === "request");
    expect(requests.map((finding) => finding.title)).toEqual([
      "Ambiguous request: GET /carrier",
      "Unresolved request: POST /api/missing",
    ]);
    expect(requests[1]).toMatchObject({
      request: "failed-call",
      basis: "current",
      detail: "No supported route matches this call.",
      evidence: [{ repo: "r", file: "src/page.ts", line: 14 }],
    });
    expect(findings.some((finding) => finding.kind === "connection")).toBe(false);
  });

  it("explains dependency replacements through their manifest and keeps unavailable repos out", () => {
    const graph = testGraph();
    graph.comparison.dependencies = [
      {
        repo: "r",
        manifest: "package.json",
        name: "old-ui",
        from: "1.0",
        to: null,
        local: false,
        parts: ["web"],
      },
      {
        repo: "r",
        manifest: "package.json",
        name: "new-ui",
        from: null,
        to: "2.0",
        local: true,
        parts: ["web"],
      },
      {
        repo: "missing",
        manifest: "package.json",
        name: "unverified",
        from: null,
        to: "1",
        local: false,
        parts: [],
      },
    ];
    const findings = reviewFindings(indexGraph(graph)).filter(
      (finding) => finding.kind === "dependency",
    );
    expect(findings.map((finding) => finding.title)).toEqual([
      "Dependency added: new-ui",
      "Dependency removed: old-ui",
    ]);
    expect(findings[0]).toMatchObject({
      basis: "comparison",
      part: "web",
      evidence: [
        {
          kind: "manifest",
          repo: "r",
          file: "package.json",
          detail: "new-ui: not present → 2.0",
          line: null,
        },
      ],
    });
    expect(findings[0]?.detail).toContain("local");
  });

  it("surfaces added and removed responsibilities and groups unmapped work without counting it twice", () => {
    const graph = testGraph();
    graph.comparison.parts.push({
      part: "legacy",
      status: "removed",
      committed: true,
      local: false,
      agentTrailer: null,
    });
    graph.comparison.removedParts = [
      {
        id: "legacy",
        name: "Legacy exporter",
        kind: "module",
        does: "Exports invoices",
        parent: "api",
        repo: "r",
      },
    ];
    graph.comparison.files = [
      {
        repo: "r",
        path: "src/new-helper.ts",
        previousPath: null,
        status: "added",
        stage: "staged",
        parts: [],
      },
      {
        repo: "r",
        path: "src/new-helper.ts",
        previousPath: null,
        status: "modified",
        stage: "unstaged",
        parts: [],
      },
      {
        repo: "r",
        path: ".archeion/system.md",
        previousPath: null,
        status: "modified",
        stage: "unstaged",
        parts: [],
      },
      {
        repo: "missing",
        path: "src/unknown.ts",
        previousPath: null,
        status: "added",
        stage: "untracked",
        parts: [],
      },
    ];
    const findings = reviewFindings(indexGraph(graph));
    expect(
      findings
        .filter((finding) => finding.kind === "responsibility")
        .map((finding) => finding.title),
    ).toEqual(["New mapped responsibility: Mailer", "Responsibility removed: Legacy exporter"]);
    const unmapped = findings.filter((finding) => finding.kind === "unmapped");
    expect(unmapped).toHaveLength(1);
    expect(unmapped[0]).toMatchObject({
      basis: "comparison",
      part: null,
      title: "Unmapped change: src/new-helper.ts",
    });
    expect(unmapped[0]?.detail).toContain("staged");
    expect(unmapped[0]?.detail).toContain("unstaged");
  });

  it("brings concrete reuse guidance into a new mapped responsibility's review", () => {
    const graph = testGraph({
      parts: [
        part("new-export", null, {
          name: "Invoice export",
          topics: ["documents"],
          evidence: [
            { kind: "knowledge", repo: "r", file: ".archeion/export.md", line: 8, detail: null },
          ],
        }),
        part("pdf", null, {
          name: "Shared PDF renderer",
          topics: ["documents"],
          reuse: ["Use this renderer for invoice PDFs"],
          repos: ["other-repo"],
        }),
        part("archive", null, {
          name: "Document archive",
          reuse: ["Archive generated documents here"],
        }),
      ],
      connections: [link("new-export", "archive", { verb: "uses" })],
    });
    graph.comparison.parts = [
      { part: "new-export", status: "added", committed: false, local: true, agentTrailer: null },
    ];
    const finding = reviewFindings(indexGraph(graph)).find(
      (item) => item.id === "responsibility:added:new-export",
    );
    expect(finding).toMatchObject({
      title: "New mapped responsibility: Invoice export",
      basis: "comparison",
      evidence: [{ kind: "knowledge", repo: "r", file: ".archeion/export.md", line: 8 }],
      reuse: [
        {
          part: { id: "archive", reuse: ["Archive generated documents here"] },
          reasons: ["Invoice export already uses this part"],
          connections: ["new-export|uses|archive"],
        },
        {
          part: { id: "pdf", repos: ["other-repo"], reuse: ["Use this renderer for invoice PDFs"] },
          reasons: ["Shared declared topic: documents"],
          connections: [],
        },
      ],
    });
  });

  it("does not suggest reuse from similar prose, missing guidance, or an unresolved relationship", () => {
    const graph = testGraph({
      parts: [
        part("new-export", null, { name: "Document renderer", topics: ["documents"] }),
        part("similar", null, {
          name: "Document renderer",
          does: "Render PDFs",
          reuse: ["Render PDFs here"],
        }),
        part("unguided", null, { topics: ["documents"] }),
        part("unresolved", null, { reuse: ["Connection needs review"] }),
      ],
      connections: [link("new-export", "unresolved", { resolution: "unknown" })],
    });
    graph.comparison.parts = [
      { part: "new-export", status: "added", committed: true, local: false, agentTrailer: null },
    ];
    const finding = reviewFindings(indexGraph(graph)).find(
      (item) => item.id === "responsibility:added:new-export",
    );
    expect(finding?.reuse).toEqual([]);
  });

  it("does not invent a new responsibility finding when reuse exists but comparison is unavailable", () => {
    const graph = testGraph();
    const provider = graph.parts.find((item) => item.id === "deep");
    const added = graph.parts.find((item) => item.id === "mailer");
    if (!provider || !added) throw new Error("Missing reuse fixture");
    provider.topics = ["shared-capability"];
    added.topics = ["shared-capability"];
    const comparison = graph.comparison.repos[0];
    if (!comparison) throw new Error("Missing comparison fixture");
    comparison.status = "unavailable";
    comparison.reason = "No baseline";
    comparison.baseline = null;
    const index = indexGraph(graph);
    expect(reuseCandidates(index, "mailer").map((candidate) => candidate.part.id)).toEqual([
      "deep",
    ]);
    expect(reviewFindings(index).some((finding) => finding.kind === "responsibility")).toBe(false);
  });

  it("keeps current evidence gaps separate from changes when a comparison is unavailable", () => {
    const graph = testGraph();
    graph.comparison.repos[0] = {
      repo: "r",
      status: "unavailable",
      reason: "No history",
      defaultBranch: null,
      defaultBranchSource: "none",
      onDefaultBranch: false,
      baseline: null,
    };
    graph.diagnostics = [
      {
        severity: "error",
        code: "invalid-reference",
        message: "The target is undeclared.",
        repo: "r",
        file: ".archeion/system.md",
        line: 12,
        part: "handler",
      },
    ];
    const findings = reviewFindings(indexGraph(graph));
    expect(findings.map((finding) => [finding.kind, finding.basis])).toEqual([
      ["diagnostic", "current"],
      ["connection", "current"],
    ]);
    expect(findings[0]).toMatchObject({
      severity: "error",
      part: "handler",
      evidence: [{ kind: "knowledge", repo: "r", file: ".archeion/system.md", line: 12 }],
    });
    expect(findings[1]).toMatchObject({
      title: "Unresolved connection: Mailer → carrier",
      connection: "mailer|calls|unknown:carrier",
      detail: "Not declared.",
    });
    graph.connections.reverse();
    expect(reviewFindings(indexGraph(graph))).toEqual(findings);
  });
});

describe("contextual reuse", () => {
  it("uses declared connections and exact shared topics, never similar names or prose", () => {
    const graph = testGraph({
      parts: [
        part("new-export", null, { topics: ["documents"] }),
        part("pdf", null, {
          name: "Document renderer",
          reuse: ["Render PDFs through this module"],
          topics: ["documents"],
          repos: ["other-repo"],
        }),
        part("archive", null, { reuse: ["Reuse the shared archive"], topics: ["documents"] }),
        part("similar-name", null, {
          name: "Documents export",
          does: "Render PDFs",
          reuse: ["Render documents here"],
        }),
        part("unresolved", null, { reuse: ["Connection still needs review"] }),
      ],
      connections: [
        link("new-export", "pdf", { verb: "uses", crossRepo: true }),
        link("new-export", "unresolved", { resolution: "unknown" }),
      ],
    });
    const candidates = reuseCandidates(indexGraph(graph), "new-export");
    expect(candidates.map((candidate) => candidate.part.id)).toEqual(["pdf", "archive"]);
    expect(candidates[0]).toMatchObject({
      connections: ["new-export|uses|pdf"],
      reasons: ["new-export already uses this part", "Shared declared topic: documents"],
    });
    expect(candidates[1]).toMatchObject({
      connections: [],
      reasons: ["Shared declared topic: documents"],
    });
    expect(reuseCandidates(indexGraph(graph), null)).toEqual([]);
    expect(reuseCandidates(indexGraph(graph), "not-present")).toEqual([]);
  });

  it("keeps the selected area's child connections and stable results without suggesting arbitrary siblings", () => {
    const graph = testGraph({
      parts: [
        part("area", null, { hasInside: true }),
        part("client", "area", { name: "Client" }),
        part("provider", null, { reuse: ["Use this shared client"] }),
        part("sibling", "area", { reuse: ["Unrelated reuse note"] }),
        part("empty", null, { reuse: [" "] }),
      ],
      connections: [
        link("client", "provider", { verb: "uses" }),
        link("client", "empty", { verb: "uses" }),
      ],
    });
    const candidates = reuseCandidates(indexGraph(graph), "area");
    expect(candidates.map((candidate) => candidate.part.id)).toEqual(["provider"]);
    expect(candidates[0]?.reasons).toEqual(["Client already uses this part"]);
    graph.parts.reverse();
    graph.connections.reverse();
    expect(reuseCandidates(indexGraph(graph), "area")).toEqual(candidates);
  });
});
