import * as THREE from 'three';
import { lorentzFactor } from '../physics/relativity';
import { SpecialRelativityParams } from '../types/cosmos';
import { getSoftGlowTexture, getStarSpriteTexture, mulberry32 } from './textures';
import { ClickableTag } from './UniverseRealm';

const ALPHA_CENTAURI_LY = 4.37;

export class SpecialRelativityRealm {
  public readonly group = new THREE.Group();
  public readonly clickables: THREE.Object3D[] = [];

  // Relativistic Aberration + Doppler starfield
  private starMat: THREE.ShaderMaterial;

  // Starship (length-contracts along Z axis!)
  private shipGroup = new THREE.Group();
  private engineGlow!: THREE.Sprite;

  // Passing length-contracted distance rings
  private ringsGroup = new THREE.Group();
  private distanceRings: THREE.Mesh[] = [];

  // Dual 3D Einstein Light Clocks (Stationary vs. Moving frame)
  private lightClocksGroup = new THREE.Group();
  private statPhoton: THREE.Mesh;
  private movPhoton: THREE.Mesh;
  private movMirrorGroup = new THREE.Group();
  private movZigzagLine: THREE.Line;
  private zigzagHistory: THREE.Vector3[] = [];
  private statPhase = 0;
  private movPhase = 0;

  // Twin Paradox simulation state
  private earthYears = 0;
  private shipYears = 0;
  private distanceLy = 0;
  private tripPhase: 'idle' | 'outbound' | 'inbound' | 'complete' = 'idle';
  private lastResetCounter = 0;

