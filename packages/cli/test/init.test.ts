import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import { initRepository } from "../src/init";
import { runBuild } from "../src/pipeline";

const scratch = mkdtempSync(path.join(tmpdir(), "archeion-init-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function write(repo: string, file: string, text = "export const order = 1;\n") {
  const target = path.join(repo, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, text);
}

it("initializes an expandable draft from real source folders and ignores excluded files", async () => {
  const repo = path.join(scratch, "Example #1");
  write(repo, "src/orders/queries/get.ts");
  write(repo, "src/web-ui/pages/main.tsx");
  write(repo, "src/web.ui/index.ts");
  write(repo, "src/ignored/secret.ts");
  write(repo, "tests/orders/spec.ts");
  write(repo, ".gitignore", "src/ignored/\n");
  execFileSync("git", ["init", "-q", repo]);

  await expect(initRepository(repo)).resolves.toMatchObject({ created: true });
  const { graph, errors } = await runBuild({ root: repo });
  expect(errors).toBe(0);
  const part = (name: string) => {
    const found = graph.parts.find((entry) => entry.name === name);
    if (!found) throw new Error(`Missing starter part ${name}`);
    return found;
  };
  const root = part("Example #1");
  const source = part("src");
  const orders = part("orders");
  const queries = part("queries");
  expect(root).toMatchObject({ parent: null, hasInside: true, provenance: "extracted" });
  expect(source).toMatchObject({ parent: root.id, hasInside: true });
  expect(orders).toMatchObject({ parent: source.id, hasInside: true });
  expect(queries).toMatchObject({ parent: orders.id, hasInside: false });
  expect(queries.code.map(({ glob }) => glob)).toEqual(["src/orders/queries/**"]);
  expect(graph.parts.map(({ name }) => name).sort()).toEqual([
    "Example #1",
    "orders",
    "pages",
    "queries",
    "src",
    "web-ui",
    "web.ui",
  ]);
});

it("preserves an existing map and makes output ignore rules idempotent", async () => {
  const repo = path.join(scratch, "reviewed");
  const review = "---\narcheion: 1\nid: reviewed\n---\nReviewed knowledge.\n";
  write(repo, ".archeion/system.md", review);
  write(repo, ".gitignore", "# Local output\n.archeion/viewer/");
  write(repo, "src/module/main.ts");

  const first = await initRepository(repo);
  expect(first.created).toBe(false);
  expect(readFileSync(first.file, "utf8")).toBe(review);
  const ignore = readFileSync(path.join(repo, ".gitignore"), "utf8");
  expect(ignore).toBe("# Local output\n.archeion/viewer/\n/.archeion/.generated/\n");
  expect(await initRepository(repo)).toEqual(first);
  expect(readFileSync(path.join(repo, ".gitignore"), "utf8")).toBe(ignore);
});

it("keeps an existing workspace manifest and does not add a starter system", async () => {
  const repo = path.join(scratch, "workspace");
  const manifest = "archeion: 1\nid: workspace\nname: Workspace\nrepos: []\n";
  write(repo, ".archeion/workspace.yaml", manifest);

  const result = await initRepository(repo);
  expect(result.created).toBe(false);
  expect(readFileSync(result.file, "utf8")).toBe(manifest);
  expect(existsSync(path.join(repo, ".archeion/system.md"))).toBe(false);
});

it("bounds the draft and keeps a flat project flat", async () => {
  const flat = path.join(scratch, "flat");
  write(flat, "index.ts");
  await initRepository(flat);
  const flatBuild = await runBuild({ root: flat });
  expect(flatBuild.errors).toBe(0);
  expect(flatBuild.graph.parts.map(({ id, hasInside }) => ({ id, hasInside }))).toEqual([
    { id: "flat", hasInside: false },
  ]);

  const wide = path.join(scratch, "wide");
  for (let i = 0; i < 20; i++) write(wide, `src/part-${i}/nested/main.ts`);
  await initRepository(wide);
  const wideBuild = await runBuild({ root: wide });
  expect(wideBuild.errors).toBe(0);
  expect(wideBuild.graph.parts).toHaveLength(14);
  expect(
    wideBuild.graph.parts
      .filter(({ name }) => name.startsWith("part-"))
      .every(({ hasInside }) => hasInside),
  ).toBe(true);
});

it("leaves room to drill down into each project in a mixed repository", async () => {
  const repo = path.join(scratch, "mixed");
  for (const folder of ["Configuration", "Endpoints", "Hosting", "Transport"]) {
    write(repo, `src/Example.Api/${folder}/Handler.cs`, "public class Handler {}\n");
  }
  for (const [project, folder] of [
    ["Core", "Policies"],
    ["Knowledge", "Contracts"],
    ["Runtime", "Agents"],
  ]) {
    write(repo, `src/Example.${project}/${folder}/Module.cs`, "public class Module {}\n");
  }
  write(repo, "src/Example.Web/src/modules/Assistant.tsx");
  write(repo, "tools/demo/main.ts");

  await initRepository(repo);
  const { graph, errors } = await runBuild({ root: repo });
  expect(errors).toBe(0);
  expect(graph.parts).toHaveLength(16);
  expect(
    graph.parts
      .filter(({ name, hasInside }) => name.startsWith("Example.") && hasInside)
      .map(({ name }) => name)
      .sort(),
  ).toEqual(["Example.Api", "Example.Core", "Example.Knowledge", "Example.Runtime", "Example.Web"]);
});
