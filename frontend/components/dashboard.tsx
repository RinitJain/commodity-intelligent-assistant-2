"use client";

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Play,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { refreshIntelligence } from "@/lib/api";
import { ApiResponse } from "@/lib/types";

/* ═══════════════════════════════════════════════════════════════════
   COLORS
   ═══════════════════════════════════════════════════════════════════ */
const C = {
  bg: "#070b14", panel: "#0c1422", panel2: "#101c30", card: "#0e1828",
  line: "#1b2940", text: "#e6edf6", sub: "#93a4bd", faint: "#5d6e8a",
  portfolio: "#22d3ee", event: "#fbbf24", entity: "#2dd4bf",
  commodity: "#fb923c", supply: "#f59e0b", reasoning: "#a78bfa",
  evidence: "#34d399", match: "#38bdf8", up: "#4ade80",
  danger: "#ef4444", push: "#f43f5e",
};

/* ═══════════════════════════════════════════════════════════════════
   MAIN DASHBOARD
   ═══════════════════════════════════════════════════════════════════ */
type DashboardProps = {
  initialPortfolio: {
    as_of_date: string;
    positions: Array<{
      position_id: string; commodity: string; contract: string;
      geography: string; direction: "LONG" | "SHORT";
      quantity: number; unit: string; exposure_rank: number;
    }>;
  };
};

