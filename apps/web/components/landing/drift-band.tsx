/**
 * DriftBand — illustrative personal-baseline chart for the landing "between the visits" section.
 * Pure SVG; GSAP (LandingMotion) draws the line and reveals the markers on scroll.
 * NOT real data — the caption says so.
 */
export function DriftBand({
  labels,
}: {
  labels: { band: string; line: string; visit: string; nudge: string; loop: string; caption: string };
}) {
  return (
    <figure data-drift className="relative">
      <svg viewBox="0 0 640 340" className="h-auto w-full overflow-visible" role="img" aria-labelledby="drift-cap">
        <defs>
          <linearGradient id="band-fill" x1="0" x2="1">
            <stop offset="0" stopColor="var(--mm-sage)" stopOpacity="0.35" />
            <stop offset="1" stopColor="var(--mm-sage)" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="line-stroke" x1="0" x2="1">
            <stop offset="0" stopColor="var(--mm-ink)" />
            <stop offset="0.55" stopColor="var(--mm-ink)" />
            <stop offset="0.75" stopColor="var(--mm-accent)" />
            <stop offset="1" stopColor="var(--mm-lilac-ink)" />
          </linearGradient>
        </defs>

        {/* visits */}
        {[40, 600].map((x) => (
          <g key={x}>
            <line x1={x} x2={x} y1={46} y2={300} stroke="var(--mm-border-strong)" strokeDasharray="3 5" strokeWidth={1.25} />
            <circle cx={x} cy={300} r={5} fill="var(--mm-bg)" stroke="var(--mm-ink)" strokeWidth={1.5} />
            <text x={x} y={332} textAnchor="middle" className="fill-ink-muted text-[17px] font-medium">
              {labels.visit}
            </text>
          </g>
        ))}

        {/* baseline band */}
        <path
          data-drift-band
          d="M40,116 C150,106 250,124 360,112 S540,110 600,118 L600,184 C520,190 430,176 360,188 S160,194 40,182 Z"
          fill="url(#band-fill)"
        />
        <text x={56} y={98} className="fill-sage-ink text-[18px] font-semibold">
          {labels.band}
        </text>

        {/* daily check-ins line */}
        <path
          data-drift-line
          d="M40,150 C70,138 92,164 120,152 S172,136 200,150 S252,168 282,148 S332,138 362,158 S402,174 432,194 S482,216 512,228 S560,244 592,252"
          fill="none"
          stroke="url(#line-stroke)"
          strokeWidth={2.75}
          strokeLinecap="round"
        />

        {/* nudge */}
        <g data-drift-step="0.62">
          <circle cx={432} cy={194} r={14} fill="var(--mm-honey-soft)" />
          <circle cx={432} cy={194} r={5.5} fill="var(--mm-honey-ink)" />
          <rect x={244} y={212} width={170} height={36} rx={18} fill="var(--mm-surface-raised)" stroke="var(--mm-border)" />
          <text x={329} y={236} textAnchor="middle" className="fill-ink text-[16px] font-semibold">
            {labels.nudge}
          </text>
        </g>

        {/* loop in care team */}
        <g data-drift-step="0.86">
          <circle cx={560} cy={243} r={16} fill="var(--mm-lilac-soft)" />
          <circle cx={560} cy={243} r={6} fill="var(--mm-lilac-ink)" />
          <rect x={356} y={262} width={214} height={36} rx={18} fill="var(--mm-ink)" />
          <text x={463} y={286} textAnchor="middle" className="fill-ink-inverse text-[16px] font-semibold">
            {labels.loop}
          </text>
        </g>

        <text x={58} y={60} className="fill-ink-muted text-[17px] font-medium uppercase tracking-[0.12em]">
          {labels.line}
        </text>
      </svg>
      <figcaption id="drift-cap" className="mt-4 text-footnote text-ink-muted">
        {labels.caption}
      </figcaption>
    </figure>
  );
}
