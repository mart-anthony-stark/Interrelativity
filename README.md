# Interrelativity

An interactive 3D astrophysics and relativity sandbox built with Three.js, React, and TypeScript. It visualizes cosmological expansion, galactic dynamics, spacetime curvature, relativistic time dilation, and Minkowski causality in a single WebGL canvas with live telemetry.

## Scenes

The app is split into five 3D scenes, each with its own WebGL geometry, custom shaders, controls, and reference notes:

1. **Universes & Cosmic Web** (`1`)
   - Procedural dark-matter filament network, supercluster nodes, and a Cosmic Microwave Background horizon shell.
   - Epoch slider from 0.01 Gyr to 25 Gyr driven by a flat ΛCDM scale-factor approximation (`a(t)`, redshift `z`, CMB temperature, and observable horizon diameter).
   - Optional eternal-inflation pocket-universe view with clickable bubble geometries.

2. **Galaxies Observatory** (`2`)
   - Five procedural 3D galaxies: Milky Way (barred spiral), Andromeda (M31), Sombrero (M104), Messier 87 (supergiant elliptical with a relativistic jet), and the Whirlpool pair (M51 + NGC 5195).
   - Toggleable dark-matter halo shell, galactic coordinate grid, focus vs. 3D cluster view, and an SVG rotation-curve plot comparing Keplerian falloff against flat observed curves.

3. **General Relativity & Black Holes** (`3`)
   - Deformable spacetime embedding grid and volumetric field lines around a central mass ranging from a main-sequence star to a supermassive black hole.
   - Accretion disk with relativistic Doppler beaming (approaching side brighter/bluer, receding side dimmer/redder), photon-wave lensing rays, and a movable telemetry probe measuring gravitational time dilation `dτ/dt = sqrt(1 - r_s / r)` and gravitational redshift `z`.

4. **Special Relativity & Light Clock** (`4`)
   - Side-by-side stationary and relativistic 3D light clocks illustrating the diagonal photon path and Lorentz factor `γ = 1 / sqrt(1 - β²)`.
   - Length contraction along the direction of travel, relativistic aberration/Doppler starfield shader, and a Twin Paradox round-trip simulation tracking Earth vs. ship proper time.

5. **4D Minkowski Light Cones** (`5`)
   - 2+1D visualization of past/future light cones, timelike/spacelike hyperboloids, worldlines, and tilted planes of simultaneity under a configurable Lorentz boost `β`.

## Controls & Shortcuts

- **Orbit / Pan / Zoom**: Left-drag to rotate, right-drag to pan, scroll to zoom.
- **Inspect objects**: Click labeled 3D bodies (galaxies, pocket universes, black hole regions) to open their reference card in the side drawer.
- **Guided Tour**: 8-chapter walkthrough that moves through all five scenes with optional audio narration (two pre-rendered voices with Web Speech API fallback) and a procedural Web Audio ambient drone that ducks while narration plays.
- **Keyboard shortcuts**:
  - `1`-`5`: switch between scenes
  - `R`: reset camera for the active scene
  - `H`: toggle HUD visibility (cinema mode)

## Running Locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Vite serves the app on `http://127.0.0.1:5173`.

To type-check and build for production:

```bash
npm run build
npm run preview
```

### Regenerating Tour Audio (Optional)

Pre-rendered narration clips live in `public/audio/tour/`. If you edit chapter narration scripts in `scripts/generate_tour_audio.py`, regenerate the MP3s with:

```bash
pip install edge-tts
python scripts/generate_tour_audio.py
```

## Project Structure

```text
├── public/audio/tour/       # Pre-rendered chapter narration tracks
├── scripts/                 # Helper script for generating tour MP3s
└── src/
    ├── audio/               # Web Audio ambient synth & tour narrator
    ├── components/          # HUD, control dock, knowledge drawer, charts, tour bar
    ├── data/                # Encyclopedia entries, realm config, tour chapters
    ├── physics/             # Relativity & flat-ΛCDM telemetry calculations
    ├── scene/               # Three.js engine, post-processing, and 5 realm builders
    └── types/               # Shared simulation state & telemetry types
```

## Notes on Physical Modeling

Telemetry readouts (Lorentz factor, gravitational time dilation, gravitational redshift, escape/orbital speeds, and Lorentz transformations) are computed directly from standard special and general relativity equations in `src/physics/relativity.ts`. Spatial scales, radii, and cosmological expansion curves are normalized for visual legibility in 3D rather than rendered at literal 1:1 astrophysical proportions.

## Author

Created by **Mart Anthony Salazar** ([@mart-anthony-stark](https://github.com/mart-anthony-stark)).
