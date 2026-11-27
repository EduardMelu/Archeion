import { createHash } from "node:crypto";
import type { Graph } from "@archeion/core/contracts";
import { expect, type Page, test } from "@playwright/test";
import { PORTS } from "./global-setup.ts";

async function serveGraph(page: Page, graph: unknown) {
  const body = JSON.stringify(graph);
  await page.route("**/data/graph.json", (route) =>
    route.fulfill({ contentType: "application/json", body }),
  );
  await page.route("**/data/build-info.json", async (route) => {
    const original = await route.fetch();
    await route.fulfill({
      response: original,
      json: {
        ...(await original.json()),
        graphDigest: createHash("sha256").update(body).digest("hex"),
      },
    });
  });
}

test("the map opens alone, and hovering a part traces it and names its purpose", async ({
  page,
}) => {
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.waitForFunction(() => window.__archeion?.screenOf("orders-service") != null);
  await page.waitForFunction(() => !window.__archeion.moving());
  await expect(page.getByRole("complementary")).toHaveCount(0);
  // An open panel frames the map beside it, so it never hides what it lists.
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  const panel = await page.getByRole("navigation", { name: "Parts", exact: true }).boundingBox();
  if (!panel) throw new Error("The parts panel has no bounds.");
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForFunction(() => !window.__archeion.moving());
  const leftEdge = await page.evaluate(() => {
    const { layouts } = window.__archeion.store.getState() as unknown as {
      layouts: Record<string, { nodes: Record<string, unknown> }>;
    };
    const ids = Object.keys(layouts["(root)"]?.nodes ?? {});
    return Math.min(
      ...ids.map((id) => {
        const at = window.__archeion.screenOf(id);
        return at ? at.x - at.w / 2 : Number.POSITIVE_INFINITY;
      }),
    );
  });
  expect(leftEdge).toBeGreaterThan(panel.x + panel.width);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForFunction(() => !window.__archeion.moving());
  const hovered = () =>
    page.evaluate(
      () => (window.__archeion.store.getState() as unknown as { hovered: string | null }).hovered,
    );
  const at = await page.evaluate(() => window.__archeion.screenOf("orders-service"));
  if (!at) throw new Error("Orders service is not on the map.");
  await page.mouse.move(at.x, at.y);
  await expect.poll(hovered).toBe("orders-service");
  const purpose = page.getByRole("main").getByText(/Accepts and prices orders/);
  await expect(purpose).toBeVisible();
  await page.mouse.move(2, 2);
  await expect.poll(hovered).toBeNull();
  await expect(purpose).toHaveCount(0);

  // A repository can be asked about without hover, and the answer stays until released.
  const repository = page
    .getByRole("group", { name: "Repositories", exact: true })
    .getByRole("button", { name: "Test backend", exact: true });
  const hoveredRepo = () =>
    page.evaluate(
      () =>
        (window.__archeion.store.getState() as unknown as { hoveredRepo: string | null })
          .hoveredRepo,
    );
  await repository.click();
  await page.mouse.move(2, 2);
  await expect.poll(hoveredRepo).toBe("backend");
  await repository.click();
  await page.mouse.move(2, 2);
  await expect.poll(hoveredRepo).toBeNull();
});

test("Atlas starts with the full map and visible summaries of changes inside", async ({ page }) => {
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  const parts = page.getByRole("navigation", { name: "Parts", exact: true });
  await expect(parts.getByRole("button", { name: "Orders service", exact: true })).toContainText(
    "changed",
  );
  await expect(parts.getByRole("button", { name: "Storefront", exact: true })).toBeVisible();
  await expect(parts.getByRole("button", { name: "Order bus", exact: true })).toBeVisible();
});

test("opening a module puts its purpose, interface, logic, and source in reach", async ({
  page,
}) => {
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  const parts = page.getByRole("navigation", { name: "Parts", exact: true });
  await parts.getByRole("button", { name: "Orders service", exact: true }).press("Enter");
  await parts.getByRole("button", { name: "Payments client", exact: true }).press("Enter");
  const inspector = page.getByRole("region", { name: "Inspector" });
  await expect(inspector.getByRole("heading", { name: "Payments client" })).toBeVisible();
  await expect(inspector.getByText("Charges cards through the payment gateway")).toBeVisible();
  await expect(inspector.getByRole("heading", { name: "Interface", exact: true })).toBeVisible();
  await expect(
    inspector.getByText("Charge(payment) submits a payment to the gateway."),
  ).toBeVisible();
  await expect(
    inspector.getByRole("heading", { name: "Logic & rules", exact: true }),
  ).toBeVisible();
  await expect(inspector.getByText("Send charges through POST /charges.")).toBeVisible();
  await inspector.getByText(/Sources & evidence/).press("Enter");
  await expect(
    inspector.getByText(/backend:src\/Fixture\.Backend\/Payments\/PaymentsClient\.cs/).first(),
  ).toBeVisible();
  await expect(
    inspector.getByText("backend:src/Fixture.Backend/Payments/**", { exact: true }),
  ).toBeVisible();
});

test("the inspector shows an exact source path once and keeps its reviewed note", async ({
  page,
}) => {
  await page.goto(`http://127.0.0.1:${PORTS.self}/?debug&quality=0`);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  const parts = page.getByRole("navigation", { name: "Parts", exact: true });
  await parts.getByRole("button", { name: "Core", exact: true }).press("Enter");
  await parts.getByRole("button", { name: "Comparison", exact: true }).press("Enter");
  const inspector = page.getByRole("region", { name: "Inspector" });
  await inspector.locator("summary").filter({ hasText: "Sources & evidence" }).press("Enter");
  await expect(
    inspector.getByText("archeion:packages/core/src/compare.ts", { exact: true }),
  ).toHaveCount(1, { timeout: 1500 });
  await expect(inspector.getByText("Reviewed note", { exact: true })).toBeVisible();
});

test("an older graph opens in Atlas and restores a legacy saved view", async ({ page }) => {
  const response = await page.request.get(`http://127.0.0.1:${PORTS.platform}/data/graph.json`);
  const graph: Partial<Graph> = await response.json();
  delete graph.requests;
  delete graph.endpoints;
  for (const part of graph.parts ?? []) delete part.interface;
  const legacyStep = {
    eye: "legacy",
    scope: "orders-service",
    selected: "payments-client",
    flow: null,
    flowStep: null,
    query: "payment",
    note: "Payment integration",
    targets: [],
  };
  graph.trails = [
    {
      version: 1,
      id: "legacy-view",
      title: "Legacy view",
      question: "",
      finding: null,
      author: null,
      snapshot: { graphDigest: null, repos: [] },
      steps: [legacyStep],
    },
  ];
  await serveGraph(page, graph);
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await expect(page.getByRole("main", { name: "Architecture map" })).toBeVisible();
  await page.getByLabel("More options", { exact: true }).click();
  await page.getByRole("button", { name: "Saved investigations", exact: true }).click();
  await page.getByRole("button", { name: /Legacy view/ }).click();
  await page.getByRole("button", { name: /Payments client.*Payment integration/ }).click();
  await expect(page.getByRole("navigation", { name: "Location on the map" })).toContainText(
    "Orders service",
  );
  await expect(
    page.getByRole("region", { name: "Inspector" }).getByRole("heading", {
      name: "Payments client",
    }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Interface", exact: true })).toHaveCount(0);
  await expect(page.locator("header").getByText("Atlas", { exact: true })).toBeVisible();
});
