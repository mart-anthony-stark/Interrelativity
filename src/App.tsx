import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EyeOff, MousePointerClick } from 'lucide-react';
import { ambientAudio } from './audio/ambientAudio';
import { ControlDock } from './components/ControlDock';
import { KnowledgeDrawer } from './components/KnowledgeDrawer';
import { TopNav } from './components/TopNav';
import { TourOverlay } from './components/TourOverlay';
import { COSMIC_OBJECTS, GALAXY_ORDER, REALMS, TOUR_STOPS } from './data/encyclopedia';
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

  const [state, setState] = useState<SimState>(INITIAL_STATE);
  const [telemetry, setTelemetry] = useState<LiveTelemetry>(INITIAL_TELEMETRY);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);

  const handleSelectObject = useCallback((objectId: string) => {
    const obj = COSMIC_OBJECTS[objectId];
    if (!obj) return;
    setDrawerOpen(true);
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
    setDrawerOpen(true);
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

  return (
    <main style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* Full-viewport 3D WebGL Canvas */}
      <div ref={hostRef} className="cosmos-canvas-host" />

      {/* Interactive Observatory HUD */}
      {!cinemaMode && (
        <div className="hud-overlay">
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
          />

          {/* Live 3D Hover Tooltip */}
          {telemetry.hoveredLabel && (
            <div className="hover-pill glass-panel">
              <MousePointerClick size={13} color="#38bdf8" />
              <span>{telemetry.hoveredLabel}</span>
              <span style={{ color: '#94a3b8', fontSize: 11 }}>· Click to inspect</span>
            </div>
          )}

          {/* Bottom-Left Interactive Physics Lab Controls */}
          <ControlDock state={state} telemetry={telemetry} onUpdateState={setState} />

          {/* Right-Side Collapsible Astrophysics Guide */}
          <KnowledgeDrawer
            state={state}
            open={drawerOpen}
            onToggleOpen={() => setDrawerOpen((o) => !o)}
            onSelectObject={handleSelectObject}
          />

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
          <span>Exit Cinema Mode (H)</span>
        </button>
      )}
    </main>
  );
}

export default App;
