import React, { useEffect, useRef } from 'react';
import {
  Compass,
  Eye,
  Orbit,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { REALMS } from '../data/encyclopedia';
import { ViewportMode } from '../hooks/useViewport';
import { RealmId } from '../types/cosmos';

interface TopNavProps {
  activeRealm: RealmId;
  onSelectRealm: (realm: RealmId) => void;
  tourActive: boolean;
  onToggleTour: () => void;
  audioOn: boolean;
  onToggleAudio: () => void;
  onResetCamera: () => void;
  onEnterCinema: () => void;
  viewportMode: ViewportMode;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeRealm,
  onSelectRealm,
  tourActive,
  onToggleTour,
  audioOn,
  onToggleAudio,
  onResetCamera,
  onEnterCinema,
  viewportMode,
}) => {
  const tabRefs = useRef<Partial<Record<RealmId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const activeBtn = tabRefs.current[activeRealm];
    if (activeBtn && viewportMode !== 'desktop') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeRealm, viewportMode]);

  return (
    <header className="top-nav glass-panel hud-interactive">
      <div className="brand-cluster">
        <div className="brand-orb">
          <Orbit size={viewportMode === 'mobile' ? 16 : 18} color="#ffffff" />
        </div>
        <div>
          <div className="brand-title font-display">INTERRELATIVITY</div>
          <div className="brand-sub">3D Cosmos, Galaxies &amp; Spacetime Lab</div>
        </div>
      </div>

      <nav className="realm-tabs" aria-label="Cosmic Realms">
        {REALMS.map((realm, index) => {
          const isActive = realm.id === activeRealm;
          return (
            <button
              key={realm.id}
              ref={(el) => {
                tabRefs.current[realm.id] = el;
              }}
              type="button"
              className={`realm-tab ${isActive ? 'active' : ''}`}
              style={{ ['--tab-accent' as string]: realm.accent }}
              onClick={() => onSelectRealm(realm.id)}
              title={`${realm.title} (Key ${index + 1})`}
            >
              <span
                className="realm-dot"
                style={{
                  backgroundColor: realm.accent,
                  boxShadow: isActive ? `0 0 10px ${realm.accent}` : 'none',
                }}
              />
              <span>{realm.shortTitle}</span>
            </button>
          );
        })}
      </nav>

      <div className="nav-actions">
        <button
          type="button"
          className={`icon-btn primary tour-trigger-btn ${tourActive ? 'active' : ''}`}
          onClick={onToggleTour}
          title="Launch 8-Chapter Guided Cosmic Tour"
        >
          <Compass size={14} />
          <span className="tour-label-full">{tourActive ? 'Tour Active' : 'Guided Tour'}</span>
          <span className="tour-label-short">{tourActive ? 'Tour' : 'Tour'}</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onResetCamera}
          title="Reset Camera View (R)"
          aria-label="Reset camera"
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          className={`icon-btn ${audioOn ? 'active' : ''}`}
          onClick={onToggleAudio}
          title={audioOn ? 'Mute Ambient Space Audio' : 'Enable Ambient Space Audio'}
          aria-label="Toggle ambient audio"
        >
          {audioOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onEnterCinema}
          title="Cinema Mode — Hide HUD (H)"
          aria-label="Enter Cinema Mode"
        >
          <Eye size={14} />
        </button>
      </div>
    </header>
  );
};
