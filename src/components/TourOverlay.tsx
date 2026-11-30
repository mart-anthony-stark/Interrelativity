import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NEURAL_VOICES, NeuralNarratorId, tourNarrator } from '../audio/tourNarrator';
import { TOUR_STOPS } from '../data/encyclopedia';
import { ViewportMode } from '../hooks/useViewport';

interface TourOverlayProps {
  stepIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  viewportMode: ViewportMode;
  onOpenGuide?: () => void;
}

export const TourOverlay: React.FC<TourOverlayProps> = ({
  stepIndex,
  onPrev,
  onNext,
  onClose,
  viewportMode,
  onOpenGuide,
}) => {
  const stop = TOUR_STOPS[stepIndex];
  const progress = ((stepIndex + 1) / TOUR_STOPS.length) * 100;

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<NeuralNarratorId>('andrew');
  const [rate, setRate] = useState<number>(1.0);

  const autoAdvanceTimerRef = useRef<number | null>(null);
  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;

  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;

  const clearAutoTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const playCurrentStop = useCallback(
    (overrideVoice?: NeuralNarratorId, overrideRate?: number) => {
      clearAutoTimer();
      setIsPaused(false);

      tourNarrator.speakTrack({
        stopId: stop.id,
        fallbackText: `${stop.title}. ${stop.narration} ${stop.insight}`,
        voiceId: overrideVoice ?? selectedVoice,
        rate: overrideRate ?? rate,
        onStart: () => {
          setIsSpeaking(true);
          setIsPaused(false);
        },
        onEnd: () => {
          setIsSpeaking(false);
          setIsPaused(false);
          if (autoAdvanceRef.current && stepIndex < TOUR_STOPS.length - 1) {
            autoAdvanceTimerRef.current = window.setTimeout(() => {
              onNextRef.current();
            }, 1300);
          }
        },
        onError: () => {
          setIsSpeaking(false);
          setIsPaused(false);
        },
      });
    },
    [clearAutoTimer, rate, selectedVoice, stepIndex, stop.id, stop.insight, stop.narration, stop.title]
  );

  // Automatically narrate whenever chapter or selected narrator voice changes
  useEffect(() => {
    clearAutoTimer();
    if (!voiceEnabled) {
      tourNarrator.stop();
      setIsSpeaking(false);
      setIsPaused(false);
      return;
    }

    playCurrentStop();

    return () => {
      clearAutoTimer();
      tourNarrator.stop();
    };
  }, [stepIndex, voiceEnabled, selectedVoice, playCurrentStop, clearAutoTimer]);

  // Stop audio cleanly on unmount
  useEffect(() => {
    return () => {
      clearAutoTimer();
      tourNarrator.stop();
    };
  }, [clearAutoTimer]);

  const handleTogglePlayPause = () => {
    if (!voiceEnabled) {
      setVoiceEnabled(true);
      return;
    }
    if (isSpeaking && !isPaused) {
      tourNarrator.pause();
      setIsPaused(true);
    } else if (isSpeaking && isPaused) {
      tourNarrator.resume();
      setIsPaused(false);
    } else {
      playCurrentStop();
    }
  };

  return (
    <div className="tour-overlay glass-panel-strong hud-interactive">
      {/* Progress Bar */}
      <div
        style={{
          height: 3,
          borderRadius: 99,
          background: 'rgba(148, 163, 184, 0.18)',
          overflow: 'hidden',
          marginBottom: 10,
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #38bdf8, #a78bfa, #f472b6)',
            transition: 'width 0.35s ease',
          }}
        />
      </div>

      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 6,
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 10.5,
              fontWeight: 600,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: '#7dd3fc',
            }}
          >
            <Compass size={12} />
            <span>{stop.chapter}</span>
            {isSpeaking && !isPaused && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '2px 7px',
                  borderRadius: 99,
                  background: 'rgba(56, 189, 248, 0.14)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  fontSize: 9.5,
                  color: '#bae6fd',
                }}
              >
                <span className="voice-wave" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
                Narrating
              </span>
            )}
          </div>
          <h3
            className="font-display"
            style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}
          >
            {stop.title}
          </h3>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            tourNarrator.stop();
            onClose();
          }}
          style={{ width: 28, height: 28, padding: 0 }}
          aria-label="Close guided tour"
        >
          <X size={14} />
        </button>
      </div>

      <div className="tour-copy-scroll">
        <p style={{ fontSize: 12.5, lineHeight: 1.58, color: '#e2e8f0', marginBottom: 7 }}>
          {stop.narration}
        </p>

        <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 10 }}>{stop.insight}</div>
      </div>

      {/* Neural Voice & Speed Settings Strip */}
      {showVoiceSettings && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            padding: '8px 10px',
            marginBottom: 10,
            borderRadius: 10,
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>Narrator:</span>
            <select
              className="voice-select"
              value={selectedVoice}
              onChange={(e) => {
                const nextVoice = e.target.value as NeuralNarratorId;
                setSelectedVoice(nextVoice);
              }}
              aria-label="Studio narrator voice"
            >
              {NEURAL_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 11, color: '#94a3b8', marginRight: 2 }}>Speed:</span>
            {[0.85, 1.0, 1.15].map((r) => (
              <button
                key={r}
                type="button"
                className={`chip-btn ${Math.abs(rate - r) < 0.02 ? 'active' : ''}`}
                onClick={() => {
                  setRate(r);
                  tourNarrator.setRate(r);
                }}
              >
                {r.toFixed(2).replace('.00', '.0')}×
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Controls Row: Voice Controls + Chapter Nav */}
      <div className="tour-controls-row">
        <div className="tour-voice-group">
          <button
            type="button"
            className={`icon-btn ${voiceEnabled ? 'active' : ''}`}
            style={{ height: 30, padding: '0 9px' }}
            onClick={() => {
              if (voiceEnabled) {
                tourNarrator.stop();
                setVoiceEnabled(false);
              } else {
                setVoiceEnabled(true);
              }
            }}
            title={voiceEnabled ? 'Mute Tour Voice' : 'Enable Tour Voice'}
            aria-label={voiceEnabled ? 'Mute tour voice' : 'Enable tour voice'}
          >
            {voiceEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span className="tour-voice-label">{voiceEnabled ? 'Voice On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ height: 30, padding: '0 8px' }}
            onClick={handleTogglePlayPause}
            title={isSpeaking && !isPaused ? 'Pause Narration' : 'Play / Resume Narration'}
            aria-label={isSpeaking && !isPaused ? 'Pause narration' : 'Play narration'}
          >
            {isSpeaking && !isPaused ? <Pause size={13} /> : <Play size={13} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ height: 30, padding: '0 8px' }}
            onClick={() => {
              setVoiceEnabled(true);
              playCurrentStop();
            }}
            title="Replay Chapter Narration"
            aria-label="Replay narration"
          >
            <RotateCcw size={12} />
          </button>

          <button
            type="button"
            className={`icon-btn ${autoAdvance ? 'active' : ''}`}
            style={{ height: 30, padding: '0 8px' }}
            onClick={() => setAutoAdvance((a) => !a)}
            title="Auto-Advance to next chapter after narration finishes"
          >
            <FastForward size={12} />
            <span className="tour-auto-label">Auto</span>
          </button>

          <button
            type="button"
            className={`icon-btn ${showVoiceSettings ? 'active' : ''}`}
            style={{ height: 30, padding: '0 8px' }}
            onClick={() => setShowVoiceSettings((s) => !s)}
            title="Choose Studio Narrator Voice & Speed"
            aria-label="Voice settings"
          >
            <SlidersHorizontal size={12} />
          </button>

          {viewportMode === 'mobile' && onOpenGuide && (
            <button
              type="button"
              className="icon-btn"
              style={{ height: 30, padding: '0 8px' }}
              onClick={onOpenGuide}
              title="Open Science Guide"
              aria-label="Open Science Guide"
            >
              <BookOpen size={12} />
            </button>
          )}
        </div>

        <div className="tour-nav-group">
          <button
            type="button"
            className="icon-btn"
            onClick={onPrev}
            disabled={stepIndex === 0}
            style={{ height: 30, opacity: stepIndex === 0 ? 0.4 : 1 }}
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>
          <button
            type="button"
            className="icon-btn primary"
            style={{ height: 30 }}
            onClick={onNext}
          >
            <span>{stepIndex === TOUR_STOPS.length - 1 ? 'Finish' : 'Next'}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
