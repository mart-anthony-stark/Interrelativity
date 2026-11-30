import { CosmicObjectInfo, GalaxyId, RealmConfig, TourStop } from '../types/cosmos';

export const REALMS: RealmConfig[] = [
  {
    id: 'universes',
    shortTitle: 'Universes',
    title: 'Universes & Cosmic Web',
    scaleLabel: '10²⁶ m — Multiverse & Macro-Scale',
    tagline: 'Expanding spacetime, dark-matter filaments, and inflationary pocket universes.',
    accent: '#a78bfa',
    defaultObjectId: 'observable-universe',
  },
  {
    id: 'galaxies',
    shortTitle: 'Galaxies',
    title: 'Galaxies Observatory',
    scaleLabel: '10²¹ m — Galactic Scale',
    tagline: 'Spiral, elliptical, lenticular, and colliding islands of hundreds of billions of stars.',
    accent: '#38bdf8',
    defaultObjectId: 'milky-way',
  },
  {
    id: 'general-relativity',
    shortTitle: 'Gravity & Curvature',
    title: 'General Relativity & Black Holes',
    scaleLabel: 'Curved Spacetime — Gμν = 8πTμν',
    tagline: 'Mass and energy bend the geometry of space and slow the flow of time itself.',
    accent: '#f59e0b',
    defaultObjectId: 'black-hole-horizon',
  },
  {
    id: 'special-relativity',
    shortTitle: 'Light Speed & Time',
    title: 'Special Relativity & Light Clock',
    scaleLabel: 'Near c — Lorentz Factor γ',
    tagline: 'Because the speed of light is invariant, motion through space slows motion through time.',
    accent: '#22d3ee',
    defaultObjectId: 'light-clock',
  },
  {
    id: 'spacetime-cone',
    shortTitle: 'Spacetime Cones',
    title: '4D Minkowski Light Cones',
    scaleLabel: 'Causality & Simultaneity',
    tagline: 'Explore how space and time weave into one 4D fabric where "now" depends on your speed.',
    accent: '#f472b6',
    defaultObjectId: 'light-cone-causality',
  },
];

export const GALAXY_ORDER: GalaxyId[] = [
  'milky-way',
  'andromeda',
  'sombrero',
  'm87',
  'whirlpool',
];