  constructor() {
    this.group.name = 'SpecialRelativityRealm';

    // 1. 4,500-star Relativistic Aberration & Doppler Shift Sky Sphere
    const rand = mulberry32(1905);
    const count = 4500;
    const dirs = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const radii = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      dirs[i * 3] = Math.sin(phi) * Math.cos(theta);
      dirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta);
      dirs[i * 3 + 2] = Math.cos(phi);
      sizes[i] = 0.65 + Math.pow(rand(), 2.2) * 2.2;
      radii[i] = 44 + rand() * 34;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(dirs, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));

    this.starMat = new THREE.ShaderMaterial({
      uniforms: {
        uBeta: { value: 0.0 },
        uTime: { value: 0.0 },
        uTexture: { value: getStarSpriteTexture() },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aRadius;
        uniform float uBeta;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          // Rest-frame star direction; ship travels along -Z
          vec3 dir = normalize(position);
          // cos(theta) relative to forward direction (-Z)
          float cosT = -dir.z;

          // Exact Special Relativistic Aberration: cos(theta') = (cosT + beta) / (1 + beta * cosT)
          float denom = max(0.02, 1.0 + uBeta * cosT);
          float cosTp = clamp((cosT + uBeta) / denom, -0.9999, 0.9999);
          float sinTp = sqrt(max(0.0, 1.0 - cosTp * cosTp));

          vec2 xy = dir.xy;
          float xyLen = length(xy);
          vec2 xyNorm = xyLen > 0.0001 ? xy / xyLen : vec2(1.0, 0.0);

          vec3 aberratedDir = vec3(xyNorm * sinTp, -cosTp);
          vec3 worldPos = aberratedDir * aRadius;

          // Relativistic Doppler shift factor: D = 1 / (gamma * (1 - beta * cosTp))
          float gamma = 1.0 / sqrt(max(0.002, 1.0 - uBeta * uBeta));
          float doppler = 1.0 / (gamma * max(0.04, 1.0 - uBeta * cosTp));

          // Color shift: D > 1 blueshifts to cyan/violet; D < 1 redshifts to amber/crimson
          vec3 colRest = vec3(0.95, 0.97, 1.0);
          vec3 colBlue = vec3(0.45, 0.85, 1.0);
          vec3 colViolet = vec3(0.68, 0.52, 1.0);
          vec3 colRed = vec3(1.0, 0.34, 0.16);

          if (doppler >= 1.0) {
            float t = clamp((doppler - 1.0) * 0.75, 0.0, 1.0);
            vColor = mix(colRest, colBlue, min(1.0, t * 1.4));
            vColor = mix(vColor, colViolet, clamp((doppler - 2.2) * 0.4, 0.0, 0.75));
          } else {
            float t = clamp((1.0 - doppler) * 1.45, 0.0, 1.0);
            vColor = mix(colRest, colRed, t);
          }

          // Relativistic beaming brightens forward stars and dims trailing stars
          float beaming = clamp(pow(doppler, 1.15), 0.22, 2.8);
          vAlpha = clamp(0.45 + beaming * 0.45, 0.18, 1.0);

          vec4 mv = modelViewMatrix * vec4(worldPos, 1.0);
          gl_PointSize = aSize * (0.85 + beaming * 0.55) * uPixelRatio * (260.0 / max(10.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uTexture, gl_PointCoord);
          if (tex.a < 0.03) discard;
          gl_FragColor = vec4(vColor, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.group.add(new THREE.Points(starGeo, this.starMat));

    // 2. Build sleek 3D Relativistic Starship (pointing along -Z)
    this.buildStarship();
    this.group.add(this.shipGroup);

    // 3. Build passing Light-Year Distance Rings (demonstrating Length Contraction!)
    for (let i = 0; i < 14; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(9.5, 0.055, 8, 64),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#22d3ee' : '#6366f1',
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
        })
      );
      ring.position.z = -35 + i * 5.5;
      this.distanceRings.push(ring);
      this.ringsGroup.add(ring);
    }
    this.group.add(this.ringsGroup);

    // 4. Build Dual 3D Einstein Light Clocks
    const clocks = this.buildLightClocks();
    this.statPhoton = clocks.statPhoton;
    this.movPhoton = clocks.movPhoton;
    this.movZigzagLine = clocks.zigzagLine;
    this.group.add(this.lightClocksGroup);
  }

  private buildStarship(): void {
    // Sleek futuristic relativistic probe hull aligned along Z axis (nose at -Z)
    const hullMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.78,
      roughness: 0.25,
      emissive: '#0c4a6e',
      emissiveIntensity: 0.35,
    });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.92, 4.6, 24), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -3.4;
    this.shipGroup.add(nose);

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.15, 4.4, 24), hullMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.z = 1.1;
    this.shipGroup.add(fuselage);

    // Magnetic Bussard ramjet collector ring
    const collector = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.08, 12, 48),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.85,
      })
    );
    collector.position.z = -1.2;
    this.shipGroup.add(collector);

    // Three sleek radiator fins
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.8, 2.4),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.55,
        })
      );
      fin.position.set(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 1.8);
      fin.rotation.z = a - Math.PI / 2;
      this.shipGroup.add(fin);
    }

    // Relativistic antimatter drive plume at +Z
    this.engineGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#38bdf8',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.engineGlow.position.set(0, 0, 4.1);
    this.engineGlow.scale.set(3.5, 3.5, 1);
    this.shipGroup.add(this.engineGlow);

    // Clickable hull hitbox
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 3.2, 9.5),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData = {
      objectId: 'twin-paradox',
      label: 'Relativistic Starship (Length Contraction & Twin Paradox)',
    } satisfies ClickableTag;
    this.clickables.push(hit);
    this.shipGroup.add(hit);
  }

  private buildLightClocks(): {
    statPhoton: THREE.Mesh;
    movPhoton: THREE.Mesh;
    zigzagLine: THREE.Line;
  } {
    this.lightClocksGroup.position.set(0, 4.4, -2.5);

    const mirrorGeo = new THREE.BoxGeometry(2.4, 0.12, 1.2);
    const statMirrorMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.72,
    });
    const movMirrorMat = new THREE.MeshBasicMaterial({
      color: '#f472b6',
      transparent: true,
      opacity: 0.78,
    });

    // Left: Stationary Observer Light Clock (x = -5.5)
    const statGroup = new THREE.Group();
    statGroup.position.x = -5.5;
    const sTop = new THREE.Mesh(mirrorGeo, statMirrorMat);
    sTop.position.y = 2.0;
    const sBot = new THREE.Mesh(mirrorGeo, statMirrorMat);
    sBot.position.y = -2.0;
    statGroup.add(sTop, sBot);

    // Vertical beam guide
    const vGuide = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -2.0, 0),
        new THREE.Vector3(0, 2.0, 0),
      ]),
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45 })
    );
    statGroup.add(vGuide);

    const statPhoton = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
    );
    statGroup.add(statPhoton);

    // Clickable hitbox for Light Clock explanation
    const clockHit = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 4.6, 2.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    clockHit.userData = {
      objectId: 'light-clock',
      label: 'Einstein Light Clock (Why Motion Slows Time)',
    } satisfies ClickableTag;
    this.clickables.push(clockHit);
    statGroup.add(clockHit);
    this.lightClocksGroup.add(statGroup);

    // Right: Moving Frame Light Clock (oscillating horizontally to show diagonal zigzag path!)
    const mTop = new THREE.Mesh(mirrorGeo, movMirrorMat);
    mTop.position.y = 2.0;
    const mBot = new THREE.Mesh(mirrorGeo, movMirrorMat);
    mBot.position.y = -2.0;
    this.movMirrorGroup.add(mTop, mBot);
    this.movMirrorGroup.position.x = 5.5;
    this.lightClocksGroup.add(this.movMirrorGroup);

    const movPhoton = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#fbcfe8' })
    );
    this.lightClocksGroup.add(movPhoton);

    // Diagonal zigzag photon trail
    const zigzagLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: '#f472b6',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      })
    );
    this.lightClocksGroup.add(zigzagLine);

    return { statPhoton, movPhoton, zigzagLine };
  }

  public update(
    dt: number,
    elapsed: number,
    params: SpecialRelativityParams
  ): {
    earthYears: number;
    shipYears: number;
    distanceLy: number;
    tripPhase: 'idle' | 'outbound' | 'inbound' | 'complete';
  } {
    const beta = THREE.MathUtils.clamp(params.velocityC, 0, 0.995);
    const gamma = lorentzFactor(beta);

    // 1. Update Relativistic Aberration & Doppler shader
    this.starMat.uniforms.uBeta.value = beta;
    this.starMat.uniforms.uTime.value = elapsed;

    // 2. Apply exact Lorentz Length Contraction along direction of travel (Z)
    const contractedZ = Math.max(0.12, 1 / gamma);
    this.shipGroup.scale.set(1, 1, contractedZ);
    const engineScale = 1.6 + beta * 5.2 + Math.sin(elapsed * 18) * 0.25;
    this.engineGlow.scale.set(engineScale, engineScale, 1);

    // 3. Rush length-contracted distance rings past the spacecraft
    this.ringsGroup.visible = params.showLengthGrid;
    const ringSpacing = 5.5 * Math.max(0.18, 1 / gamma);
    const ringSpeed = 2.0 + beta * 38.0;
    this.distanceRings.forEach((ring, i) => {
      const totalSpan = ringSpacing * this.distanceRings.length;
      const offset = ((elapsed * ringSpeed + i * ringSpacing) % totalSpan) - totalSpan * 0.55;
      ring.position.z = offset;
      // Doppler color tint on approaching vs receding rings
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (offset < 0) {
        mat.color.set('#38bdf8').lerp(new THREE.Color('#a78bfa'), beta * 0.7);
      } else {
        mat.color.set('#38bdf8').lerp(new THREE.Color('#fb7185'), beta * 0.8);
      }
    });

    // 4. Animate Dual Einstein Light Clocks
    this.lightClocksGroup.visible = params.showLightClock;
    if (params.showLightClock) {
      const baseFreq = 1.35;
      this.statPhase += dt * baseFreq;
      // Moving clock ticks slower by exact 1/γ because photon covers longer diagonal path at constant c!
      this.movPhase += (dt * baseFreq) / gamma;

      // Triangle wave -2..+2 for bouncing photons
      const tri = (p: number) => {
        const f = ((p % 2) + 2) % 2;
        return f < 1 ? -2 + f * 4 : 2 - (f - 1) * 4;
      };

      this.statPhoton.position.set(0, tri(this.statPhase), 0);

      // Moving clock glides smoothly across x = 2.0 .. 9.5 proportional to beta
      const glideSpan = 1.2 + beta * 4.2;
      const movX = 5.5 + Math.sin(elapsed * (0.4 + beta * 1.1)) * glideSpan;
      this.movMirrorGroup.position.x = movX;
      const movY = tri(this.movPhase);
      this.movPhoton.position.set(movX, movY, 0);

      // Update diagonal photon path trace
      this.zigzagHistory.push(new THREE.Vector3(movX, movY, 0));
      if (this.zigzagHistory.length > 90) this.zigzagHistory.shift();
      this.movZigzagLine.geometry.dispose();
      this.movZigzagLine.geometry = new THREE.BufferGeometry().setFromPoints(this.zigzagHistory);
    }

    // 5. Twin Paradox Alpha Centauri round-trip simulation
    if (params.twinTripResetCounter !== this.lastResetCounter) {
      this.lastResetCounter = params.twinTripResetCounter;
      this.earthYears = 0;
      this.shipYears = 0;
      this.distanceLy = 0;
      this.tripPhase = 'idle';
    }

    if (params.twinTripRunning) {
      if (this.tripPhase === 'idle' || this.tripPhase === 'complete') {
        if (this.tripPhase === 'complete') {
          this.earthYears = 0;
          this.shipYears = 0;
          this.distanceLy = 0;
        }
        this.tripPhase = 'outbound';
      }

      const simBeta = Math.max(0.15, beta);
      const simGamma = lorentzFactor(simBeta);
      const dtYears = dt * 1.45; // 1.45 Earth years per real second

      if (this.tripPhase === 'outbound') {
        this.earthYears += dtYears;
        this.shipYears += dtYears / simGamma;
        this.distanceLy += dtYears * simBeta;
        if (this.distanceLy >= ALPHA_CENTAURI_LY) {
          this.distanceLy = ALPHA_CENTAURI_LY;
          this.tripPhase = 'inbound';
        }
      } else if (this.tripPhase === 'inbound') {
        this.earthYears += dtYears;
        this.shipYears += dtYears / simGamma;
        this.distanceLy -= dtYears * simBeta;
        if (this.distanceLy <= 0) {
          this.distanceLy = 0;
          this.tripPhase = 'complete';
        }
      }
    }

    return {
      earthYears: this.earthYears,
      shipYears: this.shipYears,
      distanceLy: this.distanceLy,
      tripPhase: this.tripPhase,
    };
  }
}
