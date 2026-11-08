import type { HttpEndpoint, HttpRequest } from "@archeion/core/contracts";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { type GraphIndex, pathTo } from "../logic/graphIndex";
import { useStore } from "../store";
import { Close, Pause, Play } from "./icons";
import p from "./Panels.module.css";
import r from "./Requests.module.css";
import { EvidenceList, WarnMark } from "./shared";
import s from "./ui.module.css";

const STATUS: Record<HttpRequest["resolution"], string> = {
  matched: "Matched endpoint",
  "target-known": "Endpoint unverified",
  ambiguous: "Ambiguous match",
  unresolved: "Unresolved",
};

const nameOf = (index: GraphIndex, id: string | null) =>
  id ? (index.parts.get(id)?.name ?? id) : "Unmapped caller";

const pickerId = (id: string) => `archeion-request-${id}`;

function sourcesOf(request: HttpRequest) {
  return [
    ...new Map(
      [request.caller, ...request.routes.flatMap((route) => route.evidence)].map((source) => [
        JSON.stringify([source.repo, source.file, source.line, source.kind, source.detail]),
        source,
      ]),
    ).values(),
  ];
}

function relatedResources(index: GraphIndex, request: HttpRequest) {
  const endpoint = request.resolution === "matched" ? request.routes[0]?.part : request.target;
  const ancestors = new Set(endpoint ? pathTo(index, endpoint) : []);
  return index.graph.connections.filter((connection) => {
    if (!ancestors.has(connection.from)) return false;
    const part = index.parts.get(connection.to);
    return (
      part &&
      (part.resource !== null ||
        ["database", "cache", "queue", "storage", "secrets", "external"].includes(part.kind))
    );
  });
}

function replayRequest() {
  const state = useStore.getState();
  state.setEye("tracer");
  state.goToStep(0);
  state.setPlaying(true);
}

/** One switch in one place. Requests also returns from the map to the lanes. */
export function TraceModes() {
  const mode = useStore((state) => state.tracerMode);
  const { setTracerMode, setRequestView, toggleRail } = useStore.getState();
  return (
    <div className={p.chips} role="group" aria-label="Trace view">
      <button
        id="open-request-connections"
        type="button"
        className={p.chip}
        aria-pressed={mode === "requests"}
        onClick={() => {
          setTracerMode("requests");
          setRequestView("connections");
        }}
      >
        Requests
      </button>
      <button
        type="button"
        className={p.chip}
        aria-pressed={mode === "flows"}
        title="Press again to hide the list"
        onClick={() => (mode === "flows" ? toggleRail() : setTracerMode("flows"))}
      >
        Prepared flows
      </button>
    </div>
  );
}

