import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, EyeOff, MousePointerClick, SlidersHorizontal } from 'lucide-react';
import { ambientAudio } from './audio/ambientAudio';
import { ControlDock } from './components/ControlDock';
import { KnowledgeDrawer } from './components/KnowledgeDrawer';
import { TopNav } from './components/TopNav';
import { TourOverlay } from './components/TourOverlay';
import { COSMIC_OBJECTS, GALAXY_ORDER, REALMS, TOUR_STOPS } from './data/encyclopedia';
import { useViewport } from './hooks/useViewport';
import { CosmosEngine } from './scene/CosmosEngine';
import { GalaxyId, LiveTelemetry, RealmId, SimState } from './types/cosmos';

const INITIAL_STATE: SimState = {
  realm: 'universes',
  selectedObjectId: 'observable-universe',
  universe: {
    epochGyr: 13.8,
    showMultiverse: true,
    showCosmicWeb: true,
    showCmbHorizon: true,
    autoExpand: false,
  },
  galaxy: {
    selectedGalaxy: 'milky-way',
    showDarkMatterHalo: true,
    showCoordinateGrid: true,
    rotationSpeed: 1.0,
    viewMode: 'focus',
  },
  gr: {
    massSolarLog: 2.55,
    probeRadiusRs: 2.35,
    gridMode: 'both',
    showLightRays: true,
    showAccretionDisk: true,
    simRunning: true,
    photonPulseCounter: 0,
  },
  sr: {
    velocityC: 0.72,
    showLightClock: true,
    showLengthGrid: true,
    twinTripRunning: false,
    twinTripResetCounter: 0,
  },
  cone: {
    lorentzBeta: 0.45,
    showSimultaneityPlanes: true,
    showHyperboloids: true,
    showWorldlines: true,
    animateLightPulse: true,
  },
};

const INITIAL_TELEMETRY: LiveTelemetry = {
  grDistantTime: 0,
  grProbeTime: 0,
  srEarthYears: 0,
  srShipYears: 0,
  srDistanceLy: 0,
  srTripPhase: 'idle',
  hoveredLabel: null,
};

