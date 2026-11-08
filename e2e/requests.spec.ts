import { createHash } from "node:crypto";
import type { Graph } from "@archeion/core/contracts";
import { expect, type Page, test } from "@playwright/test";
import { PORTS } from "./global-setup.ts";

async function requests(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: /Tracer/ }).click();
  const modes = page.getByRole("group", { name: "Trace view", exact: true });
  await expect(modes.getByRole("button", { name: "Requests", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("region", { name: "Request connections", exact: true }),
  ).toBeVisible();
  return page.getByRole("group", { name: "Client calls", exact: true });
}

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

test("a frontend request reveals its backend endpoint and paired source evidence", async ({
  page,
}) => {
  const tracer = await requests(page);
  await tracer.getByRole("button", { name: /POST \/api\/orders/ }).click();
  const detail = page.getByRole("region", { name: "Request", exact: true });
  await expect(detail.getByText("Matched endpoint", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: "Serving endpoints", exact: true })
      .getByRole("button", { name: /POST \/orders/ }),
  ).toBeVisible();
  const sources = detail.locator("details").filter({ hasText: "Sources & evidence" });
  await sources.locator("summary").click();
  await expect(sources.getByText("shop-web:src/checkout/CheckoutPage.tsx:7")).toBeVisible();
  await expect(sources.getByText("backend:src/Fixture.Backend/Program.cs:4")).toBeVisible();
  await expect(detail.getByText(/gift-cards/)).toHaveCount(0);
});

test("the visual lanes expose endpoints and curved connections, then return to architecture", async ({
  page,
}) => {
  const calls = await requests(page);
  const request = calls.getByRole("button", { name: /POST \/api\/orders/ });
  await request.click();
  const view = page.getByRole("region", { name: "Request connections", exact: true });
  const endpoints = view.getByRole("group", { name: "Serving endpoints", exact: true });
  await expect(endpoints.getByRole("button", { name: /POST \/orders/ })).toBeVisible();
  const curve = view.getByRole("button", { name: /Trace POST \/api\/orders/ });
  await expect(curve).toHaveAttribute("data-lit", "true");
  await expect(curve.locator("path").first()).toHaveAttribute("d", /C/);
  await curve.press("Space");
  const detail = view.getByRole("region", { name: "Request", exact: true });
  const replay = detail.getByRole("button", { name: "Replay request", exact: true });
  await expect(replay).toBeVisible();
  await expect(detail.getByRole("button", { name: "Pause request", exact: true })).toHaveCount(0);
  const detailBounds = await detail.boundingBox();
  const replayBounds = await replay.boundingBox();
  if (!detailBounds || !replayBounds) throw new Error("Request controls have no visible bounds.");
  expect(replayBounds.y + replayBounds.height).toBeLessThanOrEqual(
    detailBounds.y + detailBounds.height,
  );
  const ownerHeight = await request.getByText("Checkout", { exact: true }).evaluate((element) => ({
    actual: element.getBoundingClientRect().height,
    line: Number.parseFloat(getComputedStyle(element).lineHeight),
  }));
  expect(ownerHeight.actual).toBeGreaterThanOrEqual(ownerHeight.line - 1);
  await expect(page.getByRole("complementary", { name: "Details", exact: true })).toHaveCount(0);
  await view.getByRole("button", { name: "Architecture", exact: true }).click();
  await expect(view).toHaveCount(0);
  const open = page
    .getByRole("group", { name: "Trace view", exact: true })
    .getByRole("button", { name: "Requests", exact: true });
  await expect(open).toBeFocused();
  await open.click();
  await expect(view.getByRole("region", { name: "Request", exact: true })).toBeVisible();
  await view.getByRole("button", { name: "Clear selected request", exact: true }).click();
  await expect(view.getByRole("region", { name: "Request", exact: true })).toHaveCount(0);
});

