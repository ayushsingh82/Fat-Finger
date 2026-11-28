/* Custom SVG illustrations and charts for Fat-Finger. No external assets. */
import type { ReactNode } from "react";

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} role="img" aria-label="Fat-Finger" shapeRendering="crispEdges">
      <rect width="32" height="32" fill="#0000FF" />
      <rect x="6" y="6" width="5" height="20" fill="#fff" />
      <rect x="6" y="6" width="17" height="5" fill="#fff" />
      <rect x="6" y="14" width="12" height="4" fill="#fff" />
      <rect className="logo-blink" x="21" y="21" width="5" height="5" fill="#fff" />
    </svg>
  );
}

/** Hero: a price tag with a typo'd price, a magnifier, and verdict chips. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 420" className={className} role="img" aria-label="A price tag marked $4.99 instead of $499, under a magnifying glass">
      <defs>
        <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="1" stopColor="#ffe08a" /></linearGradient>
        <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#0e1a2b" floodOpacity=".18" /></filter>
      </defs>
      <circle cx="250" cy="215" r="170" fill="url(#hg)" />
      <circle cx="250" cy="215" r="170" fill="none" stroke="#0e1a2b" strokeOpacity=".08" strokeDasharray="3 9" />
      <g stroke="#0e1a2b" strokeOpacity=".12" strokeWidth="1"><path d="M30 380h420M30 340h420" strokeDasharray="2 8" /></g>
      {/* tag */}
      <g transform="rotate(-9 240 210)" filter="url(#sh)">
        <path d="M120 120h190a14 14 0 0 1 10 4l88 88a14 14 0 0 1 0 20l-96 96a14 14 0 0 1-20 0l-88-88a14 14 0 0 1-4-10V134a14 14 0 0 1 14-14z" fill="#fff" />
        <circle cx="154" cy="156" r="11" fill="#f7f5ef" stroke="#0e1a2b" strokeOpacity=".2" />
        <path d="M154 156C130 110 80 100 62 70" fill="none" stroke="#0e1a2b" strokeWidth="2.5" strokeLinecap="round" />
        <text x="196" y="205" fontFamily="Helvetica, Arial, sans-serif" fontSize="22" fontWeight="600" fill="#8a93a3">was $499</text>
        <path d="M194 198h110" stroke="#e5484d" strokeWidth="3" strokeLinecap="round" />
        <text x="190" y="262" fontFamily="Helvetica, Arial, sans-serif" fontSize="58" fontWeight="800" fill="#0e1a2b" letterSpacing="-2">$4.99</text>
        <rect x="192" y="276" width="86" height="22" rx="11" fill="#fde6e6" />
        <text x="205" y="292" fontFamily="ui-monospace, Menlo, monospace" fontSize="12" fontWeight="700" fill="#e5484d">-99% DROP</text>
      </g>
      {/* magnifier */}
      <g transform="translate(372 318)">
        <circle cx="0" cy="0" r="44" fill="#fff" fillOpacity=".55" stroke="#2447f5" strokeWidth="8" />
        <path d="M33 33l38 38" stroke="#2447f5" strokeWidth="12" strokeLinecap="round" />
        <path d="M-21 -1l16 16 28-32" fill="none" stroke="#0f9d63" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* chips */}
      <g fontFamily="ui-monospace, Menlo, monospace" fontSize="12" fontWeight="700">
        <g transform="translate(34 118)"><rect width="128" height="34" rx="17" fill="#fff" stroke="#e5e1d4" /><circle cx="18" cy="17" r="5" fill="#0f9d63" /><text x="32" y="21" fill="#0e1a2b">QUORUM 3/3</text></g>
        <g transform="translate(350 60)"><rect width="110" height="34" rx="17" fill="#0e1a2b" /><text x="18" y="21" fill="#f5b301">IN STOCK</text></g>
        <g transform="translate(40 340)"><rect width="150" height="34" rx="17" fill="#fff" stroke="#e5e1d4" /><text x="16" y="21" fill="#2447f5">$0.01 / MINER</text></g>
      </g>
    </svg>
  );
}

const Node = ({ x, color, bg, title, sub, children }: { x: number; color: string; bg: string; title: string; sub: string; children: ReactNode }) => (
  <g transform={`translate(${x} 20)`}>
    <rect width="250" height="150" rx="18" fill="#fff" stroke="#e5e1d4" />
    <rect x="22" y="22" width="48" height="48" rx="13" fill={bg} />
    <g transform="translate(46 46)" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{children}</g>
    <text x="22" y="102" fontFamily="Helvetica, Arial, sans-serif" fontSize="19" fontWeight="700" fill="#0e1a2b">{title}</text>
    <text x="22" y="126" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#5b6678">{sub}</text>
  </g>
);