export function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CosmosEngine | null>(null);
  const viewport = useViewport();
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const [state, setState] = useState<SimState>(INITIAL_STATE);
  const [telemetry, setTelemetry] = useState<LiveTelemetry>(INITIAL_TELEMETRY);
  const [drawerOpen, setDrawerOpen] = useState(() => viewport.mode === 'desktop');
  const [controlsOpen, setControlsOpen] = useState(
    () => viewport.mode === 'desktop' || (viewport.mode === 'tablet' && !viewport.isCompactHeight)
  );
  const [cinemaMode, setCinemaMode] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);

  const prevLayoutKeyRef = useRef(`${viewport.mode}:${viewport.isCompactHeight}`);
  useEffect(() => {
    const nextKey = `${viewport.mode}:${viewport.isCompactHeight}`;
    if (prevLayoutKeyRef.current === nextKey) return;
    prevLayoutKeyRef.current = nextKey;

    if (viewport.mode === 'mobile' || viewport.isCompactHeight) {
      setDrawerOpen(false);
      setControlsOpen(false);
    } else if (viewport.mode === 'tablet') {
      setControlsOpen(true);
      setDrawerOpen(false);
    } else {
      setControlsOpen(true);
      setDrawerOpen(true);
    }
  }, [viewport.mode, viewport.isCompactHeight]);

  const handleToggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next && viewportRef.current.exclusivePanels) {
        setControlsOpen(false);
      }
      return next;
    });
  }, []);

  const handleToggleControls = useCallback(() => {
    setControlsOpen((prev) => {
      const next = !prev;
      if (next && viewportRef.current.exclusivePanels) {
        setDrawerOpen(false);
      }
      return next;
    });
  }, []);

  const handleSelectObject = useCallback((objectId: string) => {
    const obj = COSMIC_OBJECTS[objectId];
    if (!obj) return;
    setDrawerOpen(true);
    if (viewportRef.current.exclusivePanels) {
      setControlsOpen(false);
    }
    setState((prev) => {
      const next: SimState = {
        ...prev,
        realm: obj.realm,
        selectedObjectId: objectId,
      };
      if (obj.realm === 'galaxies' && GALAXY_ORDER.includes(objectId as GalaxyId)) {
        next.galaxy = { ...prev.galaxy, selectedGalaxy: objectId as GalaxyId };
      }
      return next;
    });
  }, []);

  // Initialize Three.js WebGL Engine once
  useEffect(() => {
    if (!hostRef.current) return;
    const engine = new CosmosEngine(hostRef.current, INITIAL_STATE, {
      onSelectObject: handleSelectObject,
      onTelemetry: (t) => setTelemetry(t),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleSelectObject]);

  // Push React state updates into Three.js Engine
  useEffect(() => {
    engineRef.current?.updateState(state);
  }, [state]);

  // Optional auto-expansion animation in Universes realm
  useEffect(() => {
    if (state.realm !== 'universes' || !state.universe.autoExpand) return;
    const id = window.setInterval(() => {
      setState((prev) => {
        const nextEpoch = prev.universe.epochGyr + 0.14;
        return {
          ...prev,
          universe: {
            ...prev.universe,
            epochGyr: nextEpoch > 25 ? 0.1 : nextEpoch,
          },
        };
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [state.realm, state.universe.autoExpand]);

  const applyTourStop = useCallback((index: number) => {
    const stop = TOUR_STOPS[index];
    if (!stop) return;
    setTourStep(index);
    const vp = viewportRef.current;
    if (vp.mode === 'desktop') {
      setDrawerOpen(true);
    } else if (vp.mode === 'mobile') {
      setDrawerOpen(false);
      setControlsOpen(false);
    } else {
      // Tablet: collapse side panels so TourOverlay has unobstructed bottom space
      setControlsOpen(false);
      setDrawerOpen(false);
    }
    setState((prev) => ({
      ...prev,
      realm: stop.realm,
      selectedObjectId: stop.objectId,
      universe: { ...prev.universe, ...(stop.patch?.universe ?? {}) },
      galaxy: { ...prev.galaxy, ...(stop.patch?.galaxy ?? {}) },
      gr: { ...prev.gr, ...(stop.patch?.gr ?? {}) },
      sr: { ...prev.sr, ...(stop.patch?.sr ?? {}) },
      cone: { ...prev.cone, ...(stop.patch?.cone ?? {}) },
    }));
  }, []);

  const handleSelectRealm = useCallback((realm: RealmId) => {
    const cfg = REALMS.find((r) => r.id === realm)!;
    setState((prev) => ({
      ...prev,
      realm,
      selectedObjectId:
        realm === 'galaxies' ? prev.galaxy.selectedGalaxy : cfg.defaultObjectId,
    }));
  }, []);

  // Keyboard shortcuts: 1-5 realms, H cinema mode, R reset camera
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '5') {
        const idx = parseInt(e.key, 10) - 1;
        if (REALMS[idx]) handleSelectRealm(REALMS[idx].id);
      } else if (e.key.toLowerCase() === 'h') {
        setCinemaMode((c) => !c);
      } else if (e.key.toLowerCase() === 'r') {
        engineRef.current?.resetCamera();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectRealm]);

  const activeRealmInfo = REALMS.find((r) => r.id === state.realm)!;
  const activeObjectInfo =
    COSMIC_OBJECTS[state.selectedObjectId] || COSMIC_OBJECTS[activeRealmInfo.defaultObjectId];
  const activeObjectShortName = activeObjectInfo.name
    .split('(')[0]
    .replace('The ', '')
    .trim();

  return (
    <main className="app-viewport">
      {/* Full-viewport 3D WebGL Canvas */}
      <div ref={hostRef} className="cosmos-canvas-host" />

      {/* Interactive Observatory HUD */}
      {!cinemaMode && (
        <div
          className={`hud-overlay mode-${viewport.mode} ${
            viewport.isCompactHeight ? 'compact-height' : ''
          }`}
        >
          <TopNav
            activeRealm={state.realm}
            onSelectRealm={(r) => {
              setTourStep(null);
              handleSelectRealm(r);
            }}
            tourActive={tourStep !== null}
            onToggleTour={() => {
              if (tourStep !== null) setTourStep(null);
              else applyTourStop(0);
            }}
            audioOn={audioOn}
            onToggleAudio={() => setAudioOn(ambientAudio.toggle())}
            onResetCamera={() => engineRef.current?.resetCamera()}
            onEnterCinema={() => setCinemaMode(true)}
            viewportMode={viewport.mode}
          />

          {/* Live 3D Hover Tooltip (pointer devices only) */}
          {telemetry.hoveredLabel && !viewport.isTouch && (
            <div className="hover-pill glass-panel">
              <MousePointerClick size={13} color="#38bdf8" />
              <span>{telemetry.hoveredLabel}</span>
              <span style={{ color: '#94a3b8', fontSize: 11 }}>· Click to inspect</span>
            </div>
          )}

          {/* Bottom-Left Interactive Physics Lab Controls (Bottom Sheet on Mobile) */}
          <ControlDock
            state={state}
            telemetry={telemetry}
            onUpdateState={setState}
            open={controlsOpen}
            onToggleOpen={handleToggleControls}
            viewportMode={viewport.mode}
            hideReopenPill={tourStep !== null && viewport.exclusivePanels}
          />

          {/* Right-Side Collapsible Astrophysics Guide (Bottom Sheet on Mobile) */}
          <KnowledgeDrawer
            state={state}
            open={drawerOpen}
            onToggleOpen={handleToggleDrawer}
            onSelectObject={handleSelectObject}
            viewportMode={viewport.mode}
            isTouch={viewport.isTouch}
            hideReopenButton={viewport.mode === 'mobile'}
          />

          {/* Mobile Floating Bottom Bar when sheets and tour are closed */}
          {viewport.mode === 'mobile' && !controlsOpen && !drawerOpen && tourStep === null && (
            <div className="mobile-bottom-bar glass-panel-strong hud-interactive">
              <button
                type="button"
                className="mobile-bar-btn"
                onClick={handleToggleControls}
              >
                <span
                  className="realm-dot"
                  style={{
                    backgroundColor: activeRealmInfo.accent,
                    boxShadow: `0 0 8px ${activeRealmInfo.accent}`,
                  }}
                />
                <SlidersHorizontal size={15} />
                <span>Controls</span>
              </button>
              <span className="mobile-bar-divider" aria-hidden="true" />
              <button
                type="button"
                className="mobile-bar-btn primary"
                onClick={handleToggleDrawer}
              >
                <BookOpen size={15} />
                <span className="mobile-bar-guide-text">{activeObjectShortName}</span>
              </button>
            </div>
          )}

          {/* Subtle Author Credit Pill when Tour is closed */}
          {tourStep === null && (
            <a
              href="https://github.com/mart-anthony-stark"
              target="_blank"
              rel="noreferrer"
              className="author-credit-pill glass-panel hud-interactive"
              aria-label="Created by Mart Anthony Salazar"
            >
              <span>Built by</span>
              <strong>Mart Anthony Salazar</strong>
            </a>
          )}

          {/* Optional Guided Cosmic Tour Bar */}
          {tourStep !== null && (
            <TourOverlay
              stepIndex={tourStep}
              onPrev={() => applyTourStop(Math.max(0, tourStep - 1))}
              onNext={() => {
                if (tourStep >= TOUR_STOPS.length - 1) setTourStep(null);
                else applyTourStop(tourStep + 1);
              }}
              onClose={() => setTourStep(null)}
              viewportMode={viewport.mode}
              onOpenGuide={handleToggleDrawer}
            />
          )}
        </div>
      )}

      {/* Cinema Mode Exit Pill */}
      {cinemaMode && (
        <button
          type="button"
          className="icon-btn primary cinema-exit hud-interactive"
          onClick={() => setCinemaMode(false)}
        >
          <EyeOff size={14} />
          <span>{viewport.isTouch ? 'Exit Cinema' : 'Exit Cinema Mode (H)'}</span>
        </button>
      )}
    </main>
  );
}

export default App;
