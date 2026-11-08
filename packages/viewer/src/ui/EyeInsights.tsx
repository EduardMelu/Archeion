import type { PartChange } from "@archeion/core/contracts";
import { useMemo, useState } from "react";
import {
  type FileGrowth,
  fileGrowth,
  growthLabel,
  type ReuseCandidate,
  type ReviewFinding,
  reuseCandidates,
  reviewFindings,
} from "../logic/insights";
import { useStore } from "../store";
import i from "./EyeInsights.module.css";
import p from "./Panels.module.css";
import { EvidenceList, FailMark } from "./shared";
import s from "./ui.module.css";

const LEDGER_LIMIT = 8;

const GROUPS: { label: string; kinds: ReviewFinding["kind"][] }[] = [
  { label: "Parts", kinds: ["responsibility"] },
  { label: "Dependencies", kinds: ["dependency"] },
  { label: "Repeated requests", kinds: ["repeat"] },
  { label: "Unmapped files", kinds: ["unmapped"] },
  { label: "Unresolved", kinds: ["request", "connection", "diagnostic"] },
];

function ChangeTags({ change }: { change: PartChange | undefined }) {
  if (!change) return null;
  return (
    <span className={i.tags}>
      {change.local ? <span className={`${s.tag} ${s.tagStrong}`}>local</span> : null}
      {change.agentTrailer ? (
        <span
          className={`${s.tag} ${s.tagAgent}`}
          title={`A commit trailer names ${change.agentTrailer}: a hint, not proof of authorship`}
        >
          agent
        </span>
      ) : null}
    </span>
  );
}

function Sign({ sign }: { sign: ReviewFinding["sign"] }) {
  return (
    <span className={i.sign} data-sign={sign} aria-hidden="true">
      {sign === "!" ? <FailMark /> : sign}
    </span>
  );
}

function hover(part: string | null) {
  return {
    onPointerEnter: () => {
      if (part) useStore.getState().setHovered(part);
    },
    onPointerLeave: () => useStore.getState().setHovered(null),
  };
}

function ReuseOption({ candidate, full }: { candidate: ReuseCandidate; full: boolean }) {
  const guidance = candidate.part.reuse.find((note) => note.trim());
  return (
    <li>
      <button
        type="button"
        className={i.reuse}
        aria-label={`Review reuse: ${candidate.part.name}`}
        title={guidance}
        onClick={() => useStore.getState().open(candidate.part.id)}
        {...hover(candidate.part.id)}
      >
        <span className={i.reuseName}>reuse {candidate.part.name}</span>
        {full ? (
          <>
            <span className={i.guidance}>{guidance}</span>
            <span className={s.rowMeta}>{candidate.reasons.join(" · ")}</span>
          </>
        ) : null}
      </button>
    </li>
  );
}

