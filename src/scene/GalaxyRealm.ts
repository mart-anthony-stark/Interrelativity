import * as THREE from 'three';
import { GalaxyId, GalaxyParams } from '../types/cosmos';
import { getSoftGlowTexture, getStarSpriteTexture, mulberry32 } from './textures';
import { ClickableTag } from './UniverseRealm';

interface GalaxyInstance {
  id: GalaxyId;
  group: THREE.Group;
  starMat: THREE.ShaderMaterial;
  haloMesh: THREE.Mesh;
  clusterPos: THREE.Vector3;
  spinRate: number;
}

const GALAXY_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = color;
    vTwinkle = 0.82 + 0.18 * sin(uTime * 2.2 + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (260.0 / max(8.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const GALAXY_FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec4 tex = texture2D(uTexture, gl_PointCoord);
    if (tex.a < 0.02) discard;
    gl_FragColor = vec4(vColor * vTwinkle, tex.a * 0.92);
  }
`;

export class GalaxyRealm {
  public readonly group = new THREE.Group();
  public readonly clickables: THREE.Object3D[] = [];

  private galaxies = new Map<GalaxyId, GalaxyInstance>();
  private gridHelper: THREE.PolarGridHelper;
  private jetParticles: THREE.Points | null = null;
  private jetVelocities: Float32Array | null = null;

  constructor() {
    this.group.name = 'GalaxyRealm';

    // Subtle galactic coordinate polar grid
    this.gridHelper = new THREE.PolarGridHelper(22, 12, 6, 64, 0x38bdf8, 0x1e293b);
    this.gridHelper.position.y = -0.35;
    (this.gridHelper.material as THREE.Material).transparent = true;
    (this.gridHelper.material as THREE.Material).opacity = 0.22;
    this.group.add(this.gridHelper);

    // Build all 5 iconic galaxies
    this.addGalaxy(
      this.createSpiralGalaxy('milky-way', {
        label: 'The Milky Way (Barred Spiral)',
        seed: 101,
        starCount: 22000,
        radius: 14.5,
        arms: 4,
        spin: 2.35,
        barStrength: 2.4,
        coreColor: '#fff1d0',
        armColor: '#38bdf8',
        outerColor: '#818cf8',
        thickness: 0.95,
        clusterPos: new THREE.Vector3(0, 0, 0),
        addSolarMarker: true,
      })
    );

    this.addGalaxy(
      this.createSpiralGalaxy('andromeda', {
        label: 'Andromeda M31 (Grand Spiral)',
        seed: 202,
        starCount: 24000,
        radius: 16.2,
        arms: 2,
        spin: 3.1,
        barStrength: 0.5,
        coreColor: '#ffedd5',
        armColor: '#a5b4fc',
        outerColor: '#38bdf8',
        thickness: 1.15,
        clusterPos: new THREE.Vector3(34, 6, -20),
        tilt: new THREE.Euler(0.32, 0.2, -0.24),
      })
    );

    this.addGalaxy(
      this.createSombreroGalaxy(new THREE.Vector3(-34, -4, -18))
    );

    this.addGalaxy(
      this.createM87Elliptical(new THREE.Vector3(24, -10, 26))
    );

    this.addGalaxy(
      this.createWhirlpoolPair(new THREE.Vector3(-25, 11, 24))
    );
  }

  private addGalaxy(inst: GalaxyInstance): void {
    this.galaxies.set(inst.id, inst);
    this.group.add(inst.group);
  }

  private createDarkMatterHalo(radius: number): THREE.Mesh {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#8b5cf6') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(1.0 - abs(dot(vNormal, vView)), 1.9);
          gl_FragColor = vec4(uColor, rim * 0.42 + 0.04);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 36), mat);
    mesh.visible = false;
    return mesh;
  }

  private createStarMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTexture: { value: getStarSpriteTexture() },
      },
      vertexShader: GALAXY_VERTEX_SHADER,
      fragmentShader: GALAXY_FRAGMENT_SHADER,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  private createClickableHitbox(radius: number, objectId: GalaxyId, label: string): THREE.Mesh {
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData = { objectId, label } satisfies ClickableTag;
    this.clickables.push(hit);
    return hit;
  }

  private createSpiralGalaxy(
    id: GalaxyId,
    cfg: {
      label: string;
      seed: number;
      starCount: number;
      radius: number;
      arms: number;
      spin: number;
      barStrength: number;
      coreColor: string;
      armColor: string;
      outerColor: string;
      thickness: number;
      clusterPos: THREE.Vector3;
      tilt?: THREE.Euler;
      addSolarMarker?: boolean;
    }
  ): GalaxyInstance {
    const rand = mulberry32(cfg.seed);
    const group = new THREE.Group();
    if (cfg.tilt) group.rotation.copy(cfg.tilt);

    const positions = new Float32Array(cfg.starCount * 3);
    const colors = new Float32Array(cfg.starCount * 3);
    const sizes = new Float32Array(cfg.starCount);
    const phases = new Float32Array(cfg.starCount);

    const cCore = new THREE.Color(cfg.coreColor);
    const cArm = new THREE.Color(cfg.armColor);
    const cOuter = new THREE.Color(cfg.outerColor);
    const cNebula = new THREE.Color('#f472b6');

    for (let i = 0; i < cfg.starCount; i++) {
      const i3 = i * 3;
      const isBulge = i < cfg.starCount * 0.16;

      let x = 0;
      let y = 0;
      let z = 0;
      let radialFrac = 0;

      if (isBulge) {
        // Central bar + warm stellar bulge
        const r = Math.pow(rand(), 1.8) * (cfg.radius * 0.24);
        const angle = rand() * Math.PI * 2;
        const barStretch = 1.0 + cfg.barStrength * 0.35;
        x = Math.cos(angle) * r * barStretch;
        z = Math.sin(angle) * r * (1.0 / Math.max(1.0, barStretch * 0.72));
        y = (rand() - 0.5) * cfg.thickness * 1.45 * (1 - r / (cfg.radius * 0.3));
        radialFrac = r / cfg.radius;
      } else {
        const r = Math.pow(rand(), 0.78) * cfg.radius;
        radialFrac = r / cfg.radius;
        const armIndex = i % cfg.arms;
        const baseAngle = (armIndex / cfg.arms) * Math.PI * 2;
        const spinAngle = r * cfg.spin * 0.22;
        const scatter = (rand() - 0.5) * (0.42 + radialFrac * 0.85);
        const angle = baseAngle + spinAngle + scatter;

        const jitterR = (rand() - 0.5) * (0.65 + radialFrac * 1.4);
        x = Math.cos(angle) * (r + jitterR);
        z = Math.sin(angle) * (r + jitterR);
        const vertSpread = cfg.thickness * (1.0 - radialFrac * 0.72);
        y = (rand() - 0.5) * vertSpread * (rand() < 0.8 ? 0.65 : 1.9);
      }

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      const c = cCore.clone().lerp(cArm, Math.min(1, radialFrac * 1.35));
      c.lerp(cOuter, Math.pow(radialFrac, 1.7));
      // Occasional pink H-II star-forming nebulae along the arms
      if (!isBulge && rand() < 0.045 && radialFrac > 0.22 && radialFrac < 0.82) {
        c.lerp(cNebula, 0.75);
        sizes[i] = 1.35 + rand() * 1.1;
      } else {
        sizes[i] = isBulge ? 0.75 + rand() * 0.9 : 0.45 + Math.pow(rand(), 2.2) * 1.2;
      }

      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const starMat = this.createStarMaterial();
    group.add(new THREE.Points(geo, starMat));

    // Luminous galactic core sprite
    const coreSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: cfg.coreColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreSprite.scale.set(cfg.radius * 0.62, cfg.radius * 0.62, 1);
    group.add(coreSprite);

    // Optional Solar System location beacon in the Milky Way (26,600 ly from core)
    if (cfg.addSolarMarker) {
      const beacon = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.65, 32),
        new THREE.MeshBasicMaterial({
          color: '#34d399',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
        })
      );
      beacon.rotation.x = Math.PI / 2;
      beacon.position.set(7.4, 0.15, 2.2);
      group.add(beacon);

      const sunDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      sunDot.position.set(7.4, 0.15, 2.2);
      group.add(sunDot);
    }

    const haloMesh = this.createDarkMatterHalo(cfg.radius * 1.18);
    group.add(haloMesh);
    group.add(this.createClickableHitbox(cfg.radius * 0.85, id, cfg.label));

    return { id, group, starMat, haloMesh, clusterPos: cfg.clusterPos, spinRate: 0.14 };
  }

  private createSombreroGalaxy(clusterPos: THREE.Vector3): GalaxyInstance {
    const rand = mulberry32(303);
    const group = new THREE.Group();
    group.rotation.set(0.22, 0, 0.12);

    const starCount = 21000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    const cBulge = new THREE.Color('#fef3c7');
    const cWarm = new THREE.Color('#f59e0b');
    const cRim = new THREE.Color('#93c5fd');

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      const isRing = i > starCount * 0.48;
      if (isRing) {
        // Sharp luminous equatorial disk + outer dust rim
        const r = 7.2 + rand() * 7.5;
        const a = rand() * Math.PI * 2;
        positions[i3] = Math.cos(a) * r;
        positions[i3 + 1] = (rand() - 0.5) * 0.36;
        positions[i3 + 2] = Math.sin(a) * r;

        const isDarkLane = r > 11.2 && r < 12.8;
        const c = isDarkLane
          ? new THREE.Color('#78350f')
          : cWarm.clone().lerp(cRim, (r - 7.2) / 7.5);
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
        sizes[i] = isDarkLane ? 0.9 : 0.55 + rand() * 0.85;
      } else {
        // Prominent spheroidal golden bulge + globular cluster halo
        const r = Math.pow(rand(), 1.9) * 11.0;
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        positions[i3] = r * Math.sin(ph) * Math.cos(th);
        positions[i3 + 1] = r * Math.cos(ph) * 0.58;
        positions[i3 + 2] = r * Math.sin(ph) * Math.sin(th);
        const c = cBulge.clone().lerp(cWarm, Math.min(1, r / 9.0));
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
        sizes[i] = 0.55 + Math.pow(rand(), 2) * 1.0;
      }
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const starMat = this.createStarMaterial();
    group.add(new THREE.Points(geo, starMat));

    // Crisp sculpted equatorial dark dust ring (silhouette contrast)
    const dustRing = new THREE.Mesh(
      new THREE.TorusGeometry(12.0, 0.36, 12, 96),
      new THREE.MeshBasicMaterial({
        color: '#1c1008',
        transparent: true,
        opacity: 0.78,
      })
    );
    dustRing.rotation.x = Math.PI / 2;
    group.add(dustRing);

    const coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#fde68a',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreGlow.scale.set(12, 7.5, 1);
    group.add(coreGlow);

    const haloMesh = this.createDarkMatterHalo(16.5);
    group.add(haloMesh);
    group.add(this.createClickableHitbox(13.5, 'sombrero', 'Sombrero Galaxy (M104)'));

    return { id: 'sombrero', group, starMat, haloMesh, clusterPos, spinRate: 0.12 };
  }

  private createM87Elliptical(clusterPos: THREE.Vector3): GalaxyInstance {
    const rand = mulberry32(404);
    const group = new THREE.Group();

    const starCount = 19000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    const cCore = new THREE.Color('#fff7ed');
    const cMid = new THREE.Color('#fbbf24');
    const cOuter = new THREE.Color('#ea580c');

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      const r = Math.pow(rand(), 2.1) * 15.0;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      positions[i3] = r * Math.sin(ph) * Math.cos(th) * 1.15;
      positions[i3 + 1] = r * Math.cos(ph) * 0.92;
      positions[i3 + 2] = r * Math.sin(ph) * Math.sin(th) * 1.02;

      const frac = Math.min(1, r / 13.0);
      const c = cCore.clone().lerp(cMid, Math.min(1, frac * 1.5)).lerp(cOuter, frac * 0.8);
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
      sizes[i] = 0.55 + Math.pow(rand(), 2) * 1.1;
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const starMat = this.createStarMaterial();
    group.add(new THREE.Points(geo, starMat));

    // Relativistic Astrophysical Plasma Jet (5,000 ly beam at 0.99c)
    const jetAxis = new THREE.Vector3(0.45, 0.85, 0.25).normalize();
    const jetQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), jetAxis);
    const jetGroup = new THREE.Group();
    jetGroup.quaternion.copy(jetQuat);

    // Bright approaching jet + fainter Doppler-dimmed counter-jet
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.14, 20, 24, 1, true), beamMat);
    beamCone.position.y = 10.0;
    jetGroup.add(beamCone);

    const counterBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.85, 16, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#818cf8',
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    counterBeam.position.y = -8.0;
    jetGroup.add(counterBeam);

    // Animated plasma knots streaming along the jet
    const jetCount = 260;
    const jPos = new Float32Array(jetCount * 3);
    const jVel = new Float32Array(jetCount);
    for (let i = 0; i < jetCount; i++) {
      const y = (rand() - 0.15) * 20;
      const spread = Math.abs(y) * 0.045 + 0.08;
      jPos[i * 3] = (rand() - 0.5) * spread;
      jPos[i * 3 + 1] = y;
      jPos[i * 3 + 2] = (rand() - 0.5) * spread;
      jVel[i] = 5.5 + rand() * 5.0;
    }
    const jGeo = new THREE.BufferGeometry();
    jGeo.setAttribute('position', new THREE.BufferAttribute(jPos, 3));
    this.jetParticles = new THREE.Points(
      jGeo,
      new THREE.PointsMaterial({
        size: 0.65,
        map: getStarSpriteTexture(),
        color: '#7dd3fc',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.jetVelocities = jVel;
    jetGroup.add(this.jetParticles);
    group.add(jetGroup);

    // Brilliant M87* active galactic nucleus core
    const coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#fed7aa',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreGlow.scale.set(11, 11, 1);
    group.add(coreGlow);

    const haloMesh = this.createDarkMatterHalo(17.2);
    group.add(haloMesh);
    group.add(this.createClickableHitbox(14.0, 'm87', 'Messier 87 & Relativistic Jet'));

    return { id: 'm87', group, starMat, haloMesh, clusterPos, spinRate: 0.05 };
  }

  private createWhirlpoolPair(clusterPos: THREE.Vector3): GalaxyInstance {
    const rand = mulberry32(505);
    const group = new THREE.Group();
    group.rotation.set(-0.24, 0.1, 0.16);

    const primaryCount = 17500;
    const companionCount = 4500;
    const bridgeCount = 1600;
    const total = primaryCount + companionCount + bridgeCount;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);

    const cCore = new THREE.Color('#fffbeb');
    const cArm = new THREE.Color('#22d3ee');
    const cPink = new THREE.Color('#f472b6');
    const cComp = new THREE.Color('#fde68a');

    const compCenter = new THREE.Vector3(12.2, 0.4, -3.5);

    for (let i = 0; i < total; i++) {
      const i3 = i * 3;
      if (i < primaryCount) {
        // Grand-design 2-arm spiral M51
        const r = Math.pow(rand(), 0.78) * 11.5;
        const arm = i % 2;
        const angle = arm * Math.PI + r * 0.65 + (rand() - 0.5) * (0.28 + (r / 11.5) * 0.45);
        positions[i3] = Math.cos(angle) * r;
        positions[i3 + 1] = (rand() - 0.5) * (0.75 * (1 - r / 14));
        positions[i3 + 2] = Math.sin(angle) * r;

        const c = cCore.clone().lerp(cArm, Math.min(1, r / 8.5));
        if (rand() < 0.08 && r > 2.2) c.lerp(cPink, 0.8);
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
        sizes[i] = 0.5 + Math.pow(rand(), 1.9) * 1.1;
      } else if (i < primaryCount + companionCount) {
        // Companion dwarf galaxy NGC 5195
        const r = Math.pow(rand(), 1.7) * 4.2;
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        positions[i3] = compCenter.x + r * Math.sin(ph) * Math.cos(th);
        positions[i3 + 1] = compCenter.y + r * Math.cos(ph) * 0.55;
        positions[i3 + 2] = compCenter.z + r * Math.sin(ph) * Math.sin(th);
        const c = cCore.clone().lerp(cComp, r / 4.2);
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
        sizes[i] = 0.55 + rand() * 0.8;
      } else {
        // Luminous tidal star bridge connecting M51 arm to NGC 5195
        const t = rand();
        const start = new THREE.Vector3(7.4, 0, -2.5);
        const mid = new THREE.Vector3(10.5, 0.6, -5.2);
        const p = new THREE.Vector3()
          .copy(start)
          .multiplyScalar((1 - t) * (1 - t))
          .addScaledVector(mid, 2 * (1 - t) * t)
          .addScaledVector(compCenter, t * t);
        positions[i3] = p.x + (rand() - 0.5) * 1.1;
        positions[i3 + 1] = p.y + (rand() - 0.5) * 0.45;
        positions[i3 + 2] = p.z + (rand() - 0.5) * 1.1;
        const c = cArm.clone().lerp(cComp, t);
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
        sizes[i] = 0.55 + rand() * 0.7;
      }
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const starMat = this.createStarMaterial();
    group.add(new THREE.Points(geo, starMat));

    const coreA = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#fef08a',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreA.scale.set(7.2, 7.2, 1);
    group.add(coreA);

    const coreB = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#fed7aa',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreB.position.copy(compCenter);
    coreB.scale.set(5.2, 5.2, 1);
    group.add(coreB);

    const haloMesh = this.createDarkMatterHalo(16.2);
    group.add(haloMesh);
    group.add(this.createClickableHitbox(13.5, 'whirlpool', 'Whirlpool Galaxy Pair (M51)'));

    return { id: 'whirlpool', group, starMat, haloMesh, clusterPos, spinRate: 0.13 };
  }

  public update(dt: number, elapsed: number, params: GalaxyParams): void {
    this.gridHelper.visible = params.showCoordinateGrid && params.viewMode === 'focus';

    this.galaxies.forEach((inst) => {
      inst.starMat.uniforms.uTime.value = elapsed;
      const isSelected = inst.id === params.selectedGalaxy;

      if (params.viewMode === 'focus') {
        inst.group.visible = isSelected;
        inst.group.position.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 6));
        inst.group.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 6));
        inst.haloMesh.visible = isSelected && params.showDarkMatterHalo;
      } else {
        inst.group.visible = true;
        inst.group.position.lerp(inst.clusterPos, Math.min(1, dt * 4.5));
        const s = isSelected ? 0.85 : 0.62;
        inst.group.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, dt * 5));
        inst.haloMesh.visible = params.showDarkMatterHalo;
      }

      inst.group.rotation.y += dt * inst.spinRate * params.rotationSpeed;
    });

    // Stream relativistic plasma knots along M87 jet
    if (this.jetParticles && this.jetVelocities) {
      const posAttr = this.jetParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.jetVelocities.length; i++) {
        let y = posAttr.getY(i) + dt * this.jetVelocities[i] * Math.max(0.25, params.rotationSpeed);
        if (y > 20) y = 0.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }
  }
}
