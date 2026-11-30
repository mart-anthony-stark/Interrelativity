import { useEffect, useState } from 'react';

export type ViewportMode = 'mobile' | 'tablet' | 'desktop';

export interface ViewportInfo {
  width: number;
  height: number;
  mode: ViewportMode;
  isCompactHeight: boolean;
  isTouch: boolean;
  /** True when controls and guide should not remain open simultaneously */
  exclusivePanels: boolean;
}

function readViewport(): ViewportInfo {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      mode: 'desktop',
      isCompactHeight: false,
      isTouch: false,
      exclusivePanels: false,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCompactHeight = height <= 520;
  const isTouch =
    window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  let mode: ViewportMode = 'desktop';
  if (width < 768 && !isCompactHeight) {
    mode = 'mobile';
  } else if (width < 1140 || isCompactHeight) {
    mode = 'tablet';
  }

  // On mobile, compact landscape phones, and portrait tablets (< 1024px),
  // keep ControlDock and KnowledgeDrawer mutually exclusive so the 3D scene stays clear.
  const exclusivePanels = mode === 'mobile' || isCompactHeight || width < 1024;

  return {
    width,
    height,
    mode,
    isCompactHeight,
    isTouch,
    exclusivePanels,
  };
}

export function useViewport(): ViewportInfo {
  const [viewport, setViewport] = useState<ViewportInfo>(readViewport);

  useEffect(() => {
    const update = () => setViewport(readViewport());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return viewport;
}
