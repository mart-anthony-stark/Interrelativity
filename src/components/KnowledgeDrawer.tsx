import React, { useRef } from 'react';
import { BookOpen, ChevronRight, Sparkles, X } from 'lucide-react';
import { COSMIC_OBJECTS, REALMS } from '../data/encyclopedia';
import { ViewportMode } from '../hooks/useViewport';
import { GalaxyId, SimState } from '../types/cosmos';
import { RotationCurveChart } from './RotationCurveChart';

interface KnowledgeDrawerProps {
  state: SimState;
  open: boolean;
  onToggleOpen: () => void;
  onSelectObject: (objectId: string) => void;
  viewportMode: ViewportMode;
  isTouch: boolean;
  hideReopenButton?: boolean;
}

const ACCENT_HEX: Record<string, string> = {
  cyan: '#38bdf8',
  amber: '#fbbf24',
  violet: '#c4b5fd',
  emerald: '#34d399',
  rose: '#fb7185',
};

export const KnowledgeDrawer: React.FC<KnowledgeDrawerProps> = ({
  state,
  open,
  onToggleOpen,
  onSelectObject,
  viewportMode,
  isTouch,
  hideReopenButton = false,
}) => {
  const realmInfo = REALMS.find((r) => r.id === state.realm)!;
  const activeObj =
    COSMIC_OBJECTS[state.selectedObjectId] || COSMIC_OBJECTS[realmInfo.defaultObjectId];

  const realmObjects = Object.values(COSMIC_OBJECTS).filter((o) => o.realm === state.realm);
  const isMobile = viewportMode === 'mobile';
  const swipeStartYRef = useRef<number | null>(null);

  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    if (!isMobile) return;
    swipeStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleHeaderTouchEnd = (e: React.TouchEvent) => {
    if (!isMobile || swipeStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? swipeStartYRef.current;
    if (endY - swipeStartYRef.current > 44) {
      onToggleOpen();
    }
    swipeStartYRef.current = null;
  };

  return (
    <>
      {!open && !hideReopenButton && (
        <button
          type="button"
          className="icon-btn primary drawer-reopen-btn hud-interactive"
          onClick={onToggleOpen}
        >
          <BookOpen size={14} />
          <span>Science Guide</span>
        </button>
      )}

      <aside
        className={`knowledge-drawer glass-panel-strong hud-interactive ${
          isMobile ? 'mobile-sheet' : ''
        } ${open ? '' : 'collapsed'}`}
      >
        {isMobile && (
          <div
            className="sheet-handle-area"
            onClick={onToggleOpen}
            onTouchStart={handleHeaderTouchStart}
            onTouchEnd={handleHeaderTouchEnd}
            role="button"
            tabIndex={0}
            aria-label="Close Science Guide"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onToggleOpen();
            }}
          >
            <span className="sheet-handle-pill" />
          </div>
        )}

        {/* Drawer Header */}
        <div
          className="drawer-header"
          onTouchStart={handleHeaderTouchStart}
          onTouchEnd={handleHeaderTouchEnd}
        >
          <div style={{ minWidth: 0 }}>
            <div className="section-eyebrow" style={{ color: activeObj.accentColor }}>
              {activeObj.category} · {realmInfo.scaleLabel}
            </div>
            <h2
              className="font-display"
              style={{ fontSize: isMobile ? 16 : 17, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}
            >
              {activeObj.name}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleOpen}
            title="Collapse Guide"
            aria-label="Collapse Guide"
            style={{ width: isMobile ? 34 : 30, height: isMobile ? 34 : 30, padding: 0, flexShrink: 0 }}
          >
            {isMobile ? <X size={16} /> : viewportMode === 'tablet' ? <ChevronRight size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {/* Scrollable Science Content */}
        <div className="drawer-scroll">
          {/* Quick-switch topics inside this realm */}
          {realmObjects.length > 1 && (
            <div className="chip-row">
              {realmObjects.map((obj) => (
                <button
                  key={obj.id}
                  type="button"
                  className={`chip-btn ${obj.id === activeObj.id ? 'active' : ''}`}
                  onClick={() => onSelectObject(obj.id)}
                >
                  {obj.name.split('(')[0].replace('The ', '').trim()}
                </button>
              ))}
            </div>
          )}

          <p style={{ fontSize: 13, lineHeight: 1.62, color: '#e2e8f0' }}>{activeObj.summary}</p>

          {/* Key Astrophysical Stats */}
          <div className="metric-grid">
            {activeObj.stats.map((st) => (
              <div key={st.label} className="metric-card">
                <div className="metric-label">{st.label}</div>
                <div
                  className="metric-value font-mono"
                  style={{ color: st.accent ? ACCENT_HEX[st.accent] : '#f8fafc', fontSize: 12 }}
                >
                  {st.value}
                </div>
              </div>
            ))}
          </div>

          {/* Galactic Rotation Curve when exploring Galaxies */}
          {state.realm === 'galaxies' && (
            <RotationCurveChart darkMatterEnabled={state.galaxy.showDarkMatterHalo} />
          )}

          {/* Deep-Dive Explanations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <span className="section-eyebrow">How It Works</span>
            {activeObj.deepDive.map((para, i) => (
              <p key={i} style={{ fontSize: 12.5, lineHeight: 1.6, color: '#cbd5e1' }}>
                {para}
              </p>
            ))}
          </div>

          {/* Space & Time / Relativity Connection */}
          <div
            style={{
              padding: '11px 12px',
              borderRadius: 11,
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.12), rgba(167, 139, 250, 0.12))',
              border: '1px solid rgba(125, 211, 252, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginBottom: 5,
                color: '#7dd3fc',
                fontSize: 11,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              <Sparkles size={13} />
              <span>Relativity &amp; Spacetime Link</span>
            </div>
            <p style={{ fontSize: 12, lineHeight: 1.58, color: '#e0f2fe' }}>
              {activeObj.relativityConnection}
            </p>
          </div>

          {/* Authentic Equations */}
          {activeObj.formulas && activeObj.formulas.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="section-eyebrow">Core Equations</span>
              {activeObj.formulas.map((f) => (
                <div key={f.label} className="formula-card">
                  <div style={{ fontSize: 10.5, color: '#94a3b8', textTransform: 'uppercase' }}>
                    {f.label}
                  </div>
                  <div className="formula-expr font-mono">{f.expression}</div>
                  <div style={{ fontSize: 11.5, lineHeight: 1.5, color: '#cbd5e1' }}>
                    {f.meaning}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Subtle interaction hint */}
          <div
            style={{
              fontSize: 11,
              color: '#64748b',
              borderTop: '1px solid rgba(148, 163, 184, 0.12)',
              paddingTop: 10,
            }}
          >
            {isTouch ? (
              <>
                Tip: Drag with one finger to orbit in 3D, pinch with two fingers to zoom, and tap
                luminous structures to inspect.
              </>
            ) : (
              <>
                Tip: Drag to orbit in 3D, scroll to zoom, click luminous structures to inspect, or
                press keys <span className="font-mono">1–5</span> to jump realms.
              </>
            )}
            {state.realm === 'galaxies' && (
              <span>
                {' '}
                Currently viewing:{' '}
                <strong style={{ color: '#94a3b8' }}>
                  {COSMIC_OBJECTS[state.galaxy.selectedGalaxy as GalaxyId].name}
                </strong>
                .
              </span>
            )}
          </div>
        </div>

        <footer className="drawer-footer">
          <span>
            Created by{' '}
            <a
              href="https://github.com/mart-anthony-stark"
              target="_blank"
              rel="noreferrer"
            >
              Mart Anthony Salazar
            </a>
          </span>
          <a
            href="https://github.com/mart-anthony-stark/Interrelativity"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </footer>
      </aside>
    </>
  );
};
