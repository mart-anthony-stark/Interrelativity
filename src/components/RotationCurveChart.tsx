import React from 'react';

interface RotationCurveChartProps {
  darkMatterEnabled: boolean;
}

export const RotationCurveChart: React.FC<RotationCurveChartProps> = ({ darkMatterEnabled }) => {
  return (
    <div
      style={{
        padding: '10px 12px',
        borderRadius: 10,
        background: 'rgba(15, 23, 42, 0.65)',
        border: '1px solid rgba(148, 163, 184, 0.14)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
        }}
      >
        <span className="section-eyebrow" style={{ color: '#c4b5fd' }}>
          Galactic Rotation Curve
        </span>
        <span className="font-mono" style={{ fontSize: 10, color: '#94a3b8' }}>
          v(r) vs Radius
        </span>
      </div>
      <svg viewBox="0 0 280 112" style={{ width: '100%', height: 'auto', display: 'block' }}>
        {/* Grid lines */}
        <line x1="34" y1="14" x2="34" y2="92" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
        <line x1="34" y1="92" x2="268" y2="92" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
        <line
          x1="34"
          y1="40"
          x2="268"
          y2="40"
          stroke="rgba(148,163,184,0.12)"
          strokeDasharray="3 3"
        />

        {/* Expected Newtonian Keplerian Decline (visible stars only) */}
        <path
          d="M 34 92 Q 52 38, 78 44 T 155 68 T 264 81"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {/* Observed Flat Curve (Dark Matter Halo!) */}
        <path
          d="M 34 92 Q 52 36, 82 36 L 165 34 L 264 35"
          fill="none"
          stroke={darkMatterEnabled ? '#a78bfa' : '#38bdf8'}
          strokeWidth="2.6"
        />

        {/* Shaded dark matter gap */}
        {darkMatterEnabled && (
          <path
            d="M 82 36 L 165 34 L 264 35 L 264 81 Q 200 74, 155 68 Q 105 56, 82 44 Z"
            fill="rgba(167, 139, 250, 0.16)"
          />
        )}

        {/* Labels */}
        <text x="6" y="42" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">
          230
        </text>
        <text x="4" y="51" fill="#64748b" fontSize="7" fontFamily="JetBrains Mono">
          km/s
        </text>
        <text x="140" y="106" fill="#64748b" fontSize="8" fontFamily="JetBrains Mono" textAnchor="middle">
          Distance from Galactic Core →
        </text>
        <text
          x="262"
          y="27"
          fill={darkMatterEnabled ? '#c4b5fd' : '#7dd3fc'}
          fontSize="8.5"
          fontFamily="Inter"
          textAnchor="end"
          fontWeight="600"
        >
          Observed (with Dark Matter)
        </text>
        <text
          x="262"
          y="75"
          fill="#fbbf24"
          fontSize="8"
          fontFamily="Inter"
          textAnchor="end"
        >
          Visible Matter Only
        </text>
      </svg>
    </div>
  );
};
