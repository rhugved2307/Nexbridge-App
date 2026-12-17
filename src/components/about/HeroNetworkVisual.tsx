import React from 'react';

export function HeroNetworkVisual() {
  return (
    <div
      className="relative w-full max-w-[560px] mx-auto aspect-[4/3.8] rounded-2xl border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#111111] overflow-hidden shadow-2xl dark:shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
      aria-label="NEXBRIDGE multi-tenant innovation network visualization"
      role="img"
    >
      {/* Subtle architectural perspective grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45 dark:opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(245, 166, 35, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 166, 35, 0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Ambient orange core glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_52%_48%,rgba(245,166,35,0.18),transparent_62%)] dark:bg-[radial-gradient(circle_at_52%_48%,rgba(255,140,50,0.22),transparent_60%)]"
      />

      {/* Main 3D-style interconnected node SVG */}
      <svg
        viewBox="0 0 520 480"
        fill="none"
        className="relative z-10 w-full h-full animate-sphere-float"
      >
        <defs>
          <radialGradient id="aboutOrbCore" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#F5A623" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FF8C32" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FF8C32" stopOpacity="0.05" />
          </radialGradient>
          <linearGradient id="aboutEdgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5A623" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#FF8C32" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="aboutPlaneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5A623" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FF8C32" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Isometric base diamond plane */}
        <polygon
          points="260,330 430,255 260,180 90,255"
          fill="url(#aboutPlaneGrad)"
          stroke="#272727"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <polygon
          points="260,368 410,302 260,236 110,302"
          fill="none"
          stroke="#F5A623"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="4 5"
        />

        {/* Elliptical 3D orbital rings */}
        <ellipse
          cx="260"
          cy="228"
          rx="168"
          ry="68"
          transform="rotate(-18 260 228)"
          stroke="url(#aboutEdgeGrad)"
          strokeWidth="1.3"
        />
        <ellipse
          cx="260"
          cy="228"
          rx="148"
          ry="58"
          transform="rotate(24 260 228)"
          stroke="#F5A623"
          strokeOpacity="0.35"
          strokeWidth="1.1"
          strokeDasharray="6 6"
        />
        <circle
          cx="260"
          cy="228"
          r="112"
          stroke="#272727"
          strokeOpacity="0.55"
          strokeWidth="1"
        />

        {/* Interconnecting mesh edges */}
        <g stroke="#F5A623" strokeOpacity="0.55" strokeWidth="1.35">
          <line x1="260" y1="228" x2="146" y2="146" />
          <line x1="260" y1="228" x2="378" y2="142" />
          <line x1="260" y1="228" x2="394" y2="278" />
          <line x1="260" y1="228" x2="132" y2="294" />
          <line x1="260" y1="228" x2="260" y2="96" />
          <line x1="260" y1="228" x2="260" y2="352" />
        </g>

        {/* Secondary triangle links */}
        <g stroke="#FF8C32" strokeOpacity="0.28" strokeWidth="1">
          <line x1="146" y1="146" x2="260" y2="96" />
          <line x1="260" y1="96" x2="378" y2="142" />
          <line x1="378" y1="142" x2="394" y2="278" />
          <line x1="394" y1="278" x2="260" y2="352" />
          <line x1="260" y1="352" x2="132" y2="294" />
          <line x1="132" y1="294" x2="146" y2="146" />
        </g>

        {/* Central glowing sphere */}
        <circle cx="260" cy="228" r="52" fill="url(#aboutOrbCore)" />
        <circle
          cx="260"
          cy="228"
          r="28"
          fill="#151515"
          stroke="#F5A623"
          strokeWidth="2"
        />
        <circle cx="260" cy="228" r="10" fill="#FF8C32" />

        {/* Satellite Ecosystem Nodes */}
        {[
          { cx: 260, cy: 96, label: 'AI STUDIO', align: 'middle', dy: -18 },
          { cx: 146, cy: 146, label: 'STUDENTS', align: 'end', dx: -16, dy: 4 },
          { cx: 378, cy: 142, label: 'EDUCATORS', align: 'start', dx: 16, dy: 4 },
          { cx: 394, cy: 278, label: 'INVESTORS', align: 'start', dx: 16, dy: 4 },
          { cx: 132, cy: 294, label: 'CAMPUSES', align: 'end', dx: -16, dy: 4 },
          { cx: 260, cy: 352, label: 'VENTURES', align: 'middle', dy: 24 },
        ].map((node) => (
          <g key={node.label}>
            <circle cx={node.cx} cy={node.cy} r="16" fill="#F5A623" fillOpacity="0.14" />
            <circle
              cx={node.cx}
              cy={node.cy}
              r="7.5"
              fill="#151515"
              stroke="#F5A623"
              strokeWidth="2"
            />
            <circle cx={node.cx} cy={node.cy} r="3" fill="#FF8C32" />
            <text
              x={node.cx + (node.dx ?? 0)}
              y={node.cy + (node.dy ?? 0)}
              textAnchor={node.align as 'start' | 'middle' | 'end'}
              fill="#A1A1AA"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.4"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      {/* Floating geometric accent cards (subtle, clean architectural markers) */}
      <div
        aria-hidden="true"
        className="hidden sm:flex animate-sphere-float-alt absolute top-5 left-5 items-center gap-2.5 rounded-lg border border-neutral-200 dark:border-[#272727] bg-white/90 dark:bg-[#151515]/90 backdrop-blur-md px-3.5 py-2 shadow-lg"
      >
        <span className="w-2 h-2 rounded-full bg-[#F5A623]" />
        <span className="text-[11px] font-mono tracking-wider uppercase text-neutral-700 dark:text-[#A1A1AA]">
          Tenant Isolation Active
        </span>
      </div>

      <div
        aria-hidden="true"
        className="hidden sm:flex animate-sphere-float-alt absolute bottom-5 right-5 items-center gap-2.5 rounded-lg border border-neutral-200 dark:border-[#272727] bg-white/90 dark:bg-[#151515]/90 backdrop-blur-md px-3.5 py-2 shadow-lg"
      >
        <span className="w-2 h-2 rounded-full bg-[#FF8C32]" />
        <span className="text-[11px] font-mono tracking-wider uppercase text-neutral-700 dark:text-[#A1A1AA]">
          4-Tier Visibility Graph
        </span>
      </div>
    </div>
  );
}