test("narrow screens retain both visual lanes and explicit playback", async ({ page }) => {
  const calls = await requests(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await calls.getByRole("button", { name: /POST \/api\/orders/ }).click();
  const detail = page.getByRole("region", { name: "Request", exact: true });
  const selected = calls.getByRole("button", { name: /POST \/api\/orders/ });
  await expect
    .poll(() =>
      selected.getByText("Checkout", { exact: true }).evaluate((element) => {
        let viewport = element.parentElement;
        while (viewport && getComputedStyle(viewport).overflowY !== "auto")
          viewport = viewport.parentElement;
        if (!viewport) return false;
        const label = element.getBoundingClientRect();
        const bounds = viewport.getBoundingClientRect();
        return label.top >= bounds.top && label.bottom <= bounds.bottom;
      }),
    )
    .toBe(true);
  await expect(page.getByRole("heading", { name: "Client calls", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Serving endpoints", exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
  const replay = detail.getByRole("button", { name: "Replay request", exact: true });
  await replay.click();
  const pause = detail.getByRole("button", { name: "Pause request", exact: true });
  await expect(pause).toBeFocused();
  await page.keyboard.press("Space");
  await expect(replay).toBeFocused();
});

test("an unresolved request keeps its reason and cannot play a confirmed path", async ({
  page,
}) => {
  const tracer = await requests(page);
  await tracer.getByRole("button", { name: /POST \/api\/gift-cards/ }).click();
  const detail = page.getByRole("region", { name: "Request", exact: true });
  await expect(detail.getByText("Unresolved", { exact: true })).toBeVisible();
  await expect(detail.getByText(/No supported route/)).toBeVisible();
  await expect(detail.getByRole("button", { name: "Replay request" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Flow playback" })).toHaveCount(0);
});

test("a known target is distinguished from a verified endpoint", async ({ page }) => {
  const tracer = await requests(page);
  await tracer.getByRole("button", { name: /POST \/charges/ }).click();
  const detail = page.getByRole("region", { name: "Request", exact: true });
  await expect(detail.getByText("Endpoint unverified", { exact: true })).toBeVisible();
  await expect(detail.getByText(/no supported routes were found/)).toBeVisible();
  await expect(detail.getByRole("button", { name: "Replay request" })).toHaveCount(0);
});

test("replaying a selected request returns to Tracer from another eye", async ({ page }) => {
  const tracer = await requests(page);
  await tracer.getByRole("button", { name: /POST \/api\/orders/ }).click();
  await page.getByRole("button", { name: /Radar/ }).click();
  await page
    .getByRole("region", { name: "Request", exact: true })
    .getByRole("button", { name: "Replay request", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Request connections", exact: true }),
  ).toBeVisible();
});

test("ambiguous candidates remain inspectable without a confirmed animation", async ({ page }) => {
  const response = await page.request.get(`http://127.0.0.1:${PORTS.platform}/data/graph.json`);
  const graph: Graph = await response.json();
  const request = graph.requests.find((item) => item.path === "/api/orders");
  if (!request?.routes[0]) throw new Error("The endpoint fixture was not extracted.");
  request.resolution = "ambiguous";
  request.reason = "Two modules expose this endpoint; inspect both candidates.";
  request.connection = null;
  request.routes.push({ ...request.routes[0], part: "invoices", evidence: [] });
  await serveGraph(page, graph);
  const tracer = await requests(page);
  await tracer.getByRole("button", { name: /POST \/api\/orders/ }).click();
  const detail = page.getByRole("region", { name: "Request", exact: true });
  await expect(detail.getByText("Ambiguous match", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: "Serving endpoints", exact: true })
      .getByRole("button", { name: /POST \/orders/ }),
  ).toHaveCount(2);
  await expect(detail.getByRole("button", { name: "Replay request" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Flow playback" })).toHaveCount(0);
});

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

test("Radar connects a dependency replacement to its manifest evidence", async ({ page }) => {
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: /Radar/ }).click();
  await page.getByRole("button", { name: /^Changes/ }).click();
  const review = page.getByRole("region", { name: "Architecture review", exact: true });
  const removed = review.locator("li").filter({
    has: page.getByText("styled-components", { exact: true }),
  });
  await removed.getByRole("button", { name: "Details: styled-components", exact: true }).click();
  await expect(removed.getByText("Compared change", { exact: true })).toBeVisible();
  await expect(removed.getByText("shop-web:package.json", { exact: true })).toBeVisible();
  await expect(review.getByText("@emotion/react", { exact: true })).toBeVisible();
});

test("Sonar reveals a selected module's existing reusable provider without typing", async ({
  page,
}) => {
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  const parts = page.getByRole("navigation", { name: "Parts", exact: true });
  await parts.getByRole("button", { name: "Orders service", exact: true }).click();
  await parts.getByRole("button", { name: "Invoices", exact: true }).click();
  await page.getByRole("button", { name: /Sonar/ }).click();
  const reuse = page.getByRole("region", { name: "Reuse in this area", exact: true });
  const provider = reuse.getByRole("button", { name: /Invoice PDF rendering/ });
  await expect(provider).toBeVisible();
  await expect(provider).toContainText(
    "Call InvoicePdfRenderer instead of adding another renderer",
  );
  await expect(reuse.getByText(/Invoices already uses this part/)).toBeVisible();
  await reuse.getByRole("button", { name: /Invoice PDF rendering/ }).click();
  await expect(page.getByRole("region", { name: "Inspector", exact: true })).toContainText(
    "Invoice PDF rendering",
  );
});

test("Radar brings existing reuse guidance into a new mapped responsibility's review", async ({
  page,
}) => {
  const response = await page.request.get(`http://127.0.0.1:${PORTS.platform}/data/graph.json`);
  const graph: Graph = await response.json();
  graph.comparison.parts = [
    { part: "invoices", status: "added", committed: false, local: true, agentTrailer: null },
  ];
  await serveGraph(page, graph);
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: /Radar/ }).click();
  await page.getByRole("button", { name: /^Changes/ }).click();
  const review = page.getByRole("region", { name: "Architecture review", exact: true });
  const finding = review.locator("li").filter({
    has: page.getByRole("button", { name: /New mapped responsibility: Invoices/ }),
  });
  const provider = finding.getByRole("button", { name: /Review reuse: Invoice PDF rendering/ });
  await expect(provider).toHaveAttribute(
    "title",
    /Call InvoicePdfRenderer instead of adding another renderer/,
  );
  await finding.getByRole("button", { name: "Details: Invoices", exact: true }).click();
  await expect(provider).toContainText("Invoices already uses this part");
  await expect(finding.getByText(/backend:.archeion\/parts\/orders-service.md/)).toBeVisible();
  await provider.click();
  await expect(page.getByRole("region", { name: "Inspector", exact: true })).toContainText(
    "Invoice PDF rendering",
  );
});

test("Radar states how much a part grew and flags a request repeated in a new file", async ({
  page,
}) => {
  const response = await page.request.get(`http://127.0.0.1:${PORTS.platform}/data/graph.json`);
  const graph: Graph = await response.json();
  const added = (file: string) => ({
    repo: "backend",
    path: `src/Fixture.Backend/Payments/${file}`,
    previousPath: null,
    status: "added" as const,
    stage: "committed" as const,
    parts: ["payments-client"],
  });
  graph.comparison.files.push(added("RefundConverter.cs"), added("PaymentGatewayV2Client.cs"));
  // Real comparisons hold one entry per part, and the fixture may already mark this one.
  if (!graph.comparison.parts.some((change) => change.part === "payments-client")) {
    graph.comparison.parts.push({
      part: "payments-client",
      status: "changed",
      committed: true,
      local: false,
      agentTrailer: null,
    });
  }
  const charge = graph.requests.find((request) => request.path === "/charges");
  if (!charge) throw new Error("The fixture has no charge request.");
  graph.requests.push({
    ...charge,
    id: "repeated-charge",
    caller: { ...charge.caller, file: "src/Fixture.Backend/Payments/PaymentGatewayV2Client.cs" },
  });
  await serveGraph(page, graph);
  await page.goto(`http://127.0.0.1:${PORTS.platform}/?debug&quality=0`);
  await page.getByRole("button", { name: /Radar/ }).click();
  await page.getByRole("button", { name: /^Changes/ }).click();
  const review = page.getByRole("region", { name: "Architecture review", exact: true });
  await expect(review.getByRole("button", { name: /^Payments client/ })).toContainText("+2 files");
  const repeated = review.locator("li").filter({
    has: page.getByRole("button", { name: "Request repeated in a new file: POST /charges" }),
  });
  await repeated.getByRole("button", { name: "Details: POST /charges", exact: true }).click();
  await expect(repeated.getByText(/PaymentGatewayV2Client\.cs/)).toBeVisible();
  await expect(repeated.getByText(/PaymentsClient\.cs/)).toBeVisible();
});

test("an older version-one graph without request records still opens with prepared flows", async ({
  page,
}) => {
  const response = await page.request.get(`http://127.0.0.1:${PORTS.platform}/data/graph.json`);
  const graph: Partial<Graph> = await response.json();
  delete graph.requests;
  delete graph.endpoints;
  await serveGraph(page, graph);
  await requests(page);
  await expect(
    page.getByRole("heading", { name: "No supported client calls", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Trace view", exact: true })
    .getByRole("button", { name: "Prepared flows", exact: true })
    .click();
  await expect(
    page
      .getByRole("region", { name: "Flow routes", exact: true })
      .getByRole("button", { name: /Customer places an order/ }),
  ).toBeVisible();
});

test("all endpoints includes uncalled routes and endpoint selection isolates callers", async ({
  page,
}) => {
  await requests(page);
  const right = page.getByRole("group", { name: "Serving endpoints", exact: true });
  const uncalled = right.getByRole("button", { name: /GET \/orders\/\{id\}/ });
  await expect(uncalled).toBeVisible();
  await uncalled.click();
  await expect(page.getByRole("region", { name: "Endpoint details", exact: true })).toContainText(
    "No calls matched in this snapshot",
  );
  await page
    .getByRole("group", { name: "Endpoint visibility" })
    .getByRole("button", { name: "Connected", exact: true })
    .click();
  await expect(uncalled).toHaveCount(0);
});
