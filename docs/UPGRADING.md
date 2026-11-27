# Upgrading and rollback

Archeion 0.2.0 is a local preview. Upgrade the separately installed tool once for
the whole workspace; the frontend and backend do not need application dependency
changes. Keep their existing `.archeion/` knowledge and the parent workspace
manifest. Do not run `init` again or renumber responsibilities.

## From 0.1.0 to 0.2.0

The tool version changes; knowledge, workspace, graph, and trail formats remain
version 1. The new viewer accepts older graphs without request records, treating
them as having no extracted requests. Rebuild to obtain the current evidence and
features. New artifacts can contain fields an old viewer rejects, so keep the
old artifact pair for rollback rather than mixing versions.

1. Record the installed version, launcher, source Git state, and any warnings.
   Preserve copies of the current `graph.json` and `build-info.json` together.
   Keep exported investigations and local tool configuration as well.
2. Build and pack the new tool in its source checkout:

   ```sh
   npm ci
   npm run build
   npm pack --workspace archeion
   ```

3. Install beside the existing tool, using an absolute tarball path:

   ```sh
   npm install --prefix path/to/tools/cli-0.2.0 path/to/archeion-0.2.0.tgz --no-audit --no-fund
   node path/to/tools/cli-0.2.0/node_modules/archeion/dist/cli.js --version
   ```

4. Run `check`, then build to a separate local candidate directory. These commands
   do not build the application or rewrite its knowledge:

   ```sh
   node path/to/tools/cli-0.2.0/node_modules/archeion/dist/cli.js check -C path/to/workspace
   node path/to/tools/cli-0.2.0/node_modules/archeion/dist/cli.js build -C path/to/workspace --out path/to/candidate
   node path/to/tools/cli-0.2.0/node_modules/archeion/dist/cli.js view -C path/to/workspace --out path/to/candidate --no-build --no-open --port 4176
   ```

5. Compare responsibilities, connections, and diagnostics with the
   old graph. Inspect sources and coverage, then explore the candidate viewer.
   Changes in extraction can change derived records; review them rather than
   demanding byte-identical output between tool versions. Preserve authored IDs.
6. After validation, point the local launcher at the new installation and rebuild
   the workspace's normal generated directory. Keep the old installation and
   backup until the upgrade is accepted. Reuse the same loopback origin if you
   want the browser's existing local investigations and preferences available.

For multiple repositories, run these steps against the parent workspace once.
Do not commit tarballs, installations, generated graphs, backups, or local paths
into either application repository. Updating the tool does not accept the
architecture or its knowledge as reviewed.

## Roll back

Stop the new viewer, restore the previous launcher, and restore both old artifact
files together. Alternatively rebuild with the old installed CLI before viewing.
Application source and authored knowledge need no rollback when the upgrade only
changes the separate tool and generated artifacts. Keep any investigations created
with the newer version exported before changing tools.

## Coverage stays explicit

An upgrade does not make an unsupported language or client wrapper discoverable.
In particular, Java/Maven extraction is still unavailable in 0.2.0. Use reviewed
knowledge for those paths; unsupported calls remain unknown.
Request evidence describes supported call sites and route matches. Live traffic
and endpoint-specific database access require runtime evidence. See
[extraction coverage](EXTRACTION-COVERAGE.md).

Rebuild generated artifacts after updating the tool. The viewer is served from the
tool checkout and generated files in the target repo stay local.