/** Scan -> Verify -> Decide pipeline. */
export function PipelineArt() {
  return (
    <svg viewBox="0 0 880 190" width="100%" role="img" aria-label="Pipeline: scan for free, verify with paid miners, then decide">
      <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0e1a2b" /></marker></defs>
      <Node x={0} color="#2447f5" bg="#e6eaff" title="1. Scan" sub="Free. Flag price drops."><circle cx="-3" cy="-3" r="8" /><path d="M3 3l8 8" /></Node>
      <Node x={315} color="#8a6200" bg="#fff3c4" title="2. Verify" sub="Paid. Quorum of miners."><path d="M0 -12l11 4v8c0 7-5 11-11 14c-6-3-11-7-11-14v-8z" /><path d="M-5 0l4 4 7-8" /></Node>
      <Node x={630} color="#0f9d63" bg="#dcf5e8" title="3. Decide" sub="Buy, review or skip."><path d="M-12 8h24M-8 8V-2M8 8V-2M-12 -2h24l-12 -10z" /></Node>
      <g stroke="#0e1a2b" strokeWidth="2" strokeDasharray="5 6" markerEnd="url(#ah)" fill="none"><path d="M254 95h56" /><path d="M569 95h56" /></g>
      <g fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fontWeight="700" textAnchor="middle" fill="#8a93a3"><text x="282" y="84">FREE</text><text x="597" y="84">PAID</text></g>
    </svg>
  );
}

export type Slice = { label: string; value: number; color: string };
/** Donut chart with centre total. */
export function Donut({ slices, size = 160 }: { slices: Slice[]; size?: number }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 54, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label={`Verdicts: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#efece1" strokeWidth="18" />
      {total > 0 && slices.map((s) => {
        const len = (s.value / total) * c;
        const el = <circle key={s.label} cx="70" cy="70" r={r} fill="none" stroke={s.color} strokeWidth="18" strokeDasharray={`${Math.max(len - 2, 0)} ${c}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />;
        off += len; return el;
      })}
      <text x="70" y="68" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="28" fontWeight="800" fill="#0e1a2b">{total}</text>
      <text x="70" y="86" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="8" letterSpacing="1.5" fill="#8a93a3">DECISIONS</text>
    </svg>
  );
}

/** Listed price vs reference price, as two bars. */
export function DropBars({ listed, ref, width = 150 }: { listed: number; ref: number; width?: number }) {
  const w = Math.max(3, (listed / Math.max(ref, 0.0001)) * (width - 4));
  return (
    <svg viewBox={`0 0 ${width} 26`} width={width} height="26" role="img" aria-label={`Listed ${listed} versus reference ${ref}`}>
      <rect x="0" y="3" width={width - 4} height="8" rx="4" fill="#e5e1d4" />
      <rect x="0" y="15" width={w} height="8" rx="4" fill="#e5484d" />
    </svg>
  );
}

/** One dot per miner asked; filled when it agreed. */
export function QuorumDots({ asked, agreeing }: { asked: number; agreeing: number }) {
  const n = Math.max(asked, 1);
  return (
    <svg viewBox={`0 0 ${n * 18} 16`} width={n * 18} height="16" role="img" aria-label={`${agreeing} of ${asked} miners agreed`}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={i * 18 + 8} cy="8" r="6" fill={i < agreeing ? "#0f9d63" : "#fff"} stroke={i < agreeing ? "#0f9d63" : "#c9c4b3"} strokeWidth="2" />
      ))}
    </svg>
  );
}

/** Small bar chart of values over time. */
export function CostBars({ values, height = 120 }: { values: number[]; height?: number }) {
  const v = values.slice(-24);
  const max = Math.max(...v, 0.0001);
  const bw = 14, gap = 6, W = Math.max(v.length, 1) * (bw + gap);
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Spend per paid answer">
      <path d={`M0 ${height - 1}H${W}`} stroke="#e5e1d4" />
      {v.map((x, i) => {
        const h = Math.max(3, (x / max) * (height - 10));
        return <rect key={i} x={i * (bw + gap)} y={height - 1 - h} width={bw} height={h} rx="4" fill={i === v.length - 1 ? "#2447f5" : "#f5b301"} />;
      })}
    </svg>
  );
}

export function Icon({ name, size = 22, color = "currentColor" }: { name: "scan" | "check" | "coin" | "list" | "x" | "eye" | "arrow"; size?: number; color?: string }) {
  const p = { fill: "none", stroke: color, strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      {name === "scan" && <g {...p}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></g>}
      {name === "check" && <g {...p}><path d="M4 12.5l5 5L20 6.5" /></g>}
      {name === "x" && <g {...p}><path d="M6 6l12 12M18 6L6 18" /></g>}
      {name === "eye" && <g {...p}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></g>}
      {name === "coin" && <g {...p}><circle cx="12" cy="12" r="9" /><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.6-1.2-1.4 0-2.4.7-2.4 1.8 0 2.6 5 1.3 5 3.9 0 1.1-1.1 1.8-2.6 1.8-1.2 0-2.2-.5-2.8-1.4M12 6.5V8m0 8v1.5" /></g>}
      {name === "list" && <g {...p}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></g>}
      {name === "arrow" && <g {...p}><path d="M5 12h14M13 6l6 6-6 6" /></g>}
    </svg>
  );
}