export const COSMIC_OBJECTS: Record<string, CosmicObjectInfo> = {
  // ─── REALM 1: UNIVERSES ─────────────────────────────────────────────────────
  'observable-universe': {
    id: 'observable-universe',
    realm: 'universes',
    name: 'The Observable Universe',
    subtitle: 'Our Causal Horizon in an Expanding Cosmos',
    category: 'Cosmic Horizon',
    accentColor: '#a78bfa',
    summary:
      'A spherical region roughly 93 billion light-years across centered on Earth. Although the universe is only 13.8 billion years old, the metric expansion of space itself has stretched the light-emitting regions far beyond 13.8 billion light-years.',
    deepDive: [
      'Every point in the cosmos sits at the center of its own observable horizon. The glowing outer shell represents the Cosmic Microwave Background (CMB) — the faint thermal afterglow released 380,000 years after the Big Bang when atoms first formed and space turned transparent.',
      'Galaxies are not flying "through" static space away from us like shrapnel from an explosion; rather, the metric of spacetime between superclusters is stretching continuously.',
      'Drag the Cosmic Epoch slider to travel from the dense hot early universe (high redshift z) through the present day (13.8 Gyr) into the accelerating dark-energy future.',
    ],
    relativityConnection:
      'General Relativity (the Friedmann-Lemaître-Robertson-Walker metric) governs how cosmic expansion evolves under matter, radiation, and dark energy (Λ). Distant galaxies can recede faster than c because space itself expands, without violating Special Relativity locally.',
    stats: [
      { label: 'Diameter', value: '93 Billion ly', accent: 'violet' },
      { label: 'Age', value: '13.8 Billion yrs', accent: 'cyan' },
      { label: 'Galaxies', value: '~2 Trillion', accent: 'amber' },
      { label: 'Dark Energy / Matter / Normal', value: '68% / 27% / 5%', accent: 'emerald' },
    ],
    formulas: [
      {
        label: 'Hubble-Lemaître Law',
        expression: 'v = H₀ · D',
        meaning: 'Recession velocity grows proportionally with proper distance D as space stretches.',
      },
      {
        label: 'Friedmann Equation',
        expression: '(ȧ / a)² = (8πG / 3)ρ + Λc² / 3 − kc² / a²',
        meaning: 'Connects the expansion rate of the scale factor a(t) to energy density ρ, curvature k, and dark energy Λ.',
      },
    ],
  },
  'cosmic-web': {
    id: 'cosmic-web',
    realm: 'universes',
    name: 'Laniakea & The Cosmic Web',
    subtitle: 'Dark Matter Filaments, Superclusters & Great Voids',
    category: 'Large-Scale Structure',
    accentColor: '#38bdf8',
    summary:
      'On scales above 300 million light-years, galaxies weave into a breathtaking neural-like web of luminous filaments, dense supercluster intersections, and vast, nearly empty cosmic voids.',
    deepDive: [
      'Tiny quantum density fluctuations during cosmic inflation were stretched to astronomical scales and amplified over billions of years by dark matter gravity.',
      'Our Milky Way resides on the outskirts of the Laniakea Supercluster ("Immeasurable Heaven"), a gravitational watershed spanning 520 million light-years and containing roughly 100,000 galaxies flowing toward the Great Attractor.',
      'Between the filaments lie colossal voids like the Boötes Void — 330 million light-years wide yet holding fewer than 60 known galaxies.',
    ],
    relativityConnection:
      'Light traveling through this web experiences weak gravitational lensing — subtle distortions from unseen dark matter filaments that let astronomers map dark matter in 3D.',
    stats: [
      { label: 'Laniakea Span', value: '520 Million ly', accent: 'cyan' },
      { label: 'Supercluster Mass', value: '10¹⁷ M☉', accent: 'amber' },
      { label: 'Largest Voids', value: '300+ Million ly', accent: 'violet' },
      { label: 'Structure Seed', value: 'Quantum Fluctuations', accent: 'emerald' },
    ],
  },
  'multiverse-inflation': {
    id: 'multiverse-inflation',
    realm: 'universes',
    name: 'Eternal Inflation & Pocket Universes',
    subtitle: 'Level II Multiverse Bubble Cosmology',
    category: 'Theoretical Cosmology',
    accentColor: '#f472b6',
    summary:
      'In Eternal Inflation theory, our entire cosmos is one calm "pocket universe" that condensed out of a furiously expanding false-vacuum sea, where new bubble universes nucleate endlessly.',
    deepDive: [
      'During the first 10⁻³² seconds, an inflaton field drove exponential expansion. Quantum uncertainty means inflation stops in localized patches (creating Big Bangs like ours) while continuing forever in the surrounding space.',
      'Each floating bubble in the 3D scene represents a causally disconnected universe. Depending on how symmetries break inside each bubble, fundamental constants — such as dark energy Λ, electron mass, or even effective spatial dimensions — could differ dramatically.',
      'Because the space between bubbles inflates faster than light can cross it, observers inside one pocket universe can never travel to another.',
    ],
    relativityConnection:
      'De Sitter solutions to Einstein’s Field Equations show how positive vacuum energy creates repulsive gravity, causing space to double exponentially and isolating each pocket universe behind its own event horizon.',
    stats: [
      { label: 'Inflation Epoch', value: '~10⁻³⁶ to 10⁻³² s', accent: 'rose' },
      { label: 'Vacuum Geometry', value: 'De Sitter Space', accent: 'violet' },
      { label: 'Causal Contact', value: 'Horizon-Separated', accent: 'cyan' },
      { label: 'Status', value: 'Active Theoretical Model', accent: 'amber' },
    ],
  },
  'pocket-alpha': {
    id: 'pocket-alpha',
    realm: 'universes',
    name: 'Pocket Universe α (High-Λ Cosmos)',
    subtitle: 'Hypothetical Bubble with 100× Stronger Dark Energy',
    category: 'Multiverse Variant',
    accentColor: '#fb7185',
    summary:
      'A theoretical bubble universe where the cosmological constant Λ is far stronger than in our own. Space accelerates apart so swiftly that gas clouds rip apart before galaxies can ever condense.',
    deepDive: [
      'Physicist Steven Weinberg famously noted that if dark energy were even 10–100 times denser than in our universe, gravitational collapse would stall completely — leaving a dilute, starless expanse.',
      'Exploring alternative bubbles illustrates the "fine-tuning" puzzle and why cosmologists study both anthropic selection and deeper unifying laws.',
    ],
    relativityConnection:
      'In Einstein’s equations, a large positive Λ dominates over the matter stress-energy tensor Tμν very early, preventing gravitational bound states from forming.',
    stats: [
      { label: 'Dark Energy Λ', value: '100 × Λ₀', accent: 'rose' },
      { label: 'Galaxy Formation', value: 'Suppressed', accent: 'amber' },
      { label: 'Expansion Rate', value: 'Hyper-Exponential', accent: 'violet' },
      { label: 'Lifespan of Matter', value: 'Diffuse Gas Only', accent: 'cyan' },
    ],
  },
  'pocket-omega': {
    id: 'pocket-omega',
    realm: 'universes',
    name: 'Pocket Universe Ω (Closed / High-Gravity)',
    subtitle: 'Hypothetical High-Density Recollapsing Cosmos',
    category: 'Multiverse Variant',
    accentColor: '#34d399',
    summary:
      'A positively curved, high-density universe where gravity overcomes cosmic expansion — eventually halting growth and collapsing back toward a scorching "Big Crunch".',
    deepDive: [
      'With positive spatial curvature (k = +1), the geometry of space behaves like the 3D surface of a 4D hypersphere: travel far enough in a straight line and you loop back to where you started.',
      'Stars burn furiously in compact, ultra-dense clusters before cosmic blueshift heats the entire sky as the universe contracts.',
    ],
    relativityConnection:
      'In General Relativity, total density above the critical density ρ_crit curves 3D space positively into a finite yet unbounded closed manifold.',
    stats: [
      { label: 'Spatial Curvature', value: 'k = +1 (Closed)', accent: 'emerald' },
      { label: 'Density Parameter Ω', value: '> 1.0', accent: 'amber' },
      { label: 'Ultimate Fate', value: 'Big Crunch', accent: 'rose' },
      { label: 'Star Density', value: 'Extreme', accent: 'cyan' },
    ],
  },

  // ─── REALM 2: GALAXIES ──────────────────────────────────────────────────────
  'milky-way': {
    id: 'milky-way',
    realm: 'galaxies',
    name: 'The Milky Way',
    subtitle: 'Barred Spiral Galaxy (SBbc) — Our Cosmic Home',
    category: 'Barred Spiral',
    accentColor: '#38bdf8',
    summary:
      'A majestic barred spiral galaxy spanning ~105,700 light-years, anchored by a central stellar bar and the supermassive black hole Sagittarius A*. Our Solar System orbits in the Orion Spur, 26,600 light-years from the core.',
    deepDive: [
      'Its luminous spiral arms (Perseus, Scutum-Centaurus, Sagittarius, Norma) are not solid spokes — they are cosmic density waves where interstellar gas compresses, triggering bursts of hot blue O/B star formation.',
      'Toggle the Dark Matter Halo to see why outer stars orbit at ~230 km/s instead of slowing down: over 85% of the Milky Way’s mass sits in an invisible spherical dark-matter halo.',
      'One complete galactic orbit — a "Cosmic Year" — takes our Sun roughly 230 million Earth years.',
    ],
    relativityConnection:
      'Stars like S2 orbiting Sagittarius A* reach 2.5% the speed of light at closest approach, exhibiting measurable General Relativistic Schwarzschild precession and gravitational redshift confirmed by the GRAVITY interferometer.',
    stats: [
      { label: 'Diameter', value: '105,700 ly', accent: 'cyan' },
      { label: 'Stars', value: '100–400 Billion', accent: 'amber' },
      { label: 'Central SMBH', value: 'Sgr A* (4.3M M☉)', accent: 'violet' },
      { label: 'Sun Orbital Speed', value: '230 km/s', accent: 'emerald' },
    ],
    formulas: [
      {
        label: 'Flat Rotation Curve Evidence',
        expression: 'v(r) = √(G · M(r) / r) ≈ const',
        meaning: 'Because orbital speed stays flat at large radii r, enclosed mass M(r) must grow linearly — revealing a vast Dark Matter halo.',
      },
    ],
  },
  andromeda: {
    id: 'andromeda',
    realm: 'galaxies',
    name: 'Andromeda (Messier 31)',
    subtitle: 'Grand Spiral Giant on a 4.5-Billion-Year Collision Course',
    category: 'Grand Spiral',
    accentColor: '#818cf8',
    summary:
      'The largest galaxy in our Local Group, containing roughly one trillion stars across 152,000 light-years. At 2.54 million light-years away, it is the farthest object easily visible to the naked human eye.',
    deepDive: [
      'Andromeda and the Milky Way are pulled toward each other by mutual gravity at ~110 km/s, overcoming local cosmic expansion.',
      'In roughly 4.5 billion years, the two spirals will pass through one another, throwing out vast tidal tails of stars before merging into a giant elliptical galaxy nicknamed "Milkomeda".',
      'Even during the galactic collision, stars are so far apart relative to their size that almost zero individual stars will physically collide!',
    ],
    relativityConnection:
      'Because Andromeda is 2.54 million light-years away, light arriving at your telescope left when early hominids walked East Africa — looking deep into space is always looking backward in time.',
    stats: [
      { label: 'Distance', value: '2.54 Million ly', accent: 'violet' },
      { label: 'Diameter', value: '152,000 ly', accent: 'cyan' },
      { label: 'Stars', value: '~1 Trillion', accent: 'amber' },
      { label: 'Approach Velocity', value: '110 km/s (Blueshifted)', accent: 'emerald' },
    ],
  },
  sombrero: {
    id: 'sombrero',
    realm: 'galaxies',
    name: 'Sombrero Galaxy (M104)',
    subtitle: 'Luminous Bulge & Sculpted Equatorial Dust Ring',
    category: 'Unbarred Spiral / Lenticular',
    accentColor: '#fbbf24',
    summary:
      'Seen nearly edge-on from Earth, M104 displays a dazzling golden central bulge of ancient stars encircled by a sharp, symmetric lane of cold molecular gas and polycyclic aromatic dust.',
    deepDive: [
      'Unlike typical spiral galaxies, the Sombrero harbors a remarkably large spherical halo packed with roughly 2,000 globular star clusters — nearly ten times as many as the Milky Way.',
      'At its core sits a billion-solar-mass black hole quietly powering a low-luminosity active galactic nucleus (LINER).',
    ],
    relativityConnection:
      'Infrared and X-ray observations of M104’s core reveal synchrotron radiation emitted by relativistic electrons spiraling along intense magnetic fields near its billion-solar-mass black hole.',
    stats: [
      { label: 'Distance', value: '31.1 Million ly', accent: 'amber' },
      { label: 'Diameter', value: '49,000 ly', accent: 'cyan' },
      { label: 'Central SMBH', value: '~1 Billion M☉', accent: 'violet' },
      { label: 'Globular Clusters', value: '~2,000', accent: 'emerald' },
    ],
  },
  m87: {
    id: 'm87',
    realm: 'galaxies',
    name: 'Messier 87 (Virgo A)',
    subtitle: 'Supergiant Elliptical & Relativistic Plasma Jet',
    category: 'Supergiant Elliptical (E0)',
    accentColor: '#f97316',
    summary:
      'A colossal golden sphere of trillions of ancient stars at the heart of the Virgo Cluster — home to M87*, the first black hole ever directly imaged by the Event Horizon Telescope, blasting a 5,000-light-year relativistic jet.',
    deepDive: [
      'Built from dozens of past galaxy mergers, elliptical galaxies like M87 lack flat spiral disks; their stars swarm in randomized 3D triaxial orbits around the center.',
      'Twisted magnetic fields threading M87*’s spinning ergosphere launch collimated beams of plasma at 99% the speed of light, piercing straight out of the galaxy.',
      'Because the jet points somewhat toward Earth, Special Relativistic beaming makes the approaching jet shine brilliantly while the counter-jet fades nearly invisible!',
    ],
    relativityConnection:
      'Knots of plasma inside M87’s jet exhibit "apparent superluminal motion" (appearing to cross the sky at up to 6c) — a stunning optical illusion caused by light-travel-time geometry when plasma travels near c toward the observer.',
    stats: [
      { label: 'Distance', value: '53.5 Million ly', accent: 'amber' },
      { label: 'Central SMBH (M87*)', value: '6.5 Billion M☉', accent: 'rose' },
      { label: 'Plasma Jet Length', value: '5,000 ly', accent: 'cyan' },
      { label: 'Jet Speed', value: '~0.99 c', accent: 'violet' },
    ],
  },
  whirlpool: {
    id: 'whirlpool',
    realm: 'galaxies',
    name: 'Whirlpool Galaxy (M51)',
    subtitle: 'Grand-Design Spiral & Gravitational Tidal Companion',
    category: 'Interacting Spiral Pair',
    accentColor: '#22d3ee',
    summary:
      'One of the clearest "grand-design" spiral galaxies in the sky, locked in a slow-motion gravitational dance with its smaller companion NGC 5195 at the tip of a glowing tidal bridge.',
    deepDive: [
      'Repeated gravitational flybys from NGC 5195 send sweeping compression waves through M51’s gas disk, sculpting its textbook two-arm logarithmic spiral and igniting brilliant pink hydrogen star-forming nurseries.',
      'Galactic interactions are cosmic engines of renewal: tidal torques funnel gas inward, feeding star formation and waking dormant central black holes.',
    ],
    relativityConnection:
      'While tidal bridges are largely Newtonian on galactic scales, when the two galaxies’ central supermassive black holes eventually spiral together, they will radiate colossal ripples of spacetime — low-frequency gravitational waves.',
    stats: [
      { label: 'Distance', value: '31 Million ly', accent: 'cyan' },
      { label: 'Diameter', value: '76,900 ly', accent: 'violet' },
      { label: 'Companion', value: 'NGC 5195', accent: 'amber' },
      { label: 'Stars', value: '~160 Billion', accent: 'emerald' },
    ],
  },

  // ─── REALM 3: GENERAL RELATIVITY ────────────────────────────────────────────
  'black-hole-horizon': {
    id: 'black-hole-horizon',
    realm: 'general-relativity',
    name: 'Spacetime Curvature & Event Horizon',
    subtitle: 'Einstein’s General Relativity (1915)',
    category: 'General Relativity',
    accentColor: '#f59e0b',
    summary:
      'Gravity is not a mysterious invisible tug across empty space — it is the curvature of 4-dimensional spacetime itself. As physicist John Wheeler summarized: "Spacetime tells matter how to move; matter tells spacetime how to curve."',
    deepDive: [
      'Adjust the Central Mass slider to deform the 3D spacetime lattice in real time. Notice how the Event Horizon (Schwarzschild radius r_s = 2GM/c²) grows and the surrounding gravitational well plunges deeper.',
      'Even massless photons must follow the straightest possible paths ("geodesics") through curved space — causing light beams passing near a black hole to bend sharply (Gravitational Lensing) or even loop around the Photon Sphere at r = 1.5 r_s.',
      'Watch the glowing relativistic accretion disk: Doppler beaming makes gas swirling toward you appear brighter and hotter-blue, while receding gas shifts dimmer and deeper orange-red.',
    ],
    relativityConnection:
      'Move the Orbiting Probe closer to the horizon and compare the two live clocks: inside a deep gravitational well, time literally ticks slower relative to a distant observer — the exact effect GPS satellites must correct by +38 microseconds every single day!',
    stats: [
      { label: 'Event Horizon', value: 'r_s = 2GM / c²', accent: 'amber' },
      { label: 'Photon Sphere', value: 'r = 1.5 r_s', accent: 'cyan' },
      { label: 'Innermost Stable Orbit', value: 'r = 3.0 r_s', accent: 'violet' },
      { label: 'GPS GR Correction', value: '+45.9 μs / day', accent: 'emerald' },
    ],
    formulas: [
      {
        label: 'Einstein Field Equations',
        expression: 'Gμν + Λgμν = (8πG / c⁴) Tμν',
        meaning: 'Left side describes spacetime curvature; right side describes mass, energy, and momentum.',
      },
      {
        label: 'Gravitational Time Dilation',
        expression: 'Δτ = Δt · √(1 − r_s / r)',
        meaning: 'Proper time Δτ ticks ever slower as radial distance r approaches the Schwarzschild radius r_s.',
      },
    ],
  },
  'gravitational-lensing': {
    id: 'gravitational-lensing',
    realm: 'general-relativity',
    name: 'Gravitational Lensing & Geodesics',
    subtitle: 'How Curvature Bends Starlight Around Mass',
    category: 'Null Geodesics',
    accentColor: '#38bdf8',
    summary:
      'In 1919, Sir Arthur Eddington’s solar eclipse expedition proved Einstein right: starlight grazing the Sun bent by 1.75 arcseconds — twice the Newtonian prediction — because both space AND time curve.',
    deepDive: [
      'Click "Fire Photon Wave" to launch a sheet of light rays past the central mass. Rays far out pass nearly straight, intermediate rays curve into a focal lens (creating Einstein Rings around distant galaxies), and rays grazing 1.5 r_s whip dramatically around the photon sphere.',
      'Astronomers use galaxy clusters as natural cosmic telescopes, magnifying galaxies from the dawn of the universe that would otherwise be far too faint to detect.',
    ],
    relativityConnection:
      'Photons always travel along null geodesics (ds² = 0). Curving the spatial metric bends their path, while curving the time metric doubles the deflection angle compared to Newtonian gravity.',
    stats: [
      { label: 'Deflection Angle', value: 'Δφ = 4GM / (c²b)', accent: 'cyan' },
      { label: '1919 Solar Test', value: '1.75 arcsec', accent: 'amber' },
      { label: 'Einstein Ring', value: 'Perfect Alignment', accent: 'violet' },
      { label: 'Light Speed Locally', value: 'Always c', accent: 'emerald' },
    ],
  },
  'orbiting-probe': {
    id: 'orbiting-probe',
    realm: 'general-relativity',
    name: 'Near-Horizon Clock Probe',
    subtitle: 'Gravitational Time Dilation in Action',
    category: 'Relativistic Telemetry',
    accentColor: '#34d399',
    summary:
      'A glowing telemetry probe orbiting inside the black hole’s gravitational well. Bring its orbital radius down toward 1.15 r_s and watch its proper-time clock dramatically lag behind the distant observer.',
    deepDive: [
      'To an astronaut aboard the probe, their wristwatch feels completely normal — one second per second. Yet if they look out at the distant universe, stars appear sped-up and shifted fiercely toward blue ultraviolet light.',
      'Conversely, a distant observer watching the probe sees its clock slow toward a standstill and its radio signals stretch into deep red wavelengths (Gravitational Redshift).',
    ],
    relativityConnection:
      'This is the real physics behind Miller’s Planet in Interstellar: orbiting extremely close to a rapidly spinning Kerr black hole can compress years of outside universe time into mere hours.',
    stats: [
      { label: 'At r = 2 r_s', value: '0.707× time rate', accent: 'emerald' },
      { label: 'At r = 1.15 r_s', value: '0.361× time rate', accent: 'amber' },
      { label: 'At r = 1.01 r_s', value: '0.099× time rate', accent: 'rose' },
      { label: 'At Horizon r_s', value: 'Frozen to outsiders', accent: 'violet' },
    ],
  },

  // ─── REALM 4: SPECIAL RELATIVITY ────────────────────────────────────────────
  'light-clock': {
    id: 'light-clock',
    realm: 'special-relativity',
    name: 'Einstein’s Light Clock & Time Dilation',
    subtitle: 'Special Relativity (1905) — Why Motion Slows Time',
    category: 'Special Relativity',
    accentColor: '#22d3ee',
    summary:
      'Einstein built Special Relativity on two deceptively simple postulates: the laws of physics are identical in all inertial frames, and the speed of light c is identical for every observer regardless of motion.',
    deepDive: [
      'Look at the two 3D Light Clocks floating in space: each ticks whenever a photon bounces between a top and bottom mirror. For the stationary clock, light travels straight up and down.',
      'For the moving ship’s clock, an outside observer sees the photon travel along a longer diagonal zigzag path. Since light MUST travel at the exact same speed c, each bounce takes longer — meaning time itself ticks slower by the Lorentz factor γ!',
      'Push the Velocity slider toward 0.99c: watch the surrounding starfield warp forward into a glowing blue relativistic headlight (aberration + Doppler blueshift) while the spacecraft physically contracts along its direction of motion.',
    ],
    relativityConnection:
      'Space and time are not separate stages. Every object moves through 4D spacetime at a fixed combined speed c: the faster you move through space, the slower you must move through time.',
    stats: [
      { label: 'Speed of Light c', value: '299,792 km/s', accent: 'cyan' },
      { label: 'At 0.50 c', value: 'γ = 1.15× slower', accent: 'emerald' },
      { label: 'At 0.866 c', value: 'γ = 2.00× slower', accent: 'amber' },
      { label: 'At 0.995 c', value: 'γ = 10.0× slower', accent: 'rose' },
    ],
    formulas: [
      {
        label: 'Lorentz Factor',
        expression: 'γ = 1 / √(1 − v² / c²)',
        meaning: 'Governs time dilation (Δt = γ·Δτ), length contraction (L = L₀/γ), and relativistic momentum.',
      },
      {
        label: 'Mass-Energy Equivalence',
        expression: 'E = γ m₀ c²   (at rest: E = mc²)',
        meaning: 'As v → c, kinetic energy climbs toward infinity — making it impossible for massive objects to reach c.',
      },
    ],
  },
  'twin-paradox': {
    id: 'twin-paradox',
    realm: 'special-relativity',
    name: 'The Twin Paradox & Interstellar Travel',
    subtitle: 'How High-Speed Voyages Become One-Way Time Machines',
    category: 'Thought Experiment',
    accentColor: '#a78bfa',
    summary:
      'Launch the Alpha Centauri round-trip simulation (8.74 light-years round trip): the traveling twin returns measurably younger than their Earth-bound sibling — and there is no contradiction!',
    deepDive: [
      'Why isn’t the situation symmetric? Because the traveling twin must decelerate and turn around at Alpha Centauri, switching between two different inertial reference frames.',
      'From the traveler’s viewpoint, length contraction shrinks the 4.37-light-year distance to Alpha Centauri during cruise! At 0.95c, the entire round trip feels like less than 2.9 years to the astronaut, while 9.2 years pass on Earth.',
      'This isn’t just theory: cosmic-ray muons created high in Earth’s atmosphere survive all the way to the ground only because their internal clocks run 20× slower at 0.998c (and from the muon’s perspective, Earth’s atmosphere is pancake-thin!).',
    ],
    relativityConnection:
      'In Minkowski geometry, a straight worldline between two spacetime events has the MAXIMUM proper time — any curved or bent worldline (acceleration + turnaround) accumulates strictly less elapsed age.',
    stats: [
      { label: 'Destination', value: 'Alpha Centauri (4.37 ly)', accent: 'cyan' },
      { label: 'Round Trip Distance', value: '8.74 Light-Years', accent: 'violet' },
      { label: 'At 0.90 c', value: '9.7 yr Earth / 4.2 yr Ship', accent: 'amber' },
      { label: 'Experimental Proof', value: 'Hafele-Keating & Muons', accent: 'emerald' },
    ],
  },

  // ─── REALM 5: SPACETIME LIGHT CONE ──────────────────────────────────────────
  'light-cone-causality': {
    id: 'light-cone-causality',
    realm: 'spacetime-cone',
    name: 'Minkowski 4D Light Cone & Causality',
    subtitle: 'Past, Future, Elsewhere & The Relativity of "Now"',
    category: 'Spacetime Geometry',
    accentColor: '#f472b6',
    summary:
      'In 1908, Hermann Minkowski unified space (horizontal x, y plane) and time (vertical ct axis) into one 4D geometry. A flash of light emitted at "Here & Now" expands into a 45° cone that defines the absolute boundary of cause and effect.',
    deepDive: [
      'Everything inside the lower Past Light Cone could have influenced you right now. Everything inside the upper Future Light Cone can be influenced by your choices today.',
      'The vast outer region ("Elsewhere") is spacelike separated: no signal, not even light, can connect you to those events right now. They are completely outside your causal reach.',
      'Slide the Lorentz Boost (β = v/c) control! Watch the tilted pink plane of simultaneity (your moving "NOW" slice) scissor inward toward the 45° light cone. Notice the two glowing beacons Event A and Event B: simultaneous at β = 0, but Event A happens FIRST for positive velocity and Event B happens FIRST for negative velocity!',
    ],
    relativityConnection:
      'While observers disagree on space intervals Δx and time intervals Δt, EVERY observer agrees on the invariant Spacetime Interval s² = c²Δt² − Δx² − Δy² − Δz². Light always sits on the invariant cone s² = 0.',
    stats: [
      { label: 'Cone Slope', value: '45° (x = ±ct)', accent: 'rose' },
      { label: 'Timelike Region', value: 's² > 0 (Causal)', accent: 'cyan' },
      { label: 'Spacelike Region', value: 's² < 0 (Elsewhere)', accent: 'violet' },
      { label: 'Lightlike Surface', value: 's² = 0 (Photons)', accent: 'amber' },
    ],
    formulas: [
      {
        label: 'Invariant Spacetime Interval',
        expression: 'ds² = c²dt² − dx² − dy² − dz²',
        meaning: 'The true "distance" in 4D spacetime — unchanged under every Lorentz boost.',
      },
      {
        label: 'Lorentz Boost Transformation',
        expression: 'ct′ = γ(ct − βx),   x′ = γ(x − βct)',
        meaning: 'Moving observers mix space and time coordinates, tilting their plane of simultaneous "now".',
      },
    ],
  },
};

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'tour-1',
    chapter: 'Chapter 1 / 8 · Macro-Scale Cosmos',
    title: 'Our Observable Universe & The Cosmic Web',
    realm: 'universes',
    objectId: 'observable-universe',
    narration:
      'We begin at the grandest scale imaginable: 93 billion light-years across. Every glowing node is a galaxy supercluster woven along invisible dark-matter filaments inside our cosmic horizon.',
    insight: 'Try dragging the Cosmic Epoch slider later to rewind space back toward the Big Bang.',
    patch: {
      universe: { epochGyr: 13.8, showCosmicWeb: true, showCmbHorizon: true, showMultiverse: false },
    },
  },
  {
    id: 'tour-2',
    chapter: 'Chapter 2 / 8 · Beyond Our Horizon',
    title: 'Eternal Inflation & Pocket Universes',
    realm: 'universes',
    objectId: 'multiverse-inflation',
    narration:
      'Zooming even farther out, Eternal Inflation proposes that our entire cosmos is just one calm bubble condensed within an endlessly inflating vacuum — surrounded by other pocket universes with different constants of nature.',
    insight: 'Click any floating bubble universe in 3D to compare its physics with ours.',
    patch: {
      universe: { epochGyr: 13.8, showCosmicWeb: true, showCmbHorizon: true, showMultiverse: true },
    },
  },
  {
    id: 'tour-3',
    chapter: 'Chapter 3 / 8 · Galactic Islands',
    title: 'Inside Our Home: The Milky Way',
    realm: 'galaxies',
    objectId: 'milky-way',
    narration:
      'Diving into a single filament brings us to the Milky Way — a barred spiral of up to 400 billion stars. Notice the ghostly violet sphere: an invisible Dark Matter halo that keeps outer stars from flinging off into space.',
    insight: 'Check the Rotation Curve chart in the inspector to see how dark matter was discovered.',
    patch: {
      galaxy: { selectedGalaxy: 'milky-way', viewMode: 'focus', showDarkMatterHalo: true },
    },
  },
  {
    id: 'tour-4',
    chapter: 'Chapter 4 / 8 · Cosmic Engines',
    title: 'Messier 87 & Its Relativistic Plasma Jet',
    realm: 'galaxies',
    objectId: 'm87',
    narration:
      'Not all galaxies are flat spirals. Supergiant elliptical M87 holds trillions of stars and a 6.5-billion-solar-mass black hole blasting a beam of plasma 5,000 light-years long at 99% the speed of light.',
    insight: 'You can switch between 5 galaxies or enter Cluster View to fly among all of them.',
    patch: {
      galaxy: { selectedGalaxy: 'm87', viewMode: 'focus', showDarkMatterHalo: false },
    },
  },
  {
    id: 'tour-5',
    chapter: 'Chapter 5 / 8 · General Relativity',
    title: 'Mass Curves Space & Traps Light',
    realm: 'general-relativity',
    objectId: 'black-hole-horizon',
    narration:
      'Einstein revealed that gravity is geometry. Here, a supermassive black hole plunges the fabric of spacetime into a steep funnel, whipping gas into a Doppler-beamed accretion disk and bending passing starlight along curved geodesics.',
    insight: 'Watch how the approaching side of the accretion disk glows brighter and bluer than the receding side.',
    patch: {
      gr: { massSolarLog: 2.6, probeRadiusRs: 2.2, gridMode: 'both', showLightRays: true, showAccretionDisk: true },
    },
  },
  {
    id: 'tour-6',
    chapter: 'Chapter 6 / 8 · Gravitational Time Dilation',
    title: 'Time Slows Down Near Gravity',
    realm: 'general-relativity',
    objectId: 'orbiting-probe',
    narration:
      'We have brought our telemetry probe down to just 1.25 Schwarzschild radii from the Event Horizon. Compare the live clocks: deep in a gravity well, time itself ticks less than half as fast as it does far away.',
    insight: 'Time is not a universal metronome — it is stretched by every planet, star, and black hole.',
    patch: {
      gr: { massSolarLog: 2.8, probeRadiusRs: 1.25, gridMode: 'fabric', showLightRays: true, showAccretionDisk: true },
    },
  },
  {
    id: 'tour-7',
    chapter: 'Chapter 7 / 8 · Special Relativity',
    title: 'Approaching Light Speed & Einstein’s Light Clock',
    realm: 'special-relativity',
    objectId: 'light-clock',
    narration:
      'Even without gravity, speed transforms space and time. At 0.87c, the starfield bends forward into a blue headlight cone, the ship contracts to half its length, and the moving Light Clock photon traces a longer diagonal path — cutting time’s tick rate in half!',
    insight: 'Launch the Alpha Centauri Twin Paradox trip to see Earth and Ship ages diverge live.',
    patch: {
      sr: { velocityC: 0.87, showLightClock: true, showLengthGrid: true },
    },
  },
  {
    id: 'tour-8',
    chapter: 'Chapter 8 / 8 · The Fabric of Causality',
    title: '4D Light Cones & The Relativity of "Now"',
    realm: 'spacetime-cone',
    objectId: 'light-cone-causality',
    narration:
      'Finally, witness space and time unified as a 4D Minkowski Light Cone. With a Lorentz boost of +0.60c, the pink "NOW" slice tilts sharply — proving that two distant events simultaneous for someone at rest actually occur in different orders for a moving traveler.',
    insight: 'Slide the Lorentz Boost β from negative to positive to flip the time order of Events A and B!',
    patch: {
      cone: { lorentzBeta: 0.6, showSimultaneityPlanes: true, showHyperboloids: true, showWorldlines: true },
    },
  },
];