function SourceDisclosure({ index, request }: { index: GraphIndex; request: HttpRequest }) {
  const resources = relatedResources(index, request);
  const sources = sourcesOf(request);
  return (
    <div className={r.disclosures}>
      <details className={r.sources}>
        <summary>
          <span>Sources &amp; evidence</span>
          <span className={r.sourceCount}>{sources.length}</span>
        </summary>
        <div className={r.evidenceBody}>
          <EvidenceList items={sources} />
        </div>
      </details>
      {resources.length ? (
        <details className={r.sources}>
          <summary>Related resources</summary>
          <div className={r.evidenceBody}>
            <p className={s.note}>
              Backend module dependencies, not proof of this request's execution.
            </p>
            <ul>
              {resources.map((connection) => (
                <li key={connection.id}>
                  <button
                    type="button"
                    className={s.row}
                    onClick={() => useStore.getState().open(connection.to)}
                  >
                    {nameOf(index, connection.to)}
                    <span className={s.rowMeta}>
                      {nameOf(index, connection.from)} {connection.verb}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ) : null}
    </div>
  );
}

interface EndpointRow {
  id: string;
  endpoint: HttpEndpoint | null;
  target: string | null;
  callers: string[];
}

const routeKey = (part: string, method: string, path: string) =>
  JSON.stringify([part, method, path]);

/** Keep the route catalog independent of the calls that happen to reach it. */
function connectionModel(index: GraphIndex) {
  const calls = [...index.graph.requests].sort(
    (a, b) =>
      a.caller.repo.localeCompare(b.caller.repo) ||
      nameOf(index, a.from).localeCompare(nameOf(index, b.from)) ||
      a.path.localeCompare(b.path) ||
      a.method.localeCompare(b.method) ||
      a.id.localeCompare(b.id),
  );
  const endpoints = [...index.graph.endpoints];
  // Old version-one artifacts retain their known candidates without a full catalog.
  for (const request of calls) {
    for (const route of request.routes) {
      if (
        !endpoints.some(
          (endpoint) =>
            endpoint.method === route.method &&
            endpoint.path === route.path &&
            endpoint.owners.includes(route.part),
        )
      ) {
        endpoints.push({
          id: `candidate:${routeKey(route.part, route.method, route.path)}`,
          method: route.method,
          path: route.path,
          owners: [route.part],
          evidence: route.evidence,
        });
      }
    }
  }
  const rows: EndpointRow[] = endpoints.map((endpoint) => ({
    id: endpoint.id,
    endpoint,
    target: null,
    callers: [],
  }));
  const edges: { id: string; call: string; endpoint: string; confirmed: boolean }[] = [];
  for (const request of calls) {
    const targets = rows.filter(
      (row) =>
        row.endpoint &&
        request.routes.some(
          (route) =>
            row.endpoint?.method === route.method &&
            row.endpoint.path === route.path &&
            row.endpoint.owners.includes(route.part),
        ),
    );
    if (!targets.length) {
      const id = `unverified:${request.target ?? request.id}`;
      let row = rows.find((item) => item.id === id);
      if (!row) {
        row = { id, endpoint: null, target: request.target, callers: [] };
        rows.push(row);
      }
      targets.push(row);
    }
    for (const row of targets) {
      row.callers.push(request.id);
      edges.push({
        id: `${request.id}:${row.id}`,
        call: request.id,
        endpoint: row.id,
        confirmed: request.resolution === "matched" && row.endpoint?.owners.length === 1,
      });
    }
  }
  rows.sort(
    (a, b) =>
      Number(b.callers.length > 0) - Number(a.callers.length > 0) ||
      (a.endpoint?.evidence[0]?.repo ?? "").localeCompare(b.endpoint?.evidence[0]?.repo ?? "") ||
      (a.endpoint?.path ?? nameOf(index, a.target)).localeCompare(
        b.endpoint?.path ?? nameOf(index, b.target),
      ) ||
      a.id.localeCompare(b.id),
  );
  return { calls, rows, edges, catalogCount: endpoints.length };
}

/** Two endpoint lanes and their actual relationships are the primary Tracer surface. */
export function RequestFocus() {
  const index = useStore((state) => state.index);
  const requestId = useStore((state) => state.requestId);
  const playing = useStore((state) => state.playing);
  const traceRun = useStore((state) => state.traceRun);
  const [endpointId, setEndpointId] = useState<string | null>(null);
  const [hover, setHover] = useState<{ call?: string; endpoint?: string } | null>(null);
  const [connectedOnly, setConnectedOnly] = useState(false);
  const [rowHeight, setRowHeight] = useState(() =>
    window.matchMedia("(max-width: 600px)").matches ? 128 : 68,
  );
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const viewport = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLElement>(null);
  const model = useMemo(() => (index ? connectionModel(index) : null), [index]);
  const request = index?.graph.requests.find((item) => item.id === requestId);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 600px)");
    const changed = () => setRowHeight(query.matches ? 128 : 68);
    query.addEventListener("change", changed);
    return () => query.removeEventListener("change", changed);
  }, []);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setReducedMotion(query.matches);
    query.addEventListener("change", changed);
    return () => query.removeEventListener("change", changed);
  }, []);
  useEffect(() => {
    if (!requestId || !model || !viewport.current) return;
    const position = model.calls.findIndex((call) => call.id === requestId);
    if (position < 0) return;
    const element = viewport.current;
    const align = () =>
      element.scrollTo({
        top: Math.max(0, 24 + position * rowHeight - element.clientHeight / 2 + rowHeight / 2),
        behavior: "auto",
      });
    align();
    const observer = new ResizeObserver(align);
    observer.observe(element);
    return () => observer.disconnect();
  }, [requestId, model, rowHeight]);
  useEffect(() => {
    if (requestId) setEndpointId(null);
  }, [requestId]);
  useEffect(() => {
    if (window.matchMedia("(max-width: 900px)").matches)
      workspace.current?.scrollIntoView({ block: "center", behavior: "auto" });
  }, []);
  if (!index || !model) return null;

  const rows = connectedOnly ? model.rows.filter((row) => row.callers.length) : model.rows;
  const selectedEndpoint = rows.find((row) => row.id === endpointId);
  const focus =
    hover ?? (endpointId ? { endpoint: endpointId } : request ? { call: request.id } : null);
  const height = Math.max(3, model.calls.length, rows.length) * rowHeight + 32;
  const callY = new Map(
    model.calls.map((call, i) => [call.id, 24 + i * rowHeight + rowHeight / 2]),
  );
  const endpointY = new Map(rows.map((row, i) => [row.id, 24 + i * rowHeight + rowHeight / 2]));
  const isLit = (edge: (typeof model.edges)[number]) =>
    !focus || edge.call === focus.call || edge.endpoint === focus.endpoint;
  const pickRequest = (id: string) => {
    setEndpointId(null);
    useStore.getState().setRequest(id);
  };
  const architecture = (part?: string) => {
    const state = useStore.getState();
    state.setRequestView("architecture");
    if (part) state.open(part);
    requestAnimationFrame(() =>
      document.getElementById("open-request-connections")?.focus({ preventScroll: true }),
    );
  };
  const clearSelection = () => {
    setEndpointId(null);
    useStore.getState().select(null);
  };

  return (
    <section
      className={r.workspace}
      ref={workspace}
      aria-label="Request connections"
      data-focused={Boolean(focus)}
    >
      <div className={r.workspaceHead}>
        <h2 className="visually-hidden">Request connections</h2>
        <TraceModes />
        <div className={r.workspaceTools}>
          <div className={r.viewSwitch} role="group" aria-label="Endpoint visibility">
            <button
              type="button"
              aria-pressed={!connectedOnly}
              onClick={() => setConnectedOnly(false)}
            >
              All
            </button>
            <button
              type="button"
              aria-pressed={connectedOnly}
              onClick={() => setConnectedOnly(true)}
            >
              Connected
            </button>
          </div>
          <button type="button" className={s.button} onClick={() => architecture()}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="m7 3-5 5 5 5M2 8h12" />
            </svg>
            Architecture
          </button>
        </div>
      </div>
      <div className={r.laneHeadings}>
        <div>
          <h3>Client calls</h3>
          <span>{model.calls.length}</span>
        </div>
        <div className={r.centerKey} title="Code and contract evidence, not live traffic">
          <i className={r.solidKey} />
          <span>Matched</span>
          <i className={r.dashedKey} />
          <span>Unverified</span>
        </div>
        <div>
          <h3>Serving endpoints</h3>
          <span>
            {model.catalogCount}
            {rows.length > model.catalogCount
              ? ` + ${rows.length - model.catalogCount} unverified`
              : ""}
          </span>
        </div>
      </div>
      <div className={r.connectionViewport} ref={viewport}>
        <div
          className={r.connectionBoard}
          style={{ height, "--row-height": `${rowHeight}px` } as CSSProperties}
        >
          <svg
            className={r.wires}
            viewBox={`0 0 1000 ${height}`}
            preserveAspectRatio="none"
            aria-label="Call connections"
          >
            <title>Call connections between the client and serving endpoint lanes</title>
            <defs>
              <marker
                id="request-route-arrow"
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="m1 1 6 3-6 3" />
              </marker>
            </defs>
            {model.edges.map((edge) => {
              const y1 = callY.get(edge.call);
              const y2 = endpointY.get(edge.endpoint);
              if (y1 === undefined || y2 === undefined) return null;
              const startX = rowHeight === 128 ? 420 : 300;
              const endX = 1000 - startX;
              const bow = Math.abs(y1 - y2) < rowHeight / 2 ? 48 : 0;
              const path = `M${startX} ${y1 - 7} C${startX + 160} ${y1 - 7 - bow} ${endX - 160} ${y2 - 7 - bow} ${endX} ${y2 - 7}`;
              const call = model.calls.find((item) => item.id === edge.call);
              if (!call) return null;
              const lit = isLit(edge);
              return (
                <g
                  key={edge.id}
                  className={r.wireAction}
                  role="button"
                  tabIndex={0}
                  aria-label={`Trace ${call.method} ${call.path} from ${nameOf(index, call.from)}`}
                  data-lit={lit}
                  data-confirmed={edge.confirmed}
                  onClick={() => pickRequest(edge.call)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      pickRequest(edge.call);
                    }
                  }}
                  onPointerEnter={() => setHover({ call: edge.call })}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover({ call: edge.call })}
                  onBlur={() => setHover(null)}
                >
                  <path className={r.wireHit} d={path} />
                  <path
                    className={r.wire}
                    d={path}
                    markerEnd={edge.confirmed ? "url(#request-route-arrow)" : undefined}
                  />
                  <circle className={r.wirePin} cx={startX} cy={y1 - 7} r="3" />
                  <circle className={r.wirePin} cx={endX} cy={y2 - 7} r="3" />
                  {playing && request?.id === edge.call && edge.confirmed ? (
                    reducedMotion ? (
                      <circle className={r.token} cx={endX} cy={y2 - 7} r="5" />
                    ) : (
                      <circle key={`${edge.id}:${traceRun}`} className={r.token} r="5">
                        <animateMotion dur="2s" path={path} fill="freeze" />
                      </circle>
                    )
                  ) : null}
                </g>
              );
            })}
          </svg>
          <div className={r.callLane} role="group" aria-label="Client calls">
            {model.calls.length ? (
              model.calls.map((call, position) => {
                const active = request?.id === call.id;
                const related =
                  !focus ||
                  focus.call === call.id ||
                  model.edges.some(
                    (edge) => edge.call === call.id && edge.endpoint === focus.endpoint,
                  );
                return (
                  <button
                    key={call.id}
                    id={pickerId(call.id)}
                    type="button"
                    className={`${r.callNode} ${r.endpointNode}`}
                    style={{ "--row": position } as CSSProperties}
                    aria-pressed={active}
                    data-related={related}
                    aria-label={`${call.method} ${call.path} / ${nameOf(index, call.from)}`}
                    onClick={() => pickRequest(call.id)}
                    onPointerEnter={() => setHover({ call: call.id })}
                    onPointerLeave={() => setHover(null)}
                  >
                    <span className={r.nodeRoute}>
                      <span className={r.method}>{call.method}</span>
                      {call.path}
                    </span>
                    <span className={r.nodeMeta}>
                      <span className={r.nodeOwner}>{nameOf(index, call.from)}</span>
                      <span>{call.caller.repo}</span>
                      <i
                        role="img"
                        className={call.resolution === "matched" ? r.matchedDot : r.uncertainDot}
                        aria-label={STATUS[call.resolution]}
                      />
                    </span>
                  </button>
                );
              })
            ) : (
              <div className={r.laneEmpty}>
                <span className={r.emptyPort} />
                <h3>No supported client calls</h3>
                <p>Prepared flows are still available.</p>
              </div>
            )}
          </div>
          <div className={r.endpointLane} role="group" aria-label="Serving endpoints">
            {rows.length ? (
              rows.map((row, position) => {
                const endpoint = row.endpoint;
                const names = endpoint
                  ? endpoint.owners.map((owner) => nameOf(index, owner)).join(" / ") ||
                    "Unmapped owner"
                  : row.target
                    ? nameOf(index, row.target)
                    : "Target unknown";
                const related =
                  !focus || focus.endpoint === row.id || row.callers.includes(focus.call ?? "");
                const active =
                  endpointId === row.id || Boolean(request && row.callers.includes(request.id));
                return (
                  <button
                    key={row.id}
                    type="button"
                    className={`${r.endpointNode} ${!endpoint ? r.unknownNode : ""}`}
                    style={{ "--row": position } as CSSProperties}
                    data-related={related}
                    aria-pressed={active}
                    aria-label={
                      endpoint
                        ? `${endpoint.method} ${endpoint.path} / ${names}`
                        : `${names} / endpoint unverified`
                    }
                    onClick={() => {
                      useStore.getState().select(null);
                      setEndpointId(row.id);
                      useStore
                        .getState()
                        .announce(
                          `Selected ${endpoint ? `${endpoint.method} ${endpoint.path}` : names}. ${row.callers.length} mapped calls.`,
                        );
                    }}
                    onPointerEnter={() => setHover({ endpoint: row.id })}
                    onPointerLeave={() => setHover(null)}
                  >
                    {endpoint ? (
                      <span className={r.nodeRoute}>
                        <span className={r.method}>{endpoint.method}</span>
                        {endpoint.path}
                      </span>
                    ) : (
                      <span className={r.missingRoute}>Route unverified</span>
                    )}
                    <span className={r.nodeMeta}>
                      <span className={r.nodeOwner}>{names}</span>
                      {endpoint ? (
                        <span>
                          {[...new Set(endpoint.evidence.map((source) => source.repo))].join(" / ")}
                        </span>
                      ) : null}
                      {endpoint && !row.callers.length ? (
                        <span className={r.uncalled}>uncalled</span>
                      ) : endpoint && endpoint.owners.length > 1 ? (
                        <span>Ambiguous owner</span>
                      ) : null}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className={r.laneEmpty}>
                <span className={r.emptyPort} />
                <h3>Endpoint inventory unavailable</h3>
                <p>This snapshot does not establish the serving routes.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      {request ? (
        <section className={r.detailStrip} aria-label="Request" key={request.id}>
          <div className={r.selectionLine}>
            <div className={r.selectionIdentity}>
              <h3>
                <span className={r.method}>{request.method}</span>
                {request.path}
              </h3>
              <span className={request.resolution === "matched" ? r.matched : r.unverified}>
                {STATUS[request.resolution]}
              </span>
            </div>
            <div className={r.selectionActions}>
              {request.resolution === "matched" && request.connection ? (
                <button
                  type="button"
                  className={p.primaryButton}
                  onClick={() =>
                    playing ? useStore.getState().setPlaying(false) : replayRequest()
                  }
                >
                  {playing ? <Pause /> : <Play />}
                  {playing ? "Pause request" : "Replay request"}
                </button>
              ) : null}
              {request.from ? (
                <button
                  type="button"
                  className={s.button}
                  onClick={() => architecture(request.from ?? undefined)}
                >
                  Show on architecture
                </button>
              ) : null}
              <button
                type="button"
                className={s.iconButton}
                aria-label="Clear selected request"
                onClick={clearSelection}
              >
                <Close />
              </button>
            </div>
          </div>
          {request.reason ? <p className={r.selectionReason}>{request.reason}</p> : null}
          <SourceDisclosure index={index} request={request} />
        </section>
      ) : selectedEndpoint ? (
        <section className={r.detailStrip} aria-label="Endpoint details" key={selectedEndpoint.id}>
          <div className={r.selectionLine}>
            <div className={r.selectionIdentity}>
              <h3>
                {selectedEndpoint.endpoint
                  ? `${selectedEndpoint.endpoint.method} ${selectedEndpoint.endpoint.path}`
                  : selectedEndpoint.target
                    ? nameOf(index, selectedEndpoint.target)
                    : "Target unknown"}
              </h3>
              <span className={s.note}>
                {selectedEndpoint.callers.length
                  ? `${selectedEndpoint.callers.length} mapped ${selectedEndpoint.callers.length === 1 ? "call" : "calls"}`
                  : "No calls matched in this snapshot"}
              </span>
            </div>
            <div className={r.selectionActions}>
              {selectedEndpoint.endpoint?.owners.length === 1 ? (
                <button
                  type="button"
                  className={s.button}
                  onClick={() => architecture(selectedEndpoint.endpoint?.owners[0])}
                >
                  Open module
                </button>
              ) : null}
              <button
                type="button"
                className={s.iconButton}
                aria-label="Clear selected endpoint"
                onClick={clearSelection}
              >
                <Close />
              </button>
            </div>
          </div>
          {selectedEndpoint.endpoint ? (
            <details className={r.sources}>
              <summary>Sources &amp; evidence</summary>
              <div className={r.evidenceBody}>
                <EvidenceList items={selectedEndpoint.endpoint.evidence} />
              </div>
            </details>
          ) : (
            <p className={s.note}>
              Serving context is known; no endpoint is established by supported evidence.
            </p>
          )}
        </section>
      ) : null}
    </section>
  );
}

export function RequestDetails({ index, request }: { index: GraphIndex; request: HttpRequest }) {
  const { open, select, goToStep, setPlaying } = useStore.getState();
  const resources = relatedResources(index, request);
  const crossRepo = request.routes.some((route) =>
    route.evidence.some((evidence) => evidence.repo !== request.caller.repo),
  );
  return (
    <>
      <div className={s.inspectorHead}>
        <h3 className={`${p.inspectorName} ${r.requestTitle}`}>
          <span className={r.method}>{request.method}</span>
          {request.path}
        </h3>
        <button
          type="button"
          className={s.iconButton}
          aria-label="Close the inspector"
          onClick={() => select(null)}
        >
          <Close />
        </button>
      </div>
      <div className={s.tags}>
        <span className={`${s.tag} ${request.resolution !== "matched" ? s.tagWarn : ""}`}>
          {STATUS[request.resolution]}
        </span>
        {crossRepo ? <span className={s.tag}>across repositories</span> : null}
      </div>
      {request.reason ? (
        <p className={s.problem}>
          <WarnMark />
          <span>{request.reason}</span>
        </p>
      ) : null}
      <h3 className={s.sectionTitle}>Caller</h3>
      {request.from ? (
        <button type="button" className={s.row} onClick={() => open(request.from as string)}>
          {nameOf(index, request.from)}
        </button>
      ) : (
        <p className={s.note}>No unique mapped caller</p>
      )}
      <p className={s.rowMeta}>
        {request.caller.repo}:{request.caller.file}
        {request.caller.line ? `:${request.caller.line}` : ""}
      </p>
      <h3 className={s.sectionTitle}>
        {request.resolution === "matched"
          ? "Endpoint"
          : request.routes.length
            ? "Candidate endpoints"
            : "Target"}
      </h3>
      {request.routes.length ? (
        <ul>
          {request.routes.map((route) => (
            <li key={`${route.part}|${route.method}|${route.path}`}>
              <button type="button" className={s.row} onClick={() => open(route.part)}>
                <span className={s.mono}>
                  {route.method} {route.path}
                </span>
                <span className={s.rowMeta}>{nameOf(index, route.part)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : request.target ? (
        <button type="button" className={s.row} onClick={() => open(request.target as string)}>
          {nameOf(index, request.target)}
          <span className={s.rowMeta}>Target known · endpoint not established</span>
        </button>
      ) : (
        <p className={s.note}>No serving target is established.</p>
      )}
      {request.resolution === "matched" && request.connection ? (
        <button
          type="button"
          className={`${p.primaryButton} ${r.replay}`}
          onClick={() => {
            useStore.getState().setEye("tracer");
            goToStep(0);
            setPlaying(true);
          }}
        >
          <Play />
          Replay request
        </button>
      ) : null}
      <details className={p.detail}>
        <summary>Sources &amp; evidence</summary>
        <EvidenceList
          items={[request.caller, ...request.routes.flatMap((route) => route.evidence)]}
        />
      </details>
      {resources.length ? (
        <details className={p.detail}>
          <summary>Related resources</summary>
          <p className={p.footnote}>
            Dependencies of the backend module and its parents. They do not establish which
            resources this request uses.
          </p>
          <ul>
            {resources.map((connection) => (
              <li key={connection.id}>
                <button type="button" className={s.row} onClick={() => open(connection.to)}>
                  {nameOf(index, connection.to)}
                  <span className={s.rowMeta}>
                    {nameOf(index, connection.from)} {connection.verb}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}