export function Dashboard({ initialPortfolio }: DashboardProps) {
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { void handleRefresh(); }, []);

  async function handleRefresh() {
    setLoading(true);
    setError(null);
    try { setResult(await refreshIntelligence()); }
    catch (err) { setError(err instanceof Error ? err.message : "Pipeline error"); }
    finally { setLoading(false); }
  }

  const positions = result?.portfolio.positions ?? initialPortfolio.positions;

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg, color: C.text, fontFamily: "ui-sans-serif,system-ui,-apple-system,sans-serif" }}>
      {/* ── TOPBAR ── */}
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", height: 52, borderBottom: `1px solid ${C.line}`, background: C.panel, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.match, boxShadow: `0 0 8px ${C.match}88` }} />
          <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.3px" }}>Commodity Intelligence Assistant</span>
          <span style={{ fontSize: 11, color: C.faint, marginLeft: 8 }}>ION India Hackathon 2026</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 11, color: C.faint }}>
            {result ? new Date(result.generated_at).toLocaleString() : `Portfolio ${initialPortfolio.as_of_date}`}
          </span>
          {error && <span style={{ fontSize: 11, color: C.danger }}>{error}</span>}
          <button onClick={handleRefresh} disabled={loading} style={{
            background: C.match, color: "#04121a", border: "none", padding: "6px 18px",
            borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
            fontFamily: "inherit", opacity: loading ? 0.6 : 1, display: "flex", alignItems: "center", gap: 6,
          }}>
            <RefreshCw style={{ width: 13, height: 13, animation: loading ? "spin 1s linear infinite" : "none" }} />
            {loading ? "Processing..." : "Refresh Intelligence"}
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>

        {/* ── LEFT: KPI + PORTFOLIO + SOURCES ── */}
        <div style={{ width: 320, borderRight: `1px solid ${C.line}`, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0, background: C.panel }}>
          {/* KPI strip */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, background: C.line, flexShrink: 0 }}>
            <KPI label="Positions" value={result?.portfolio.total_positions ?? positions.length} color={C.portfolio} />
            <KPI label="Commodities" value={result?.portfolio.commodities ?? new Set(positions.map(p => p.commodity)).size} color={C.entity} />
            <KPI label="Rejected" value={result?.report.rejected_source_count ?? 0} color={C.danger} />
            <KPI label="Affected" value={result?.report.affected_position_count ?? 0} color={C.event} />
          </div>

          {/* Portfolio positions */}
          <div style={{ flex: 1, overflow: "auto", padding: "12px 12px 0" }}>
            <SectionLabel>Portfolio Positions</SectionLabel>
            {positions.map(p => (
              <div key={p.position_id} style={{ marginBottom: 6, borderRadius: 8, padding: "8px 10px", background: C.card, border: `1px solid ${C.line}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{p.commodity}</span>
                  <Chip color={p.direction === "LONG" ? C.up : C.commodity}>{p.direction}</Chip>
                </div>
                <div style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>{p.contract} · {p.geography}</div>
                <div style={{ fontSize: 11, color: C.faint, marginTop: 2 }}>{Intl.NumberFormat("en-US").format(p.quantity)} {p.unit}</div>
              </div>
            ))}

            {/* Source gate */}
            {result && (
              <>
                <SectionLabel style={{ marginTop: 16 }}>Source Verification</SectionLabel>
                {result.accepted_sources.slice(0, 6).map(s => (
                  <div key={s.article_id} style={{ marginBottom: 4, borderRadius: 8, padding: "6px 10px", background: `${C.evidence}0a`, border: `1px solid ${C.evidence}22` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <CheckCircle2 style={{ width: 12, height: 12, color: C.evidence, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, fontWeight: 500 }}>{s.source}</span>
                      <Chip color={s.tier === "TIER_1" ? C.evidence : s.tier === "TIER_2" ? C.match : C.event}>{s.tier}</Chip>
                    </div>
                  </div>
                ))}
                {result.rejected_sources.map(s => (
                  <div key={s.article_id} style={{ marginBottom: 4, borderRadius: 8, padding: "6px 10px", background: `${C.danger}0a`, border: `1px solid ${C.danger}22` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <XCircle style={{ width: 12, height: 12, color: C.danger, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, fontWeight: 500 }}>{s.source}</span>
                      <Chip color={C.danger}>{s.tier}</Chip>
                    </div>
                    <div style={{ fontSize: 10, color: C.faint, marginTop: 2 }}>{s.reason}</div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* ── CENTER: WORKFLOW GRAPH + FEED ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
          <WorkflowGraph result={result} />

          {/* Intelligence feed */}
          <div style={{ flex: 1, overflow: "auto", padding: 16, minHeight: 0, borderTop: `1px solid ${C.line}` }}>
            <SectionLabel>Intelligence Feed</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 10 }}>
              {result?.intelligence_feed?.map(item => (
                <div key={item.event_id} style={{ borderRadius: 10, padding: 14, background: C.card, border: `1px solid ${C.line}` }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <span style={{ marginTop: 2 }}>
                      {item.direction === "up" ? <ArrowUpRight style={{ width: 14, height: 14, color: C.up }} />
                        : item.direction === "down" ? <ArrowDownRight style={{ width: 14, height: 14, color: C.commodity }} />
                        : <ArrowRight style={{ width: 14, height: 14, color: C.faint }} />}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{item.headline}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                        <Chip color={C.commodity}>{item.commodity}</Chip>
                        <Chip color={C.entity}>{item.region}</Chip>
                        <Chip color={item.direction === "up" ? C.up : item.direction === "down" ? C.commodity : C.faint}>
                          {Math.round(item.confidence * 100)}%
                        </Chip>
                      </div>
                      <div style={{ marginTop: 8, height: 3, borderRadius: 2, background: C.line }}>
                        <div style={{ height: 3, borderRadius: 2, background: item.direction === "up" ? C.up : item.direction === "down" ? C.commodity : C.match, width: `${Math.round(item.confidence * 100)}%`, transition: "width 0.8s" }} />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11, color: C.faint }}>
                        <a href={item.source_url} target="_blank" rel="noreferrer" style={{ color: C.match, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                          {item.source} <ExternalLink style={{ width: 10, height: 10 }} />
                        </a>
                        {item.review_required && <span style={{ color: C.event }}>Review required</span>}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {!result?.intelligence_feed?.length && (
                <div style={{ padding: 24, color: C.faint, fontSize: 13 }}>
                  {loading ? "Running pipeline..." : "Click Refresh Intelligence to generate feed."}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT: INSIGHTS + ANALOGS ── */}
        <div style={{ width: 400, borderLeft: `1px solid ${C.line}`, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0, background: C.panel }}>
          <div style={{ flex: 1, overflow: "auto", padding: 14 }}>
            <SectionLabel>Trader Briefs</SectionLabel>
            {result?.insights?.map(insight => (
              <InsightCard key={insight.insight_id} insight={insight} />
            ))}
            {!result?.insights?.length && (
              <div style={{ padding: 20, color: C.faint, fontSize: 13 }}>
                {loading ? "Generating briefs..." : "Refresh to view trader briefs."}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes nodeIn { from { opacity: 0; transform: translate(-50%,-50%) scale(0.5) } to { opacity: 1; transform: translate(-50%,-50%) scale(1) } }
        @keyframes edgeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes energy { to { stroke-dashoffset: -36 } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
        ::-webkit-scrollbar { width: 6px }
        ::-webkit-scrollbar-thumb { background: ${C.line}; border-radius: 3px }
        ::-webkit-scrollbar-track { background: transparent }
      `}</style>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   WORKFLOW GRAPH
   ═══════════════════════════════════════════════════════════════════ */
const VW = 1000, VH = 420;

type GNode = { id: string; label: string; sub: string; stage: number; x: number; y: number; w: number; h: number; color: string };
type GEdge = { id: string; s: string; t: string; color: string; stage: number; glow?: boolean; flow?: boolean; dash?: string };

function buildGraphFromResult(result: ApiResponse): { nodes: GNode[]; edges: GEdge[]; stageLabels: string[] } {
  const stages = result.workflow_trace;
  const stageLabels = stages.map(s => s.label);
  const nodes: GNode[] = [];
  const edges: GEdge[] = [];

  const positions = result.portfolio.positions.slice(0, 4);
  const watchlist = result.watchlist.slice(0, 5);
  const accepted = result.accepted_sources.slice(0, 5);
  const rejected = result.rejected_sources.slice(0, 2);
  const insights = result.insights.slice(0, 4);

  const yBase = 50;
  const stageXPositions = [80, 220, 380, 540, 680, 820, 940];

  // Stage 0: Portfolio positions
  positions.forEach((p, i) => {
    const spacing = Math.min(80, (VH - 60) / positions.length);
    nodes.push({ id: `pos-${p.position_id}`, label: `${p.direction} ${p.contract}`, sub: p.commodity, stage: 0, x: stageXPositions[0], y: yBase + i * spacing + 20, w: 150, h: 44, color: C.portfolio });
  });

  // Stage 1: Watchlist
  watchlist.forEach((w, i) => {
    const spacing = Math.min(70, (VH - 60) / watchlist.length);
    const nid = `wl-${i}`;
    nodes.push({ id: nid, label: w.commodity, sub: w.geography.split("/")[0].trim(), stage: 1, x: stageXPositions[1], y: yBase + i * spacing + 15, w: 140, h: 42, color: C.entity });
    positions.forEach(p => {
      if (p.commodity === w.commodity) {
        edges.push({ id: `e-pos-${p.position_id}-${nid}`, s: `pos-${p.position_id}`, t: nid, color: C.portfolio, stage: 1, dash: "5 6" });
      }
    });
  });

  // Stage 2: News articles (accepted sources)
  const newsCenterY = VH / 2;
  nodes.push({ id: "news-hub", label: "News Retrieval", sub: `${accepted.length + rejected.length} articles`, stage: 2, x: stageXPositions[2], y: newsCenterY, w: 148, h: 48, color: C.event });
  watchlist.forEach((_, i) => {
    edges.push({ id: `e-wl-${i}-news`, s: `wl-${i}`, t: "news-hub", color: C.entity, stage: 2, dash: "4 6" });
  });

  // Stage 3: Source verification
  accepted.slice(0, 4).forEach((s, i) => {
    const spacing = Math.min(70, (VH - 60) / 4);
    const nid = `src-${s.article_id}`;
    nodes.push({ id: nid, label: s.source.split(" ").slice(0, 2).join(" "), sub: s.tier, stage: 3, x: stageXPositions[3], y: yBase + i * spacing + 20, w: 140, h: 42, color: C.evidence });
    edges.push({ id: `e-news-${nid}`, s: "news-hub", t: nid, color: C.event, stage: 3 });
  });
  rejected.forEach((s, i) => {
    const nid = `rej-${s.article_id}`;
    nodes.push({ id: nid, label: s.source.split(" ").slice(0, 2).join(" "), sub: "REJECTED", stage: 3, x: stageXPositions[3], y: VH - 60 - i * 55, w: 140, h: 42, color: C.danger });
    edges.push({ id: `e-news-${nid}`, s: "news-hub", t: nid, color: C.danger, stage: 3, dash: "3 5" });
  });

  // Stage 4: Event extraction
  const eventTypes = [...new Set(stages[4]?.entities_found ?? [])].slice(0, 4);
  eventTypes.forEach((et, i) => {
    const spacing = Math.min(80, (VH - 60) / eventTypes.length);
    const nid = `evt-${i}`;
    nodes.push({ id: nid, label: et.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).slice(0, 20), sub: "event", stage: 4, x: stageXPositions[4], y: yBase + i * spacing + 25, w: 148, h: 42, color: C.commodity });
    accepted.slice(0, 4).forEach((s, j) => {
      if (j <= i) edges.push({ id: `e-src-${s.article_id}-evt-${i}`, s: `src-${s.article_id}`, t: nid, color: C.evidence, stage: 4, dash: "5 6" });
    });
  });

  // Stage 5: Portfolio matching
  nodes.push({ id: "match-hub", label: "Portfolio Match", sub: `${result.report.affected_position_count} positions`, stage: 5, x: stageXPositions[5], y: newsCenterY, w: 148, h: 48, color: C.match });
  eventTypes.forEach((_, i) => {
    edges.push({ id: `e-evt-${i}-match`, s: `evt-${i}`, t: "match-hub", color: C.commodity, stage: 5, glow: true });
  });

  // Stage 6: Insights
  insights.forEach((ins, i) => {
    const spacing = Math.min(80, (VH - 60) / insights.length);
    const nid = `ins-${i}`;
    const dir = ins.direction === "upside_risk" ? "Bullish" : ins.direction === "downside_risk" ? "Bearish" : "Neutral";
    nodes.push({ id: nid, label: `${ins.commodity}`, sub: `${dir} · ${Math.round(ins.confidence * 100)}%`, stage: 6, x: stageXPositions[6], y: yBase + i * spacing + 20, w: 130, h: 44, color: ins.direction === "upside_risk" ? C.up : ins.direction === "downside_risk" ? C.commodity : C.faint });
    edges.push({ id: `e-match-${nid}`, s: "match-hub", t: nid, color: C.match, stage: 6, glow: true, flow: true });
  });

  return { nodes, edges, stageLabels };
}

function WorkflowGraph({ result }: { result: ApiResponse | null }) {
  const [stage, setStage] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [runKey, setRunKey] = useState(0);

  const graph = useMemo(() => result ? buildGraphFromResult(result) : null, [result]);
  const maxStage = graph ? Math.max(...graph.nodes.map(n => n.stage)) : 0;

  const reset = useCallback(() => { setStage(-1); setPlaying(false); setRunKey(r => r + 1); }, []);
  const playAll = useCallback(() => { setStage(0); setPlaying(true); setRunKey(r => r + 1); }, []);

  useEffect(() => {
    if (!playing || !graph) return;
    if (stage >= maxStage) { setPlaying(false); return; }
    const id = setTimeout(() => setStage(s => s + 1), 800);
    return () => clearTimeout(id);
  }, [playing, stage, maxStage, graph]);

  useEffect(() => { if (graph) playAll(); }, [graph]);

  const stageNames = ["Portfolio", "Watchlist", "News", "Verification", "Extraction", "Matching", "Insights"];
  const confidence = result?.workflow_trace ?? [];
  const finalConf = confidence.length > 0 ? confidence[confidence.length - 1].confidence_progression ?? 0 : 0;

  if (!graph) {
    return (
      <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", borderBottom: `1px solid ${C.line}`, color: C.faint, fontSize: 13 }}>
        Click Refresh Intelligence to see the pipeline graph.
      </div>
    );
  }

  const nodeMap = Object.fromEntries(graph.nodes.map(n => [n.id, n]));
  const visibleNodes = graph.nodes.filter(n => n.stage <= stage);
  const visibleEdges = graph.edges.filter(e => e.stage <= stage);

  return (
    <div style={{ position: "relative", flexShrink: 0, borderBottom: `1px solid ${C.line}` }}>
      {/* Controls bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 16px", borderBottom: `1px solid ${C.line}`, background: C.panel }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {stageNames.map((name, i) => (
            <button key={name} onClick={() => { setStage(i); setPlaying(false); }} style={{
              padding: "3px 10px", borderRadius: 5, border: `1px solid ${i <= stage ? C.match + "66" : C.line}`,
              background: i === stage ? C.match + "22" : i < stage ? C.match + "0d" : "transparent",
              color: i <= stage ? C.match : C.faint, fontSize: 11, fontWeight: i === stage ? 600 : 400,
              cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s",
            }}>{name}</button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {stage >= maxStage && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 14px", borderRadius: 6, background: C.up + "18", border: `1px solid ${C.up}44` }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: C.up }}>Confidence</span>
              <span style={{ fontSize: 18, fontWeight: 700, color: C.text, fontVariantNumeric: "tabular-nums" }}>{Math.round(finalConf * 100)}%</span>
            </div>
          )}
          <button onClick={playAll} style={{
            display: "flex", alignItems: "center", gap: 4, padding: "5px 12px", borderRadius: 6,
            background: C.card, border: `1px solid ${C.line}`, color: C.text, fontSize: 12,
            fontWeight: 500, cursor: "pointer", fontFamily: "inherit",
          }}>
            <RotateCcw style={{ width: 12, height: 12 }} /> Replay
          </button>
        </div>
      </div>

      {/* Graph canvas */}
      <div key={runKey} style={{ position: "relative", width: "100%", height: VH, overflow: "hidden", background: `radial-gradient(120% 90% at 30% 0%, ${C.panel} 0%, ${C.bg} 60%)` }}>
        {/* SVG edges */}
        <svg viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 10 }}>
          <defs>
            <pattern id="gg" width="34" height="34" patternUnits="userSpaceOnUse">
              <path d="M 34 0 L 0 0 0 34" fill="none" stroke={C.line} strokeWidth=".5" opacity=".25" />
            </pattern>
            <marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill={C.match} />
            </marker>
            <filter id="gl" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <rect x="0" y="0" width={VW} height={VH} fill="url(#gg)" />
          {visibleEdges.map(e => {
            const sn = nodeMap[e.s], tn = nodeMap[e.t];
            if (!sn || !tn) return null;
            const a = anchor(sn, tn.x, tn.y), b = anchor(tn, sn.x, sn.y);
            const d = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
            return (
              <g key={e.id} style={{ animation: "edgeIn .5s ease both" }}>
                {e.glow && <path d={d} fill="none" stroke={e.color} strokeWidth={6} opacity=".25" filter="url(#gl)" />}
                <path d={d} fill="none" stroke={e.color} strokeWidth={e.glow ? 2 : 1.2}
                  strokeDasharray={e.dash || undefined} opacity={0.7}
                  markerEnd="url(#ah)" strokeLinecap="round" />
                {e.flow && (
                  <>
                    <path d={d} fill="none" stroke={e.color} strokeWidth={2} strokeDasharray="7 11" opacity=".9" style={{ animation: "energy 1.1s linear infinite" }} filter="url(#gl)" />
                    <circle r="2.5" fill="#fff" opacity=".85"><animateMotion dur="1.5s" repeatCount="indefinite" path={d} /></circle>
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Nodes */}
        {visibleNodes.map((n, i) => {
          const order = Math.max(0, i - graph.nodes.filter(m => m.stage < n.stage).length);
          return (
            <div key={n.id} style={{
              position: "absolute", left: `${(n.x / VW) * 100}%`, top: `${(n.y / VH) * 100}%`,
              width: n.w, transform: "translate(-50%,-50%)", zIndex: 20,
              animation: `nodeIn .5s cubic-bezier(.22,1,.36,1) ${order * 60}ms both`,
            }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 8, borderRadius: 10, padding: "7px 10px",
                background: `linear-gradient(180deg,${C.card},${C.panel})`,
                borderLeft: `3px solid ${n.color}`, border: `1px solid ${C.line}`,
                boxShadow: `0 4px 14px rgba(0,0,0,.4)`,
              }}>
                <span style={{ minWidth: 0, overflow: "hidden" }}>
                  <span style={{ display: "block", fontSize: 12, fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.label}</span>
                  <span style={{ display: "block", fontSize: 10, lineHeight: 1.2, color: C.faint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.sub}</span>
                </span>
              </div>
            </div>
          );
        })}

        {/* Stage labels at bottom */}
        <div style={{ position: "absolute", bottom: 6, left: 0, right: 0, display: "flex", justifyContent: "space-around", padding: "0 40px", zIndex: 30 }}>
          {stageNames.map((name, i) => (
            <span key={name} style={{
              fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.15em",
              color: i <= stage ? C.match : C.faint, transition: "color 0.3s",
            }}>{name}</span>
          ))}
        </div>

        {/* Legend */}
        <div style={{ position: "absolute", top: 8, right: 8, display: "flex", gap: 10, padding: "4px 10px", borderRadius: 6, background: C.panel + "dd", border: `1px solid ${C.line}`, fontSize: 10, color: C.sub, zIndex: 40 }}>
          {([["Portfolio", C.portfolio], ["Watchlist", C.entity], ["Events", C.event], ["Sources", C.evidence], ["Match", C.match], ["Rejected", C.danger]] as const).map(([l, col]) => (
            <span key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: col }} />{l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   INSIGHT CARD
   ═══════════════════════════════════════════════════════════════════ */
function InsightCard({ insight }: { insight: ApiResponse["insights"][0] }) {
  const [open, setOpen] = useState(false);
  const dirColor = insight.direction === "upside_risk" ? C.up : insight.direction === "downside_risk" ? C.commodity : C.faint;
  const dirLabel = insight.direction === "upside_risk" ? "Bullish" : insight.direction === "downside_risk" ? "Bearish" : "Neutral";

  return (
    <div style={{ marginBottom: 10, borderRadius: 10, background: C.card, border: `1px solid ${C.line}`, overflow: "hidden" }}>
      <div onClick={() => setOpen(!open)} style={{ padding: "10px 12px", cursor: "pointer", display: "flex", alignItems: "flex-start", gap: 8 }}>
        <span style={{ marginTop: 2, display: "flex", alignItems: "center", justifyContent: "center", width: 22, height: 22, borderRadius: 6, background: dirColor + "1a", flexShrink: 0 }}>
          {insight.direction === "upside_risk" ? <ArrowUpRight style={{ width: 13, height: 13, color: dirColor }} />
            : insight.direction === "downside_risk" ? <ArrowDownRight style={{ width: 13, height: 13, color: dirColor }} />
            : <ArrowRight style={{ width: 13, height: 13, color: dirColor }} />}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Chip color={dirColor}>{dirLabel}</Chip>
              <Chip color={C.commodity}>{insight.commodity}</Chip>
            </div>
            <span style={{ fontSize: 16, fontWeight: 700, color: dirColor, fontVariantNumeric: "tabular-nums" }}>{Math.round(insight.confidence * 100)}%</span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 6, lineHeight: 1.35 }}>{insight.headline}</div>
        </div>
        <span style={{ color: C.faint, flexShrink: 0, marginTop: 4 }}>
          {open ? <ChevronDown style={{ width: 14, height: 14 }} /> : <ChevronRight style={{ width: 14, height: 14 }} />}
        </span>
      </div>

      {open && (
        <div style={{ padding: "0 12px 12px", animation: "fadeIn 0.25s ease" }}>
          <div style={{ fontSize: 12, lineHeight: 1.65, color: C.sub, marginBottom: 10 }}>{insight.summary}</div>

          <SectionLabel>Affected Positions ({insight.affected_positions.length})</SectionLabel>
          {insight.affected_positions.slice(0, 4).map(p => (
            <div key={p.position_id} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4, fontSize: 11, color: C.sub }}>
              <span style={{ width: 4, height: 4, borderRadius: "50%", background: p.direction === "LONG" ? C.up : C.commodity, flexShrink: 0 }} />
              <span style={{ fontWeight: 500, color: C.text }}>{p.position_id}</span>
              <span>{p.detail}</span>
            </div>
          ))}

          {insight.historical_analog && (
            <>
              <SectionLabel style={{ marginTop: 10 }}>Prior-Year Analog</SectionLabel>
              <div style={{ borderRadius: 8, padding: "8px 10px", background: C.evidence + "0d", border: `1px solid ${C.evidence}22` }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{insight.historical_analog.title}</div>
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <Chip color={C.evidence}>{insight.historical_analog.period}</Chip>
                  <span style={{ fontSize: 11, color: C.evidence }}>{insight.historical_analog.impact}</span>
                </div>
                <div style={{ fontSize: 11, color: C.sub, marginTop: 4 }}>{insight.historical_analog.relevance_note}</div>
              </div>
            </>
          )}

          <SectionLabel style={{ marginTop: 10 }}>Sources</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {dedupeByName(insight.source_citations).map((src, i) => (
              <a key={`${insight.insight_id}-${src.name}-${i}`} href={src.url} target="_blank" rel="noreferrer"
                style={{ display: "flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 5, background: C.match + "14", border: `1px solid ${C.match}33`, fontSize: 11, color: C.match, textDecoration: "none" }}>
                {src.name} <ExternalLink style={{ width: 10, height: 10 }} />
              </a>
            ))}
          </div>

          {insight.review_points.length > 0 && (
            <>
              <SectionLabel style={{ marginTop: 10 }}>Review Points</SectionLabel>
              {insight.review_points.map((pt, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 6, marginBottom: 4, fontSize: 11, color: C.sub }}>
                  <span style={{ width: 4, height: 4, borderRadius: "50%", background: C.event, flexShrink: 0, marginTop: 5 }} />
                  {pt}
                </div>
              ))}
            </>
          )}

          {insight.review_required && (
            <div style={{ marginTop: 8, borderRadius: 6, padding: "6px 10px", background: C.event + "14", border: `1px solid ${C.event}44`, display: "flex", alignItems: "center", gap: 6 }}>
              <AlertTriangle style={{ width: 13, height: 13, color: C.event, flexShrink: 0 }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: C.event }}>Human review required before execution</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   UTILITY COMPONENTS
   ═══════════════════════════════════════════════════════════════════ */
function KPI({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ padding: "10px 14px", background: C.panel }}>
      <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.18em", color: C.faint }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color, fontVariantNumeric: "tabular-nums", marginTop: 2 }}>{value}</div>
    </div>
  );
}

function Chip({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, borderRadius: 999, padding: "2px 8px", fontSize: 10, fontWeight: 500, background: color + "1a", color, border: `1px solid ${color}44` }}>
      {children}
    </span>
  );
}

function SectionLabel({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, ...style }}>
      <span style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.18em", color: C.faint }}>{children}</span>
      <span style={{ height: 1, flex: 1, background: C.line }} />
    </div>
  );
}

function dedupeByName(citations: Array<{ name: string; url: string; source_url: string }>) {
  const seen = new Set<string>();
  return citations.filter(c => {
    if (seen.has(c.name)) return false;
    seen.add(c.name);
    return true;
  });
}

function anchor(n: GNode, tx: number, ty: number) {
  const dx = tx - n.x, dy = ty - n.y;
  const hw = n.w / 2 + 5, hh = n.h / 2 + 5;
  if (!dx && !dy) return { x: n.x, y: n.y };
  const sx = dx ? hw / Math.abs(dx) : Infinity;
  const sy = dy ? hh / Math.abs(dy) : Infinity;
  const t = Math.min(sx, sy);
  return { x: n.x + dx * t, y: n.y + dy * t };
}
