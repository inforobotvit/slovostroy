interface CompletionRingProps {
  pct: number;
  subtitle: string;
}

export function CompletionRing({ pct, subtitle }: CompletionRingProps) {
  const circ = 2 * Math.PI * 66;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="ring-wrap">
      <svg className="ring-svg" viewBox="0 0 160 160" aria-hidden="true">
        <circle className="ring-bg" cx="80" cy="80" r="66" />
        <circle
          className="ring-fg"
          cx="80"
          cy="80"
          r="66"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="ring-center">
        <span className="ring-pct">{pct}%</span>
        <span className="ring-sub">{subtitle}</span>
      </div>
    </div>
  );
}
