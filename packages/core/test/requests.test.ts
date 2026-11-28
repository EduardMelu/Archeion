import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { buildGraph, sha256 } from "../src/build";
import { type LoadedParsers, loadParsers } from "../src/extract/syntax";
import type { SourceFile } from "../src/knowledge";

let parsers: LoadedParsers;

beforeAll(async () => {
  const grammar = (name: string) => readFileSync(new URL(`../grammars/${name}`, import.meta.url));
  const runtime = createRequire(import.meta.url).resolve("web-tree-sitter");
  parsers = await loadParsers(
    {
      csharp: grammar("tree-sitter-c_sharp.wasm"),
      typescript: grammar("tree-sitter-typescript.wasm"),
      tsx: grammar("tree-sitter-tsx.wasm"),
    },
    readFileSync(path.join(path.dirname(runtime), "web-tree-sitter.wasm")),
  );
});

const file = (filePath: string, content: string): SourceFile => ({
  path: filePath,
  content,
  hash: sha256(content),
});

const knowledge = (id: string, map: string) =>
  file(
    ".archeion/system.md",
    `---\narcheion: 1\nid: ${id}\n---\n# ${id}\n\n\`\`\`archeion\n${map}\n\`\`\`\n`,
  );

const frontend = `parts:
  web:
    kind: app
    code: ["src/**"]
    httpTargets: { "/api": api }
`;

const backend = `parts:
  api:
    kind: api
    code: ["src/**"]
`;

async function requestGraph(options: {
  calls: string;
  routes?: string;
  frontendMap?: string;
  backendMap?: string;
  backendFiles?: SourceFile[];
}) {
  return buildGraph({
    workspace: { id: "test", name: "Test" },
    parsers,
    repos: [
      {
        id: "frontend",
        git: null,
        files: [
          knowledge("frontend", options.frontendMap ?? frontend),
          file("src/client.ts", options.calls),
        ],
      },
      {
        id: "backend",
        git: null,
        files: [
          knowledge("backend", options.backendMap ?? backend),
          file("src/Program.cs", options.routes ?? ""),
          ...(options.backendFiles ?? []),
        ],
      },
    ],
  });
}

describe("draft parts", () => {
  it("keeps source-backed draft parts extracted until their declaration is reviewed", async () => {
    const draft = backend.replace("kind: api", "kind: api\n    draft: true");
    const routes = 'app.MapGet("/api/status", Status);';
    const generated = await requestGraph({ calls: "", routes, backendMap: draft });
    const reviewed = await requestGraph({ calls: "", routes });
    const draftPart = generated.parts.find((part) => part.id === "api");
    const reviewedPart = reviewed.parts.find((part) => part.id === "api");

    expect(generated.diagnostics.some((diagnostic) => diagnostic.severity === "error")).toBe(false);
    expect(draftPart?.provenance).toBe("extracted");
    expect(reviewedPart?.provenance).toBe("both");
    expect(draftPart?.evidence).toEqual(reviewedPart?.evidence);
  });
});

