import { existsSync } from "node:fs";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { BUDGETS, KNOWLEDGE_DIR, sha256 } from "@archeion/core";
import { stringify } from "yaml";
import { GENERATED_DIR, LOCAL_VIEWER_DIR, listFiles } from "./pipeline";

const sourceFile = /\.(?:[cm]?[jt]sx?|cs(?:proj)?|go|java|kt|php|py|rb|rs|svelte|swift|vue)$/i;
// Literal folder names keep each generated code glob scoped to the folder that supplied it.
const folderName = /^[\p{L}\p{N}_][\p{L}\p{N}_. -]*$/u;
const omittedFolders = new Set([
  "bin",
  "build",
  "coverage",
  "dist",
  "docs",
  "examples",
  "fixtures",
  "node_modules",
  "obj",
  "out",
  "test",
  "tests",
  "__tests__",
  "vendor",
]);
const folderDepth = 4;
const childrenPerFolder = 6;
const starterParts = 16;

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function starterMap(root: string): Promise<string> {
  const name =
    path
      .basename(root)
      .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ")
      .trim() || "Project";
  const id = slug(name) || "project";
  const folders = new Set<string>();
  for (const file of await listFiles(root)) {
    if (!sourceFile.test(file)) continue;
    const segments = file.split("/").slice(0, -1);
    if (
      segments.some(
        (segment) => !folderName.test(segment) || omittedFolders.has(segment.toLowerCase()),
      )
    )
      continue;
    if (!existsSync(path.join(root, file))) continue;
    for (let depth = 1; depth <= Math.min(segments.length, folderDepth); depth++) {
      folders.add(segments.slice(0, depth).join("/"));
    }
  }

  const folderIds = new Map([[".", id]]);
  const parts = new Map<string, object>([
    [
      id,
      {
        name,
        kind: "module",
        does: "Draft map grouped by source folder",
        draft: true,
        code: ["**"],
      },
    ],
  ]);
  const counts = new Map<string, number>();
  const candidates = [...folders].sort().map((folder) => {
    const parent = path.posix.dirname(folder);
    const rank = counts.get(parent) ?? 0;
    counts.set(parent, rank + 1);
    return { folder, parent, rank, depth: folder.split("/").length };
  });
  // Give each visible parent a child before taking a second child from any of them.
  candidates.sort((a, b) => a.depth - b.depth || a.rank - b.rank);
  for (const { folder, parent, rank } of candidates) {
    if (parts.size >= starterParts) break;
    const parentId = folderIds.get(parent);
    if (!parentId || rank >= childrenPerFolder) continue;
    const child = `${id}-${slug(folder) || "source"}-${sha256(folder).slice(0, 12)}`;
    folderIds.set(folder, child);
    parts.set(child, {
      parent: parentId,
      name: path.posix.basename(folder),
      kind: "module",
      does: "Source folder to review",
      draft: true,
      code: [`${folder}/**`],
    });
  }
  const entries = [...parts];
  const frontmatter = stringify({ archeion: 1, id, name }, { lineWidth: 0 });
  const blocks: string[] = [];
  for (let start = 0; start < entries.length; start += BUDGETS.partsPerMap) {
    const map = Object.fromEntries(entries.slice(start, start + BUDGETS.partsPerMap));
    blocks.push(`\`\`\`archeion\n${stringify({ parts: map }, { lineWidth: 0 })}\`\`\`\n`);
  }
  return `---\n${frontmatter}---\n# Starter map\n\nThis draft groups existing source by directory. Review its responsibilities, interfaces and relationships before sharing it. Remove each part's \`draft: true\` once reviewed.\n\n${blocks.join("\n")}`;
}

export async function initRepository(dir: string): Promise<{ file: string; created: boolean }> {
  const root = path.resolve(dir);
  const knowledge = path.join(root, KNOWLEDGE_DIR);
  const system = path.join(knowledge, "system.md");
  const workspace = path.join(knowledge, "workspace.yaml");
  const file = existsSync(workspace) ? workspace : system;
  let created = false;
  if (!existsSync(file)) {
    const content = await starterMap(root);
    await mkdir(knowledge, { recursive: true });
    try {
      await writeFile(system, content, { flag: "wx" });
      created = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }

  const ignoreFile = path.join(root, ".gitignore");
  const ignore = await readFile(ignoreFile, "utf8").catch(() => "");
  const rules = new Set(ignore.split(/\r?\n/).map((line) => line.trim()));
  const missing = [GENERATED_DIR, LOCAL_VIEWER_DIR]
    .filter((folder) => !rules.has(`${folder}/`) && !rules.has(`/${folder}/`))
    .map((folder) => `/${folder}/`);
  if (missing.length > 0) {
    await appendFile(
      ignoreFile,
      `${ignore && !ignore.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n`,
    );
  }
  return { file, created };
}
