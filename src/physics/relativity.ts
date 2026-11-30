/**
 * Authentic Special Relativity, General Relativity & Cosmology calculations.
 * Units are normalized cleanly for real-time telemetry and educational precision.
 */

export const SPEED_OF_LIGHT_KMS = 299792.458; // km/s

/** Special Relativity: Lorentz factor γ = 1 / sqrt(1 - β²) */
export function lorentzFactor(beta: number): number {
  const b = Math.min(Math.max(Math.abs(beta), 0), 0.9999);
  return 1 / Math.sqrt(1 - b * b);
}

/** Relativistic Doppler factor (approaching > 1 blueshift, receding < 1 redshift) */
export function relativisticDoppler(beta: number, cosTheta: number): number {
  const gamma = lorentzFactor(beta);
  // f_obs / f_emit = 1 / (γ (1 - β cos θ_obs))
  return 1 / (gamma * Math.max(0.02, 1 - beta * cosTheta));
}

/** Relativistic kinetic energy per rest-mass energy: (γ - 1) */
export function relativisticKineticRatio(beta: number): number {
  return lorentzFactor(beta) - 1;
}

/** General Relativity: Gravitational time dilation factor dτ/dt = sqrt(1 - r_s / r) */
export function gravitationalTimeDilation(radiusInRs: number): number {
  const r = Math.max(radiusInRs, 1.001);
  return Math.sqrt(1 - 1 / r);
}

/** Gravitational redshift z = 1 / sqrt(1 - r_s/r) - 1 */
export function gravitationalRedshift(radiusInRs: number): number {
  return 1 / gravitationalTimeDilation(radiusInRs) - 1;
}

/** Escape velocity as fraction of c: v_esc / c = sqrt(r_s / r) */
export function escapeVelocityC(radiusInRs: number): number {
  const r = Math.max(radiusInRs, 1.001);
  return Math.min(0.9999, Math.sqrt(1 / r));
}

/** Circular orbital velocity around Schwarzschild mass (v/c = sqrt(r_s / (2(r - r_s))) approx) */
export function orbitalVelocityC(radiusInRs: number): number {
  if (radiusInRs <= 1.5) return 0.999; // Inside photon sphere
  return Math.min(0.995, Math.sqrt(1 / (2 * (radiusInRs - 1))));
}

/** Map slider massSolarLog (0..3) into display mass label and normalized visual scale */
export function massProfileFromSlider(massSolarLog: number): {
  label: string;
  massDisplay: string;
  schwarzschildDisplay: string;
  wellDepth: number;
  horizonRadius: number;
} {
  if (massSolarLog < 0.7) {
    const solarMasses = Math.pow(10, massSolarLog * 0.5);
    return {
      label: 'Main-Sequence Star',
      massDisplay: `${solarMasses.toFixed(1)} M☉`,
      schwarzschildDisplay: `${(solarMasses * 2.95).toFixed(1)} km`,
      wellDepth: 2.2 + massSolarLog * 2.0,
      horizonRadius: 1.15 + massSolarLog * 0.35,
    };
  }
  if (massSolarLog < 1.5) {
    const solarMasses = 1.4 + (massSolarLog - 0.7) * 3.5;
    return {
      label: 'Neutron Star / Compact Remnant',
      massDisplay: `${solarMasses.toFixed(1)} M☉`,
      schwarzschildDisplay: `${(solarMasses * 2.95).toFixed(1)} km`,
      wellDepth: 3.6 + (massSolarLog - 0.7) * 3.0,
      horizonRadius: 1.4 + (massSolarLog - 0.7) * 0.65,
    };
  }
  if (massSolarLog < 2.3) {
    const solarMasses = Math.round(10 + Math.pow(10, (massSolarLog - 1.5) * 2.2));
    return {
      label: 'Stellar-Mass Black Hole',
      massDisplay: `${solarMasses.toLocaleString()} M☉`,
      schwarzschildDisplay: `${Math.round(solarMasses * 2.95).toLocaleString()} km`,
      wellDepth: 6.0 + (massSolarLog - 1.5) * 3.6,
      horizonRadius: 1.92 + (massSolarLog - 1.5) * 0.85,
    };
  }
  const millions = Math.round(Math.pow(10, (massSolarLog - 2.3) * 3.2) * 4.3);
  return {
    label: 'Supermassive Black Hole',
    massDisplay: `${millions >= 1000 ? `${(millions / 1000).toFixed(1)}B` : `${millions}M`} M☉`,
    schwarzschildDisplay: `${(millions * 0.02).toFixed(1)} AU`,
    wellDepth: 8.9 + (massSolarLog - 2.3) * 3.8,
    horizonRadius: 2.6 + (massSolarLog - 2.3) * 0.9,
  };
}

/** Cosmological model (flat ΛCDM approximation) from cosmic age in Gyr */
export function cosmologyAtEpoch(epochGyr: number): {
  scaleFactor: number;
  redshiftZ: number;
  eraName: string;
  cmbTempK: number;
  observableDiameterGly: number;
} {
  const t = Math.max(0.001, epochGyr);
  // Smooth ΛCDM-inspired scale factor normalized so a(13.8) = 1.0
  let a: number;
  if (t <= 13.8) {
    // Matter-dominated (~t^(2/3)) blending into dark energy acceleration
    const matterPart = Math.pow(t / 13.8, 0.66);
    const lambdaBoost = Math.exp(0.18 * (t / 13.8 - 1));
    a = Math.max(0.04, matterPart * lambdaBoost);
  } else {
    // Accelerated dark-energy exponential expansion
    a = Math.exp(0.068 * (t - 13.8));
  }

  const redshiftZ = Math.max(-0.85, 1 / a - 1);
  const cmbTempK = 2.725 / a;
  const observableDiameterGly = 93 * Math.pow(a, 0.72);

  let eraName = 'Dark-Energy Dominated Era';
  if (t < 0.05) eraName = 'Recombination & Cosmic Microwave Background';
  else if (t < 0.6) eraName = 'Cosmic Dawn (First Stars & Quasars)';
  else if (t < 4.0) eraName = 'Peak Star Formation (Cosmic Noon)';
  else if (t < 9.5) eraName = 'Matter-Dominated Web Assembly';
  else if (t <= 15.0) eraName = 'Present Accelerating Epoch';
  else eraName = 'Far-Future Dark Energy Isolation';

  return {
    scaleFactor: a,
    redshiftZ,
    eraName,
    cmbTempK,
    observableDiameterGly,
  };
}

/** Lorentz transformation of a 1+1D spacetime event (x, t) under boost beta */
export function lorentzTransform(
  x: number,
  t: number,
  beta: number
): { xPrime: number; tPrime: number } {
  const g = lorentzFactor(beta);
  return {
    xPrime: g * (x - beta * t),
    tPrime: g * (t - beta * x),
  };
}