describe("HTTP requests in the generated graph", () => {
  it("catalogs supported endpoints even when no extracted request calls them", async () => {
    const graph = await requestGraph({
      calls: "",
      routes: 'app.MapGet("/api/status", Status);\napp.MapPost("/api/rebuild", Rebuild);',
    });
    expect(graph.requests).toEqual([]);
    expect(graph.endpoints).toHaveLength(2);
    expect(graph.endpoints).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: expect.any(String),
          method: "GET",
          path: "/api/status",
          owners: ["api"],
          evidence: [
            expect.objectContaining({
              kind: "code",
              repo: "backend",
              file: "src/Program.cs",
              line: 1,
            }),
          ],
        }),
        expect.objectContaining({
          id: expect.any(String),
          method: "POST",
          path: "/api/rebuild",
          owners: ["api"],
          evidence: [
            expect.objectContaining({
              kind: "code",
              repo: "backend",
              file: "src/Program.cs",
              line: 2,
            }),
          ],
        }),
      ]),
    );
  });

  it("retains each request and its paired route when one map edge combines endpoints", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");\nfetch("/api/version");',
      routes: 'app.MapGet("/api/status", Status);\napp.MapGet("/api/version", Version);',
    });
    expect(
      graph.connections.filter((item) => item.from === "web" && item.to === "api"),
    ).toHaveLength(1);
    expect(graph.requests).toHaveLength(2);
    const status = graph.requests.find((item) => item.path === "/api/status");
    expect(status).toMatchObject({
      from: "web",
      method: "GET",
      target: "api",
      resolution: "matched",
      reason: null,
      caller: { repo: "frontend", file: "src/client.ts", line: 1 },
      routes: [
        {
          part: "api",
          method: "GET",
          path: "/api/status",
          evidence: [{ repo: "backend", file: "src/Program.cs", line: 1 }],
        },
      ],
      connection: "web|calls|api",
    });
    const version = graph.requests.find((item) => item.path === "/api/version");
    expect(version?.caller.line).toBe(2);
    expect(version?.routes[0]?.evidence[0]?.line).toBe(2);
    expect(version?.id).not.toBe(status?.id);
  });

  it("keeps multiple endpoint candidates ambiguous instead of selecting the first handler", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");',
      backendMap: `parts:
  api:
    kind: api
  left:
    kind: module
    parent: api
    code: ["src/Left.cs"]
  right:
    kind: module
    parent: api
    code: ["src/Right.cs"]
`,
      backendFiles: [
        file("src/Left.cs", 'app.MapGet("/api/status", Status);'),
        file("src/Right.cs", 'app.MapGet("/api/status", OtherStatus);'),
      ],
    });
    expect(graph.requests[0]).toMatchObject({
      resolution: "ambiguous",
      target: "api",
      routes: [{ part: "left" }, { part: "right" }],
      connection: "web|calls|api",
    });
    expect(graph.requests[0]?.reason).toContain("2");
    expect(graph.connections.filter((item) => ["left", "right"].includes(item.to))).toEqual([]);
    expect(graph.connections.find((item) => item.id === "web|calls|api")?.resolution).toBe(
      "unknown",
    );
  });

  it("does not select one of equally deep owners of a backend route file", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");',
      routes: 'app.MapGet("/api/status", Status);',
      backendMap: `parts:
  api:
    kind: api
  left:
    kind: module
    parent: api
    code: ["src/Program.cs"]
  right:
    kind: module
    parent: api
    code: ["src/Program.cs"]
`,
    });
    expect(graph.requests[0]?.resolution).toBe("ambiguous");
    expect(graph.requests[0]?.routes.map((route) => route.part)).toEqual(["left", "right"]);
    expect(graph.endpoints).toEqual([
      expect.objectContaining({
        method: "GET",
        path: "/api/status",
        owners: ["left", "right"],
        evidence: [expect.objectContaining({ repo: "backend", file: "src/Program.cs" })],
      }),
    ]);
  });

  it("keeps an ambiguously owned caller visible without inventing its module", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");',
      routes: 'app.MapGet("/api/status", Status);',
      frontendMap: `${frontend}  other-web:
    kind: app
    code: ["src/**"]
    httpTargets: { "/api": api }
`,
    });
    expect(graph.requests[0]).toMatchObject({
      from: null,
      target: null,
      resolution: "ambiguous",
      connection: null,
      routes: [],
      caller: { repo: "frontend", file: "src/client.ts" },
    });
    expect(graph.requests[0]?.reason).toContain("other-web");
    expect(graph.requests[0]?.reason).toContain("web");
    expect(graph.connections).toEqual([]);
  });

  it("corroborates one endpoint from C# and OpenAPI rather than calling it ambiguous", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");',
      routes: 'app.MapGet("/api/status", Status);',
      backendMap: `${backend}    contract: api.yaml\n`,
      backendFiles: [
        file(
          "api.yaml",
          `openapi: 3.0.3
info: { title: Test, version: 1.0.0 }
paths:
  /api/status:
    get:
      responses:
        '200': { description: Ready }
`,
        ),
      ],
    });
    expect(graph.requests[0]).toMatchObject({ resolution: "matched", reason: null });
    expect(graph.requests[0]?.routes).toHaveLength(1);
    expect(graph.requests[0]?.routes[0]?.evidence.map((item) => item.kind)).toEqual(
      expect.arrayContaining(["code", "contract"]),
    );
    expect(graph.endpoints).toHaveLength(1);
    expect(graph.endpoints[0]).toMatchObject({
      method: "GET",
      path: "/api/status",
      owners: ["api"],
    });
    expect(graph.endpoints[0]?.evidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "code", repo: "backend", file: "src/Program.cs" }),
        expect.objectContaining({ kind: "contract", repo: "backend", file: "api.yaml" }),
      ]),
    );
  });

  it("retains unmapped endpoints without inventing an owner or merging unrelated repositories", async () => {
    const graph = await buildGraph({
      workspace: { id: "test", name: "Test" },
      parsers,
      repos: ["one", "two"].map((id) => ({
        id,
        git: null,
        files: [file("src/Program.cs", 'app.MapGet("/health", Health);')],
      })),
    });
    expect(graph.parts).toEqual([]);
    expect(graph.requests).toEqual([]);
    expect(graph.endpoints).toHaveLength(2);
    expect(new Set(graph.endpoints.map((endpoint) => endpoint.id)).size).toBe(2);
    expect(graph.endpoints).toEqual(
      expect.arrayContaining(
        ["one", "two"].map((repo) =>
          expect.objectContaining({
            method: "GET",
            path: "/health",
            owners: [],
            evidence: [expect.objectContaining({ repo, file: "src/Program.cs", line: 1 })],
          }),
        ),
      ),
    );
  });

  it("keeps an endpoint identity stable when its source line moves or a caller is added", async () => {
    const before = await requestGraph({ calls: "", routes: 'app.MapGet("/api/status", Status);' });
    const after = await requestGraph({
      calls: 'fetch("/api/status");',
      routes: '\n\napp.MapGet("/api/status", Status);',
    });
    expect(before.endpoints).toHaveLength(1);
    expect(after.endpoints[0]?.id).toBe(before.endpoints[0]?.id);
    expect(before.endpoints[0]?.evidence[0]?.line).toBe(1);
    expect(after.endpoints[0]?.evidence[0]?.line).toBe(3);
    expect(after.requests[0]?.resolution).toBe("matched");
  });

  it("distinguishes a known module with no supported routes from a matched endpoint", async () => {
    const graph = await requestGraph({ calls: 'fetch("/api/status");' });
    expect(graph.requests[0]).toMatchObject({
      from: "web",
      target: "api",
      resolution: "target-known",
      routes: [],
      connection: "web|calls|api",
    });
    expect(graph.requests[0]?.reason).toContain("unverified");
  });

  it("does not match a grouped route's local path as an unprefixed endpoint", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/health");',
      routes: `var admin = app.MapGroup("/admin");
admin.MapGet("/health", Health);
app.MapGroup("/private").MapGet("/health", Health);`,
    });
    expect(graph.requests[0]).toMatchObject({
      resolution: "target-known",
      routes: [],
    });
    expect(graph.coverage.find((row) => row.extractor === "csharp")?.unsupported).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ construct: "MapGet", line: 2 }),
        expect.objectContaining({ construct: "MapGet", line: 3 }),
      ]),
    );
  });

  it.each([
    [
      "controller prefix",
      "/api/health",
      '[Route(Prefix)] class StatusController { [HttpGet("health")] public string Health() => "ok"; }',
      "Route",
    ],
    [
      "method route",
      "/api",
      '[Route("api")] class StatusController { [HttpGet(Path)] public string Health() => "ok"; }',
      "HttpGet",
    ],
  ])("does not treat a dynamic %s as an empty route", async (_case, url, routes, construct) => {
    const graph = await requestGraph({ calls: `fetch("${url}");`, routes });
    expect(graph.requests[0]).toMatchObject({ resolution: "target-known", routes: [] });
    expect(graph.coverage.find((row) => row.extractor === "csharp")?.unsupported).toEqual(
      expect.arrayContaining([expect.objectContaining({ construct })]),
    );
  });

  it("still matches an argument-free HTTP attribute at a literal controller prefix", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api");',
      routes: '[Route("api")] class StatusController { [HttpGet] public string Health() => "ok"; }',
    });
    expect(graph.requests[0]).toMatchObject({
      resolution: "matched",
      routes: [{ method: "GET", path: "/api" }],
    });
  });

  it("preserves an unmapped caller as an unresolved request with source evidence", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");',
      routes: 'app.MapGet("/api/status", Status);',
      frontendMap: frontend.replace('code: ["src/**"]', 'code: ["other/**"]'),
    });
    expect(graph.requests[0]).toMatchObject({
      from: null,
      target: null,
      resolution: "unresolved",
      routes: [],
      connection: null,
      caller: { repo: "frontend", file: "src/client.ts", line: 1 },
    });
    expect(graph.requests[0]?.reason).toContain("architectural owner is unknown");
    expect(graph.connections).toEqual([]);
  });

  it("keeps a wrong-method request unresolved beside another matched request on the same edge", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");\nfetch("/api/status", { method: "POST" });',
      routes: 'app.MapGet("/api/status", Status);',
    });
    expect(graph.requests.find((item) => item.method === "GET")?.resolution).toBe("matched");
    expect(graph.requests.find((item) => item.method === "POST")).toMatchObject({
      resolution: "unresolved",
      routes: [],
      target: "api",
    });
    expect(graph.requests.find((item) => item.method === "POST")?.reason).toContain(
      "POST /api/status",
    );
  });

  it("keeps missing target context unresolved without guessing from a matching route", async () => {
    const graph = await requestGraph({
      calls: 'fetch("/api/status");',
      routes: 'app.MapGet("/api/status", Status);',
      frontendMap: frontend.replace('    httpTargets: { "/api": api }\n', ""),
    });
    expect(graph.requests[0]).toMatchObject({
      from: "web",
      target: null,
      resolution: "unresolved",
      routes: [],
    });
    expect(graph.requests[0]?.reason).toContain("httpTargets");
  });

  it("preserves identical calls on one line as distinct deterministic call sites", async () => {
    const input = {
      calls: 'fetch("/api/status"); fetch("/api/status");',
      routes: 'app.MapGet("/api/status", Status);',
    };
    const first = await requestGraph(input);
    const second = await requestGraph(input);
    expect(first.requests).toHaveLength(2);
    expect(new Set(first.requests.map((item) => item.id)).size).toBe(2);
    expect(first.requests).toEqual(second.requests);
  });
});
