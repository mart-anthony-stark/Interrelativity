export type RealmId =
  | 'universes'
  | 'galaxies'
  | 'general-relativity'
  | 'special-relativity'
  | 'spacetime-cone';

export type GalaxyId = 'milky-way' | 'andromeda' | 'sombrero' | 'm87' | 'whirlpool';

export interface FormulaItem {
  label: string;
  expression: string;
  meaning: string;
}

export interface StatItem {
  label: string;
  value: string;
  accent?: 'cyan' | 'amber' | 'violet' | 'emerald' | 'rose';
}

export interface CosmicObjectInfo {
  id: string;
  realm: RealmId;
  name: string;
  subtitle: string;
  category: string;
  summary: string;
  deepDive: string[];
  relativityConnection: string;
  stats: StatItem[];
  formulas?: FormulaItem[];
  accentColor: string;
}

export interface RealmConfig {
  id: RealmId;
  shortTitle: string;
  title: string;
  scaleLabel: string;
  tagline: string;
  accent: string;
  defaultObjectId: string;
}

export interface UniverseParams {
  epochGyr: number; // 0.01 to 25 Gyr (present = 13.8)
  showMultiverse: boolean;
  showCosmicWeb: boolean;
  showCmbHorizon: boolean;
  autoExpand: boolean;
}

export interface GalaxyParams {
  selectedGalaxy: GalaxyId;
  showDarkMatterHalo: boolean;
  showCoordinateGrid: boolean;
  rotationSpeed: number; // 0 to 2.5
  viewMode: 'focus' | 'cluster';
}

export interface GeneralRelativityParams {
  massSolarLog: number; // log10 mass proxy: 0 (Sun-like) to 3 (Gargantua SMBH)
  probeRadiusRs: number; // 1.15 to 12 Schwarzschild radii
  gridMode: 'fabric' | 'volumetric' | 'both';
  showLightRays: boolean;
  showAccretionDisk: boolean;
  simRunning: boolean;
  photonPulseCounter: number;
}

export interface SpecialRelativityParams {
  velocityC: number; // 0.00 to 0.995
  showLightClock: boolean;
  showLengthGrid: boolean;
  twinTripRunning: boolean;
  twinTripResetCounter: number;
}

export interface SpacetimeConeParams {
  lorentzBeta: number; // -0.85 to +0.85
  showSimultaneityPlanes: boolean;
  showHyperboloids: boolean;
  showWorldlines: boolean;
  animateLightPulse: boolean;
}

export interface SimState {
  realm: RealmId;
  selectedObjectId: string;
  universe: UniverseParams;
  galaxy: GalaxyParams;
  gr: GeneralRelativityParams;
  sr: SpecialRelativityParams;
  cone: SpacetimeConeParams;
}

export interface LiveTelemetry {
  // General relativity clocks
  grDistantTime: number;
  grProbeTime: number;
  // Special relativity Twin Paradox
  srEarthYears: number;
  srShipYears: number;
  srDistanceLy: number;
  srTripPhase: 'idle' | 'outbound' | 'inbound' | 'complete';
  // Hover info
  hoveredLabel: string | null;
}

export interface TourStop {
  id: string;
  title: string;
  chapter: string;
  realm: RealmId;
  objectId: string;
  narration: string;
  insight: string;
  patch?: Partial<{
    universe: Partial<UniverseParams>;
    galaxy: Partial<GalaxyParams>;
    gr: Partial<GeneralRelativityParams>;
    sr: Partial<SpecialRelativityParams>;
    cone: Partial<SpacetimeConeParams>;
  }>;
}
