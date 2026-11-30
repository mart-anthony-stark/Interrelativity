import React, { useRef } from 'react';
import {
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { COSMIC_OBJECTS, GALAXY_ORDER, REALMS } from '../data/encyclopedia';
import { ViewportMode } from '../hooks/useViewport';
import {
  cosmologyAtEpoch,
  escapeVelocityC,
  gravitationalRedshift,
  gravitationalTimeDilation,
  lorentzFactor,
  lorentzTransform,
  massProfileFromSlider,
  SPEED_OF_LIGHT_KMS,
} from '../physics/relativity';
import { GalaxyId, LiveTelemetry, SimState } from '../types/cosmos';

interface ControlDockProps {
  state: SimState;
  telemetry: LiveTelemetry;
  onUpdateState: (updater: (prev: SimState) => SimState) => void;
  open: boolean;
  onToggleOpen: () => void;
  viewportMode: ViewportMode;
  hideReopenPill?: boolean;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  state,
  telemetry,
  onUpdateState,
  open,
  onToggleOpen,
  viewportMode,
  hideReopenPill = false,
}) => {
  const { realm } = state;
  const realmInfo = REALMS.find((r) => r.id === realm)!;
  const isMobile = viewportMode === 'mobile';
  const isCollapsible = viewportMode !== 'desktop';
  const swipeStartYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isMobile) return;
    swipeStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isMobile || swipeStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? swipeStartYRef.current;
    if (endY - swipeStartYRef.current > 44) {
      onToggleOpen();
    }
    swipeStartYRef.current = null;
  };

  const renderCollapseBtn = () =>
    isCollapsible ? (
      <button
        type="button"
        className="icon-btn dock-close-btn"
        onClick={onToggleOpen}
        title="Collapse Controls"
        aria-label="Collapse Controls"
      >
        {isMobile ? <X size={15} /> : <ChevronDown size={15} />}
      </button>
    ) : null;

  const renderRealmBody = () => {
    // ── REALM 1: UNIVERSES ───────────────────────────────────────────────────
    if (realm === 'universes') {
      const u = state.universe;
      const cosmo = cosmologyAtEpoch(u.epochGyr);

      return (
        <>
          <div className="dock-header-row" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
            <span className="section-eyebrow" style={{ color: '#c4b5fd' }}>
              Cosmology Controls
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className={`chip-btn ${u.autoExpand ? 'active' : ''}`}
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    universe: { ...s.universe, autoExpand: !s.universe.autoExpand },
                  }))
                }
              >
                {u.autoExpand ? 'Pause Time' : 'Animate Expansion'}
              </button>
              {renderCollapseBtn()}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>Cosmic Age (Epoch)</span>
              <span className="font-mono" style={{ fontSize: 12, color: '#c4b5fd', fontWeight: 600 }}>
                {u.epochGyr.toFixed(2)} Gyr
              </span>
            </div>
            <input
              type="range"
              className="cosmic-slider"
              style={{ ['--slider-accent' as string]: '#a78bfa' }}
              min={0.05}
              max={25}
              step={0.05}
              value={u.epochGyr}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  universe: { ...s.universe, epochGyr: parseFloat(e.target.value), autoExpand: false },
                }))
              }
            />
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 5 }}>{cosmo.eraName}</div>
          </div>

          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-label">Scale Factor a(t)</div>
              <div className="metric-value font-mono" style={{ color: '#c4b5fd' }}>
                {cosmo.scaleFactor.toFixed(2)}×
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Redshift (z)</div>
              <div className="metric-value font-mono" style={{ color: '#38bdf8' }}>
                {cosmo.redshiftZ >= 0 ? `+${cosmo.redshiftZ.toFixed(2)}` : cosmo.redshiftZ.toFixed(2)}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">CMB Temp</div>
              <div className="metric-value font-mono" style={{ color: '#fbbf24' }}>
                {cosmo.cmbTempK > 100
                  ? `${Math.round(cosmo.cmbTempK)} K`
                  : `${cosmo.cmbTempK.toFixed(2)} K`}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Horizon Span</div>
              <div className="metric-value font-mono" style={{ color: '#34d399' }}>
                {cosmo.observableDiameterGly.toFixed(1)} Gly
              </div>
            </div>
          </div>

          <div className="chip-row">
            <button
              type="button"
              className={`chip-btn ${u.showCosmicWeb ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  universe: { ...s.universe, showCosmicWeb: !s.universe.showCosmicWeb },
                }))
              }
            >
              Cosmic Web
            </button>
            <button
              type="button"
              className={`chip-btn ${u.showCmbHorizon ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  universe: { ...s.universe, showCmbHorizon: !s.universe.showCmbHorizon },
                }))
              }
            >
              CMB Horizon
            </button>
            <button
              type="button"
              className={`chip-btn ${u.showMultiverse ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  selectedObjectId: !s.universe.showMultiverse
                    ? 'multiverse-inflation'
                    : 'observable-universe',
                  universe: { ...s.universe, showMultiverse: !s.universe.showMultiverse },
                }))
              }
            >
              Multiverse Bubbles
            </button>
          </div>
        </>
      );
    }

    // ── REALM 2: GALAXIES ────────────────────────────────────────────────────
    if (realm === 'galaxies') {
      const g = state.galaxy;

      return (
        <>
          <div className="dock-header-row" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
            <span className="section-eyebrow" style={{ color: '#7dd3fc' }}>
              Galaxies Observatory
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <button
                type="button"
                className={`chip-btn ${g.viewMode === 'focus' ? 'active' : ''}`}
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    galaxy: { ...s.galaxy, viewMode: 'focus' },
                  }))
                }
              >
                Hero Focus
              </button>
              <button
                type="button"
                className={`chip-btn ${g.viewMode === 'cluster' ? 'active' : ''}`}
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    galaxy: { ...s.galaxy, viewMode: 'cluster' },
                  }))
                }
              >
                3D Cluster
              </button>
              {renderCollapseBtn()}
            </div>
          </div>

          <div className="chip-row">
            {GALAXY_ORDER.map((gid: GalaxyId) => {
              const info = COSMIC_OBJECTS[gid];
              return (
                <button
                  key={gid}
                  type="button"
                  className={`chip-btn ${g.selectedGalaxy === gid ? 'active' : ''}`}
                  onClick={() =>
                    onUpdateState((s) => ({
                      ...s,
                      selectedObjectId: gid,
                      galaxy: { ...s.galaxy, selectedGalaxy: gid },
                    }))
                  }
                >
                  {info.name.replace('The ', '').replace(' Galaxy (M104)', '').replace(' Galaxy (M51)', '')}
                </button>
              );
            })}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>Orbital Time-Lapse Speed</span>
              <span className="font-mono" style={{ fontSize: 12, color: '#38bdf8' }}>
                {g.rotationSpeed.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              className="cosmic-slider"
              style={{ ['--slider-accent' as string]: '#38bdf8' }}
              min={0}
              max={2.5}
              step={0.1}
              value={g.rotationSpeed}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  galaxy: { ...s.galaxy, rotationSpeed: parseFloat(e.target.value) },
                }))
              }
            />
          </div>

          <div className="chip-row">
            <button
              type="button"
              className={`chip-btn ${g.showDarkMatterHalo ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  galaxy: { ...s.galaxy, showDarkMatterHalo: !s.galaxy.showDarkMatterHalo },
                }))
              }
            >
              Dark Matter Halo (85% Mass)
            </button>
            <button
              type="button"
              className={`chip-btn ${g.showCoordinateGrid ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  galaxy: { ...s.galaxy, showCoordinateGrid: !s.galaxy.showCoordinateGrid },
                }))
              }
            >
              Galactic Polar Grid
            </button>
          </div>
        </>
      );
    }

    // ── REALM 3: GENERAL RELATIVITY ──────────────────────────────────────────
    if (realm === 'general-relativity') {
      const gr = state.gr;
      const massProf = massProfileFromSlider(gr.massSolarLog);
      const dilation = gravitationalTimeDilation(gr.probeRadiusRs);
      const redshift = gravitationalRedshift(gr.probeRadiusRs);
      const vEsc = escapeVelocityC(gr.probeRadiusRs);

      return (
        <>
          <div className="dock-header-row" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
            <span className="section-eyebrow" style={{ color: '#fbbf24' }}>
              General Relativity Lab
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="chip-btn active"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    selectedObjectId: 'gravitational-lensing',
                    gr: { ...s.gr, showLightRays: true, photonPulseCounter: s.gr.photonPulseCounter + 1 },
                  }))
                }
              >
                <Zap size={11} />
                Fire Photon Wave
              </button>
              {renderCollapseBtn()}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>Central Mass (Curvature)</span>
              <span className="font-mono" style={{ fontSize: 12, color: '#fbbf24', fontWeight: 600 }}>
                {massProf.massDisplay}
              </span>
            </div>
            <input
              type="range"
              className="cosmic-slider"
              style={{ ['--slider-accent' as string]: '#f59e0b' }}
              min={0.1}
              max={3.0}
              step={0.05}
              value={gr.massSolarLog}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  gr: { ...s.gr, massSolarLog: parseFloat(e.target.value) },
                }))
              }
            />
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
              {massProf.label} · r_s ≈ {massProf.schwarzschildDisplay}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>Probe Orbit Distance</span>
              <span className="font-mono" style={{ fontSize: 12, color: '#34d399', fontWeight: 600 }}>
                {gr.probeRadiusRs.toFixed(2)} r_s
              </span>
            </div>
            <input
              type="range"
              className="cosmic-slider"
              style={{ ['--slider-accent' as string]: '#34d399' }}
              min={1.08}
              max={10.0}
              step={0.02}
              value={gr.probeRadiusRs}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  gr: { ...s.gr, probeRadiusRs: parseFloat(e.target.value) },
                }))
              }
            />
          </div>

          {/* Live Gravitational Time Dilation Clocks */}
          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-label">Distant Clock (t)</div>
              <div className="metric-value font-mono" style={{ color: '#e2e8f0' }}>
                {telemetry.grDistantTime.toFixed(1)} s
              </div>
            </div>
            <div className="metric-card" style={{ borderColor: 'rgba(52, 211, 153, 0.35)' }}>
              <div className="metric-label">Probe Clock (τ)</div>
              <div className="metric-value font-mono" style={{ color: '#34d399' }}>
                {telemetry.grProbeTime.toFixed(1)} s
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Time Rate dτ/dt</div>
              <div className="metric-value font-mono" style={{ color: '#fbbf24' }}>
                {(dilation * 100).toFixed(1)}%
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Escape v / Redshift</div>
              <div className="metric-value font-mono" style={{ color: '#38bdf8' }}>
                {vEsc.toFixed(2)}c · z={redshift.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="chip-row">
            {(['fabric', 'volumetric', 'both'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`chip-btn ${gr.gridMode === mode ? 'active' : ''}`}
                onClick={() =>
                  onUpdateState((s) => ({ ...s, gr: { ...s.gr, gridMode: mode } }))
                }
              >
                {mode === 'fabric' ? '2D Well' : mode === 'volumetric' ? '3D Lattice' : '2D + 3D Grid'}
              </button>
            ))}
            <button
              type="button"
              className={`chip-btn ${gr.showLightRays ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  gr: { ...s.gr, showLightRays: !s.gr.showLightRays },
                }))
              }
            >
              Lensing Rays
            </button>
            <button
              type="button"
              className={`chip-btn ${gr.showAccretionDisk ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  gr: { ...s.gr, showAccretionDisk: !s.gr.showAccretionDisk },
                }))
              }
            >
              Accretion Disk
            </button>
          </div>
        </>
      );
    }

    // ── REALM 4: SPECIAL RELATIVITY ──────────────────────────────────────────
    if (realm === 'special-relativity') {
      const sr = state.sr;
      const gamma = lorentzFactor(sr.velocityC);
      const lengthPct = (1 / gamma) * 100;
      const speedKms = Math.round(sr.velocityC * SPEED_OF_LIGHT_KMS);

      return (
        <>
          <div className="dock-header-row" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
            <span className="section-eyebrow" style={{ color: '#22d3ee' }}>
              Special Relativity Lab
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>
                {speedKms.toLocaleString()} km/s
              </span>
              {renderCollapseBtn()}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>Spacecraft Velocity (v / c)</span>
              <span className="font-mono" style={{ fontSize: 13, color: '#22d3ee', fontWeight: 700 }}>
                {sr.velocityC.toFixed(3)} c
              </span>
            </div>
            <input
              type="range"
              className="cosmic-slider"
              style={{ ['--slider-accent' as string]: '#22d3ee' }}
              min={0}
              max={0.995}
              step={0.005}
              value={sr.velocityC}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  sr: { ...s.sr, velocityC: parseFloat(e.target.value) },
                }))
              }
            />
            <div className="chip-row" style={{ marginTop: 6 }}>
              {[0, 0.5, 0.866, 0.95, 0.99].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`chip-btn ${Math.abs(sr.velocityC - preset) < 0.01 ? 'active' : ''}`}
                  onClick={() =>
                    onUpdateState((s) => ({ ...s, sr: { ...s.sr, velocityC: preset } }))
                  }
                >
                  {preset === 0 ? 'Rest' : `${preset}c`}
                </button>
              ))}
            </div>
          </div>

          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-label">Lorentz Factor γ</div>
              <div className="metric-value font-mono" style={{ color: '#22d3ee' }}>
                {gamma.toFixed(2)}×
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Ship Length L / L₀</div>
              <div className="metric-value font-mono" style={{ color: '#f472b6' }}>
                {lengthPct.toFixed(1)}%
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Earth Twin Age</div>
              <div className="metric-value font-mono" style={{ color: '#e2e8f0' }}>
                +{telemetry.srEarthYears.toFixed(2)} yrs
              </div>
            </div>
            <div className="metric-card" style={{ borderColor: 'rgba(167, 139, 250, 0.35)' }}>
              <div className="metric-label">Traveler Twin Age</div>
              <div className="metric-value font-mono" style={{ color: '#c4b5fd' }}>
                +{telemetry.srShipYears.toFixed(2)} yrs
              </div>
            </div>
          </div>

          {/* Twin Paradox Alpha Centauri Simulation Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 10,
              background: 'rgba(15, 23, 42, 0.65)',
              border: '1px solid rgba(167, 139, 250, 0.24)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#e2e8f0' }}>
                Alpha Centauri Twin Trip
              </div>
              <div className="font-mono" style={{ fontSize: 10, color: '#94a3b8' }}>
                {telemetry.srTripPhase === 'idle'
                  ? '4.37 ly each way (8.74 ly total)'
                  : telemetry.srTripPhase === 'complete'
                    ? `Returned! Age gap: ${(telemetry.srEarthYears - telemetry.srShipYears).toFixed(2)} yrs`
                    : `${telemetry.srTripPhase.toUpperCase()} · ${telemetry.srDistanceLy.toFixed(2)} / 4.37 ly`}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
              <button
                type="button"
                className="chip-btn active"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    selectedObjectId: 'twin-paradox',
                    sr: {
                      ...s.sr,
                      velocityC: s.sr.velocityC < 0.2 ? 0.9 : s.sr.velocityC,
                      twinTripRunning: !s.sr.twinTripRunning,
                    },
                  }))
                }
              >
                {sr.twinTripRunning ? <Pause size={11} /> : <Play size={11} />}
                {sr.twinTripRunning ? 'Pause' : 'Launch'}
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    sr: {
                      ...s.sr,
                      twinTripRunning: false,
                      twinTripResetCounter: s.sr.twinTripResetCounter + 1,
                    },
                  }))
                }
                title="Reset Twin Paradox clocks"
              >
                <RotateCcw size={11} />
              </button>
            </div>
          </div>

          <div className="chip-row">
            <button
              type="button"
              className={`chip-btn ${sr.showLightClock ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  sr: { ...s.sr, showLightClock: !s.sr.showLightClock },
                }))
              }
            >
              3D Einstein Light Clocks
            </button>
            <button
              type="button"
              className={`chip-btn ${sr.showLengthGrid ? 'active' : ''}`}
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  sr: { ...s.sr, showLengthGrid: !s.sr.showLengthGrid },
                }))
              }
            >
              Contracted Light-Year Rings
            </button>
          </div>
        </>
      );
    }

    // ── REALM 5: 4D SPACETIME LIGHT CONE ─────────────────────────────────────
    const c = state.cone;
    const gamma = lorentzFactor(c.lorentzBeta);
    const evA = lorentzTransform(-6.5, 0, c.lorentzBeta);
    const evB = lorentzTransform(6.5, 0, c.lorentzBeta);

    let orderLabel = 'Simultaneous (t′A = t′B = 0)';
    if (c.lorentzBeta > 0.03) orderLabel = 'Event B happens BEFORE Event A!';
    else if (c.lorentzBeta < -0.03) orderLabel = 'Event A happens BEFORE Event B!';

    return (
      <>
        <div className="dock-header-row" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          <span className="section-eyebrow" style={{ color: '#f472b6' }}>
            Minkowski Spacetime Boost
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="font-mono" style={{ fontSize: 11, color: '#f472b6' }}>
              γ = {gamma.toFixed(2)}
            </span>
            {renderCollapseBtn()}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: '#cbd5e1' }}>Observer Velocity β = v / c</span>
            <span className="font-mono" style={{ fontSize: 13, color: '#f472b6', fontWeight: 700 }}>
              {c.lorentzBeta >= 0 ? `+${c.lorentzBeta.toFixed(2)}c` : `${c.lorentzBeta.toFixed(2)}c`}
            </span>
          </div>
          <input
            type="range"
            className="cosmic-slider"
            style={{ ['--slider-accent' as string]: '#f472b6' }}
            min={-0.82}
            max={0.82}
            step={0.02}
            value={c.lorentzBeta}
            onChange={(e) =>
              onUpdateState((s) => ({
                ...s,
                cone: { ...s.cone, lorentzBeta: parseFloat(e.target.value) },
              }))
            }
          />
          <div
            style={{
              marginTop: 7,
              padding: '6px 9px',
              borderRadius: 8,
              background: 'rgba(244, 114, 182, 0.12)',
              border: '1px solid rgba(244, 114, 182, 0.3)',
              fontSize: 11,
              color: '#fbcfe8',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={12} />
            <span>{orderLabel}</span>
          </div>
        </div>

        <div className="metric-grid">
          <div className="metric-card">
            <div className="metric-label" style={{ color: '#34d399' }}>
              Event A Time (ct′)
            </div>
            <div className="metric-value font-mono" style={{ color: '#34d399' }}>
              {evA.tPrime >= 0 ? `+${evA.tPrime.toFixed(2)}` : evA.tPrime.toFixed(2)}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label" style={{ color: '#fbbf24' }}>
              Event B Time (ct′)
            </div>
            <div className="metric-value font-mono" style={{ color: '#fbbf24' }}>
              {evB.tPrime >= 0 ? `+${evB.tPrime.toFixed(2)}` : evB.tPrime.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="chip-row">
          <button
            type="button"
            className={`chip-btn ${c.showSimultaneityPlanes ? 'active' : ''}`}
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                cone: { ...s.cone, showSimultaneityPlanes: !s.cone.showSimultaneityPlanes },
              }))
            }
          >
            Tilted "NOW" Plane
          </button>
          <button
            type="button"
            className={`chip-btn ${c.showHyperboloids ? 'active' : ''}`}
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                cone: { ...s.cone, showHyperboloids: !s.cone.showHyperboloids },
              }))
            }
          >
            Proper-Time Hyperboloids
          </button>
          <button
            type="button"
            className={`chip-btn ${c.showWorldlines ? 'active' : ''}`}
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                cone: { ...s.cone, showWorldlines: !s.cone.showWorldlines },
              }))
            }
          >
            Worldline
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                cone: { ...s.cone, lorentzBeta: 0 },
              }))
            }
          >
            Reset β=0
          </button>
        </div>
      </>
    );
  };

  return (
    <>
      {!open && viewportMode === 'tablet' && !hideReopenPill && (
        <button
          type="button"
          className="icon-btn primary dock-reopen-btn hud-interactive"
          onClick={onToggleOpen}
        >
          <span
            className="realm-dot"
            style={{ backgroundColor: realmInfo.accent, boxShadow: `0 0 8px ${realmInfo.accent}` }}
          />
          <SlidersHorizontal size={14} />
          <span>Lab Controls</span>
        </button>
      )}

      <section
        className={`control-dock glass-panel hud-interactive ${
          isMobile ? 'mobile-sheet' : ''
        } ${open ? '' : 'collapsed'}`}
      >
        {isMobile && (
          <div
            className="sheet-handle-area"
            onClick={onToggleOpen}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            role="button"
            tabIndex={0}
            aria-label="Close Lab Controls"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onToggleOpen();
            }}
          >
            <span className="sheet-handle-pill" />
          </div>
        )}
        <div className="control-dock-body">{renderRealmBody()}</div>
      </section>
    </>
  );
};