function FindingRow({ finding }: { finding: ReviewFinding }) {
  const index = useStore((state) => state.index);
  const selection = useStore((state) => state.selection);
  const [open, setOpen] = useState(false);
  if (!index) return null;
  const navigable = Boolean(finding.request || finding.connection || finding.part);
  const active = finding.request
    ? selection?.type === "request" && selection.id === finding.request
    : finding.connection
      ? selection?.type === "edge" && selection.connections.includes(finding.connection)
      : (selection?.type === "part" || selection?.type === "removed") &&
        selection.id === finding.part;

  const inspect = () => {
    const state = useStore.getState();
    if (finding.request) {
      state.setRequest(finding.request);
    } else if (finding.connection) {
      const connection = index.connections.get(finding.connection);
      if (!connection) return;
      state.setScope(index.parts.get(connection.from)?.parent ?? null);
      state.select({ type: "edge", key: connection.id, connections: [connection.id] });
    } else if (finding.part && index.parts.has(finding.part)) {
      state.open(finding.part);
    } else if (finding.part) {
      const removed = index.graph.comparison.removedParts.find((part) => part.id === finding.part);
      if (!removed) return;
      state.setScope(removed.parent && index.parts.has(removed.parent) ? removed.parent : null);
      state.select({ type: "removed", id: removed.id });
    }
  };

  const content = (
    <>
      <Sign sign={finding.sign} />
      <span className={i.label}>{finding.label}</span>
      {finding.kind === "responsibility" && finding.part ? (
        <ChangeTags change={index.changes.get(finding.part)} />
      ) : null}
    </>
  );
  const candidates = finding.reuse ?? [];
  const reuse = open ? candidates : candidates.slice(0, 1);

  return (
    <li className={i.item}>
      <div className={i.line}>
        {navigable ? (
          <button
            type="button"
            className={i.row}
            aria-label={finding.title}
            aria-current={active ? "true" : undefined}
            title={finding.detail}
            onClick={inspect}
            {...hover(finding.part && index.parts.has(finding.part) ? finding.part : null)}
          >
            {content}
          </button>
        ) : (
          <div className={i.row} title={finding.detail}>
            {content}
          </div>
        )}
        <button
          type="button"
          className={i.chevron}
          aria-label={`Details: ${finding.label}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span aria-hidden="true" data-open={open} />
        </button>
      </div>
      {reuse.length > 0 ? (
        <ul className={i.reuseList}>
          {reuse.map((candidate) => (
            <ReuseOption key={candidate.part.id} candidate={candidate} full={open} />
          ))}
        </ul>
      ) : null}
      {open ? (
        <div className={i.body}>
          <p>{finding.detail}</p>
          <p className={i.basis}>
            {finding.basis === "comparison" ? "Compared change" : "Current evidence"}
          </p>
          {candidates.length > 0 ? (
            <p className={i.basis}>Related providers to review, not proven duplication.</p>
          ) : null}
          <EvidenceList items={finding.evidence} />
        </div>
      ) : null}
    </li>
  );
}

function ChangedPartRow({ change, growth }: { change: PartChange; growth?: FileGrowth }) {
  const index = useStore((state) => state.index);
  const selection = useStore((state) => state.selection);
  const part = index?.parts.get(change.part);
  if (!index || !part) return null;
  // Code that grew in place is where existing capabilities most often get rebuilt.
  const reuse = growth?.added ? reuseCandidates(index, part.id)[0] : undefined;
  return (
    <li className={i.item}>
      <div className={i.line}>
        <button
          type="button"
          className={i.row}
          aria-current={selection?.type === "part" && selection.id === part.id ? "true" : undefined}
          title={part.does}
          onClick={() => useStore.getState().open(part.id)}
          {...hover(part.id)}
        >
          <Sign sign="~" />
          <span className={i.label}>{part.name}</span>
          {growth ? <span className={i.growth}>{growthLabel(growth)}</span> : null}
          <ChangeTags change={change} />
        </button>
      </div>
      {reuse ? (
        <ul className={i.reuseList}>
          <ReuseOption candidate={reuse} full={false} />
        </ul>
      ) : null}
    </li>
  );
}

function LedgerGroup(props: {
  label: string;
  findings: ReviewFinding[];
  changes?: PartChange[];
  growth?: Map<string, FileGrowth>;
}) {
  const [expanded, setExpanded] = useState(false);
  const { label, findings, changes = [], growth } = props;
  const total = findings.length + changes.length;
  if (total === 0) return null;
  const shownFindings = expanded ? findings : findings.slice(0, LEDGER_LIMIT);
  const room = expanded ? changes.length : Math.max(0, LEDGER_LIMIT - shownFindings.length);
  return (
    <div className={i.group}>
      <h3 className={i.groupTitle}>
        {label} <span>{total}</span>
      </h3>
      <ul className={i.list}>
        {shownFindings.map((finding) => (
          <FindingRow key={finding.id} finding={finding} />
        ))}
        {changes.slice(0, room).map((change) => (
          <ChangedPartRow key={change.part} change={change} growth={growth?.get(change.part)} />
        ))}
      </ul>
      {total > LEDGER_LIMIT ? (
        <button type="button" className={p.textButton} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show fewer" : `Show all ${total}`}
        </button>
      ) : null}
    </div>
  );
}

/** A diff of the architecture: one line per change, with its explanation one click away. */
export function RadarInsights() {
  const index = useStore((state) => state.index);
  const findings = useMemo(() => (index ? reviewFindings(index) : []), [index]);
  const growth = useMemo(
    () => (index ? fileGrowth(index) : new Map<string, FileGrowth>()),
    [index],
  );
  if (!index) return null;
  const { parts, repos } = index.graph.comparison;
  // What grew most reads first.
  const net = (part: string) => (growth.get(part)?.added ?? 0) - (growth.get(part)?.removed ?? 0);
  const changed = parts
    .filter((change) => change.status !== "added" && index.parts.has(change.part))
    .sort((a, b) => net(b.part) - net(a.part));
  const compared = repos.some((repo) => repo.status === "available");
  return (
    <section className={i.section} aria-label="Architecture review">
      {findings.length === 0 && changed.length === 0 ? (
        <p className={i.empty}>{compared ? "No changes." : "Nothing to review."}</p>
      ) : (
        GROUPS.map((group) => (
          <LedgerGroup
            key={group.label}
            label={group.label}
            findings={findings.filter((finding) => group.kinds.includes(finding.kind))}
            changes={group.label === "Parts" ? changed : []}
            growth={growth}
          />
        ))
      )}
    </section>
  );
}

export function ReuseInsights() {
  const index = useStore((state) => state.index);
  const selection = useStore((state) => state.selection);
  const selected = selection?.type === "part" ? selection.id : null;
  const [expanded, setExpanded] = useState(false);
  const candidates = useMemo(
    () => (index ? reuseCandidates(index, selected) : []),
    [index, selected],
  );
  if (!index) return null;
  const part = selected ? index.parts.get(selected) : null;
  if (!part) return null;
  const visible = expanded ? candidates : candidates.slice(0, 3);

  return (
    <section className={i.section} aria-label="Reuse in this area">
      <h3 className={s.sectionTitle}>Reuse near {part.name}</h3>
      {candidates.length === 0 ? (
        <p className={s.note}>None documented.</p>
      ) : (
        <>
          <ul className={i.list}>
            {visible.map((candidate) => (
              <li className={i.item} key={candidate.part.id}>
                <button
                  type="button"
                  className={s.row}
                  onClick={() => useStore.getState().open(candidate.part.id)}
                  {...hover(candidate.part.id)}
                >
                  <span className={s.rowTitle}>{candidate.part.name}</span>
                  <span className={i.guidance}>
                    {candidate.part.reuse.find((note) => note.trim())}
                  </span>
                  <span className={s.rowMeta}>{candidate.reasons.join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
          {candidates.length > 3 ? (
            <button type="button" className={p.textButton} onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show fewer" : `Show all ${candidates.length}`}
            </button>
          ) : null}
          <p className={i.caveat}>Candidates to inspect, not proven duplicates.</p>
        </>
      )}
    </section>
  );
}
