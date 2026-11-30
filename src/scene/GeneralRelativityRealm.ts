import * as THREE from 'three';
import {
  gravitationalTimeDilation,
  massProfileFromSlider,
  orbitalVelocityC,
} from '../physics/relativity';
import { GeneralRelativityParams } from '../types/cosmos';
import { getSoftGlowTexture } from './textures';
import { ClickableTag } from './UniverseRealm';

interface GeodesicRay {
  line: THREE.Line;
  photon: THREE.Mesh;
  points: THREE.Vector3[];
  impactB: number;
  phase: number;
}

export class GeneralRelativityRealm {
  public readonly group = new THREE.Group();
  public readonly clickables: THREE.Object3D[] = [];

  // Central mass objects
  private horizonMesh: THREE.Mesh;
  private horizonMat: THREE.MeshBasicMaterial;
  private photonSphereHalo: THREE.Mesh;
  private photonHaloMat: THREE.ShaderMaterial;
  private accretionDisk: THREE.Mesh;
  private accretionMat: THREE.ShaderMaterial;
  private lensedTopArc: THREE.Mesh;

  // Spacetime fabric (2D Flamm paraboloid well)
  private fabricLines: THREE.LineSegments;
  private fabricBasePos: Float32Array;
  private fabricPosAttr: THREE.BufferAttribute;

  // 3D Volumetric warped spacetime lattice
  private volumetricLines: THREE.LineSegments;
  private volumetricBasePos: Float32Array;
  private volumetricPosAttr: THREE.BufferAttribute;

  // Gravitational lensing light rays
  private raysGroup = new THREE.Group();
  private rays: GeodesicRay[] = [];
  private lastPulseCounter = 0;

  // Orbiting telemetry probe
  private probeGroup = new THREE.Group();
  private probeRing: THREE.Mesh;
  private probeOrbitRing: THREE.Line;
  private probeAngle = 0.6;
  private probeClockAccum = 0;
  private distantClockAccum = 0;

  private lastMass = -1;

  constructor() {
    this.group.name = 'GeneralRelativityRealm';

    // 1. Central Event Horizon / Star sphere
    this.horizonMat = new THREE.MeshBasicMaterial({ color: '#020204' });
    this.horizonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 48), this.horizonMat);
    this.horizonMesh.userData = {
      objectId: 'black-hole-horizon',
      label: 'Event Horizon & Spacetime Singularity',
    } satisfies ClickableTag;
    this.group.add(this.horizonMesh);
    this.clickables.push(this.horizonMesh);

    // 2. Photon Sphere & Gravitational Lensing Rim Shader
    this.photonHaloMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorInner: { value: new THREE.Color('#fff7ed') },
        uColorOuter: { value: new THREE.Color('#f59e0b') },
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
        uniform float uTime;
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float ndotv = abs(dot(vNormal, vView));
          float ring = pow(1.0 - ndotv, 3.2);
          float sharpRing = smoothstep(0.18, 0.42, 1.0 - ndotv) * (1.0 - smoothstep(0.42, 0.72, 1.0 - ndotv));
          float shimmer = 0.88 + 0.12 * sin(uTime * 3.0);
          vec3 col = mix(uColorOuter, uColorInner, sharpRing);
          float alpha = clamp((ring * 1.1 + sharpRing * 0.95) * shimmer, 0.0, 0.95);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.photonSphereHalo = new THREE.Mesh(
      new THREE.SphereGeometry(2.75, 48, 48),
      this.photonHaloMat
    );
    this.group.add(this.photonSphereHalo);

    // 3. Relativistic Doppler-Beamed Accretion Disk (custom GLSL)
    this.accretionMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vLocalPos;
        void main() {
          vUv = uv;
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vLocalPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float r = length(vLocalPos.xy);
          float innerR = 2.8;
          float outerR = 11.2;
          float normR = (r - innerR) / (outerR - innerR);
          if (normR < 0.0 || normR > 1.0) discard;

          float angle = atan(vLocalPos.y, vLocalPos.x);
          // Keplerian differential orbital shear (inner gas swirls faster)
          float swirl = angle + (3.2 / max(0.32, normR + 0.25)) - uTime * (1.8 / max(0.35, normR + 0.35));

          float bands = noise(vec2(normR * 14.0, swirl * 2.2)) * 0.55
                      + noise(vec2(normR * 28.0, swirl * 5.0 - uTime * 0.8)) * 0.3
                      + noise(vec2(normR * 52.0, swirl * 9.0)) * 0.15;

          // Radial brightness profile (brightest near ISCO, fading smoothly out)
          float radialMask = smoothstep(0.0, 0.08, normR) * pow(1.0 - normR, 1.45);

          // Relativistic Doppler beaming: left side approaching (+brighter, bluer), right receding (dimmer, redder)
          float doppler = clamp(0.5 - 0.5 * cos(angle), 0.0, 1.0);
          float beamingBoost = mix(0.48, 1.55, pow(doppler, 1.25));

          vec3 hotInner = vec3(1.0, 0.96, 0.88);
          vec3 blueShift = vec3(0.58, 0.84, 1.0);
          vec3 amberMid = vec3(1.0, 0.56, 0.14);
          vec3 redOuter = vec3(0.75, 0.16, 0.05);

          vec3 baseCol = mix(hotInner, amberMid, smoothstep(0.0, 0.42, normR));
          baseCol = mix(baseCol, redOuter, smoothstep(0.42, 1.0, normR));
          // Blend blueshift on approaching side
          baseCol = mix(baseCol, blueShift, doppler * 0.38 * (1.0 - normR * 0.5));

          float intensity = (0.45 + bands * 0.95) * radialMask * beamingBoost;
          gl_FragColor = vec4(baseCol * (1.15 + intensity * 0.6), clamp(intensity * 0.95, 0.0, 0.96));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.accretionDisk = new THREE.Mesh(
      new THREE.RingGeometry(2.75, 11.4, 128, 16),
      this.accretionMat
    );
    this.accretionDisk.rotation.x = Math.PI / 2 - 0.16;
    this.accretionDisk.rotation.z = 0.08;
    this.group.add(this.accretionDisk);

    // Gravitationally lensed upper/lower light arch (classic Gargantua bent back-disk illusion)
    const lensedGeo = new THREE.TorusGeometry(3.55, 0.52, 24, 96);
    this.lensedTopArc = new THREE.Mesh(
      lensedGeo,
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.lensedTopArc.rotation.y = 0.2;
    this.group.add(this.lensedTopArc);

    // 4. Build 2D Spacetime Fabric Grid (Flamm's Paraboloid well)
    const fabricData = this.build2DFabricGrid(26, 38);
    this.fabricLines = fabricData.lines;
    this.fabricBasePos = fabricData.basePositions;
    this.fabricPosAttr = fabricData.posAttr;
    this.group.add(this.fabricLines);

    // 5. Build 3D Volumetric Spacetime Lattice (curves inward in 3D!)
    const volData = this.build3DVolumetricGrid(20, 6);
    this.volumetricLines = volData.lines;
    this.volumetricBasePos = volData.basePositions;
    this.volumetricPosAttr = volData.posAttr;
    this.group.add(this.volumetricLines);

    // 6. Build Curved Gravitational Lensing Geodesic Rays
    this.buildGeodesicRays();
    this.group.add(this.raysGroup);

    // 7. Build Orbiting Telemetry Probe + Orbit Guide
    const probeCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      new THREE.MeshBasicMaterial({ color: '#34d399' })
    );
    probeCore.userData = {
      objectId: 'orbiting-probe',
      label: 'Near-Horizon Clock Probe',
    } satisfies ClickableTag;
    this.clickables.push(probeCore);
    this.probeGroup.add(probeCore);

    this.probeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 32),
      new THREE.MeshBasicMaterial({
        color: '#6ee7b7',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.probeRing.rotation.x = Math.PI / 2;
    this.probeGroup.add(this.probeRing);

    const probeGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#34d399',
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    probeGlow.scale.set(2.4, 2.4, 1);
    this.probeGroup.add(probeGlow);
    this.group.add(this.probeGroup);

    // Circular orbit preview ring
    const orbitPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      orbitPts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    }
    this.probeOrbitRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.35,
      })
    );
    this.group.add(this.probeOrbitRing);
  }

  private build2DFabricGrid(
    halfSize: number,
    divisions: number
  ): {
    lines: THREE.LineSegments;
    basePositions: Float32Array;
    posAttr: THREE.BufferAttribute;
  } {
    const verts: number[] = [];
    const step = (halfSize * 2) / divisions;
    const subSegs = 48;

    for (let i = 0; i <= divisions; i++) {
      const coord = -halfSize + i * step;
      for (let s = 0; s < subSegs; s++) {
        const a0 = -halfSize + (s / subSegs) * halfSize * 2;
        const a1 = -halfSize + ((s + 1) / subSegs) * halfSize * 2;
        // X-line
        verts.push(a0, -2.5, coord, a1, -2.5, coord);
        // Z-line
        verts.push(coord, -2.5, a0, coord, -2.5, a1);
      }
    }

    const basePositions = new Float32Array(verts);
    const positions = new Float32Array(verts);
    const colors = new Float32Array(verts.length);

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      lines: new THREE.LineSegments(geo, mat),
      basePositions,
      posAttr,
    };
  }

  private build3DVolumetricGrid(
    halfSize: number,
    steps: number
  ): {
    lines: THREE.LineSegments;
    basePositions: Float32Array;
    posAttr: THREE.BufferAttribute;
  } {
    const verts: number[] = [];
    const step = (halfSize * 2) / steps;
    const segs = 14;

    for (let ix = 0; ix <= steps; ix++) {
      for (let iy = 0; iy <= steps; iy++) {
        const x = -halfSize + ix * step;
        const y = -halfSize + iy * step;
        for (let s = 0; s < segs; s++) {
          const z0 = -halfSize + (s / segs) * halfSize * 2;
          const z1 = -halfSize + ((s + 1) / segs) * halfSize * 2;
          verts.push(x, y, z0, x, y, z1);
          verts.push(x, z0, y, x, z1, y);
          verts.push(z0, x, y, z1, x, y);
        }
      }
    }

    const basePositions = new Float32Array(verts);
    const positions = new Float32Array(verts);
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);

    const mat = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      lines: new THREE.LineSegments(geo, mat),
      basePositions,
      posAttr,
    };
  }

  private buildGeodesicRays(): void {
    const impacts = [-13.5, -9.8, -7.2, -5.3, 5.3, 7.2, 9.8, 13.5];
    impacts.forEach((impactB, idx) => {
      const geo = new THREE.BufferGeometry();
      const mat = new THREE.LineBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      line.userData = {
        objectId: 'gravitational-lensing',
        label: 'Gravitational Lensing Light Geodesic',
      } satisfies ClickableTag;
      this.clickables.push(line);
      this.raysGroup.add(line);

      const photon = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
      );
      this.raysGroup.add(photon);

      this.rays.push({
        line,
        photon,
        points: [],
        impactB,
        phase: (idx * 0.11) % 1,
      });
    });
  }

  private deformSpacetimeAndRays(massSolarLog: number): void {
    const profile = massProfileFromSlider(massSolarLog);
    const depth = profile.wellDepth;
    const rHoriz = profile.horizonRadius;

    // 1. Deform 2D spacetime fabric (smooth Flamm's paraboloid depression)
    const fPos = this.fabricPosAttr.array as Float32Array;
    const fCol = (this.fabricLines.geometry.getAttribute('color') as THREE.BufferAttribute)
      .array as Float32Array;
    const baseCol = new THREE.Color('#38bdf8');
    const deepCol = new THREE.Color('#f59e0b');
    const hotCol = new THREE.Color('#fb7185');

    for (let i = 0; i < this.fabricBasePos.length; i += 3) {
      const x = this.fabricBasePos[i];
      const z = this.fabricBasePos[i + 2];
      const r = Math.sqrt(x * x + z * z);
      const effR = Math.max(r, rHoriz * 0.85);
      // Gravitational potential funnel -GM/r blended smoothly
      const depression = (depth * 4.2) / Math.pow(effR + 1.5, 0.95);
      const y = -2.2 - depression;

      fPos[i] = x;
      fPos[i + 1] = y;
      fPos[i + 2] = z;

      const heat = THREE.MathUtils.clamp(depression / 12.5, 0, 1);
      const c = baseCol.clone().lerp(deepCol, Math.min(1, heat * 1.4));
      if (heat > 0.65) c.lerp(hotCol, (heat - 0.65) * 2.5);
      fCol[i] = c.r;
      fCol[i + 1] = c.g;
      fCol[i + 2] = c.b;
    }
    this.fabricPosAttr.needsUpdate = true;
    (this.fabricLines.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;

    // 2. Deform 3D volumetric spacetime lattice radially inward toward the mass
    const vPos = this.volumetricPosAttr.array as Float32Array;
    for (let i = 0; i < this.volumetricBasePos.length; i += 3) {
      const x = this.volumetricBasePos[i];
      const y = this.volumetricBasePos[i + 1];
      const z = this.volumetricBasePos[i + 2];
      const r = Math.sqrt(x * x + y * y + z * z);
      if (r < 0.01) {
        vPos[i] = x;
        vPos[i + 1] = y;
        vPos[i + 2] = z;
      } else {
        const pull = Math.min(r * 0.65, (depth * 2.6) / (r * 0.55 + 2.2));
        const factor = (r - pull) / r;
        vPos[i] = x * factor;
        vPos[i + 1] = y * factor;
        vPos[i + 2] = z * factor;
      }
    }
    this.volumetricPosAttr.needsUpdate = true;

    // 3. Recompute curved gravitational lensing light geodesics (RK2 integration with GR deflection)
    const gmStrength = 1.6 + massSolarLog * 3.1;
    this.rays.forEach((ray) => {
      const pts: THREE.Vector3[] = [];
      const pos = new THREE.Vector3(-25, 1.35, ray.impactB);
      const vel = new THREE.Vector3(1.0, 0, 0);
      const step = 0.42;

      for (let s = 0; s < 130; s++) {
        pts.push(pos.clone());
        const r = pos.length();
        if (r < rHoriz * 1.05 || r > 32) break;

        // Effective GR photon acceleration proportional to -3*GM*L^2 / r^5 + Newtonian focus term
        const rHat = pos.clone().divideScalar(r);
        const deflect = (gmStrength * 1.95) / Math.pow(r, 2.05);
        vel.addScaledVector(rHat, -deflect * step).normalize();
        pos.addScaledVector(vel, step);
      }
      ray.points = pts;
      ray.line.geometry.dispose();
      ray.line.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    });

    // 4. Scale central mass appearance (Star vs Neutron Star vs Black Hole)
    const scaleFactor = rHoriz / 2.2;
    this.horizonMesh.scale.setScalar(scaleFactor);
    this.photonSphereHalo.scale.setScalar(scaleFactor * 1.06);
    this.lensedTopArc.scale.setScalar(scaleFactor * 1.05);

    if (massSolarLog < 0.7) {
      // Main-sequence star (bright golden-white sphere)
      this.horizonMat.color.set('#fde68a');
      this.photonHaloMat.uniforms.uColorOuter.value.set('#f59e0b');
    } else if (massSolarLog < 1.5) {
      // Neutron star (intense cyan-white pulsar glow)
      this.horizonMat.color.set('#e0f2fe');
      this.photonHaloMat.uniforms.uColorOuter.value.set('#38bdf8');
    } else {
      // Black hole event horizon (absolute pitch black)
      this.horizonMat.color.set('#010103');
      this.photonHaloMat.uniforms.uColorOuter.value.set('#f59e0b');
    }
  }

  public update(
    dt: number,
    elapsed: number,
    params: GeneralRelativityParams
  ): { distantTime: number; probeTime: number } {
    if (Math.abs(params.massSolarLog - this.lastMass) > 0.002) {
      this.lastMass = params.massSolarLog;
      this.deformSpacetimeAndRays(params.massSolarLog);
    }

    const profile = massProfileFromSlider(params.massSolarLog);
    const isBlackHole = params.massSolarLog >= 1.5;

    this.accretionDisk.visible = params.showAccretionDisk && isBlackHole;
    this.lensedTopArc.visible = params.showAccretionDisk && isBlackHole;
    this.fabricLines.visible = params.gridMode === 'fabric' || params.gridMode === 'both';
    this.volumetricLines.visible = params.gridMode === 'volumetric' || params.gridMode === 'both';
    this.raysGroup.visible = params.showLightRays;

    this.photonHaloMat.uniforms.uTime.value = elapsed;
    this.accretionMat.uniforms.uTime.value = elapsed;

    // Reset photon pulse waves when user clicks "Fire Photon Wave"
    if (params.photonPulseCounter !== this.lastPulseCounter) {
      this.lastPulseCounter = params.photonPulseCounter;
      this.rays.forEach((ray) => {
        ray.phase = 0;
      });
    }

    // Animate photons racing along curved null geodesics
    this.rays.forEach((ray) => {
      if (ray.points.length < 2) return;
      if (params.simRunning) {
        ray.phase = (ray.phase + dt * 0.42) % 1.0;
      }
      const exactIdx = ray.phase * (ray.points.length - 1);
      const idx = Math.floor(exactIdx);
      const frac = exactIdx - idx;
      const p0 = ray.points[idx];
      const p1 = ray.points[Math.min(idx + 1, ray.points.length - 1)];
      ray.photon.position.lerpVectors(p0, p1, frac);
    });

    // Update orbiting telemetry probe & gravitational time dilation clocks
    const orbitVisualR = profile.horizonRadius * (0.95 + params.probeRadiusRs * 0.72);
    const dilationRate = gravitationalTimeDilation(params.probeRadiusRs);
    const orbVel = orbitalVelocityC(params.probeRadiusRs);

    if (params.simRunning) {
      this.probeAngle += dt * (0.35 + orbVel * 1.45);
      this.distantClockAccum += dt;
      this.probeClockAccum += dt * dilationRate;
    }

    const wellDip =
      (profile.wellDepth * 4.2) / Math.pow(Math.max(orbitVisualR, profile.horizonRadius * 0.85) + 1.5, 0.95);
    const probeY =
      this.fabricLines.visible ? -1.4 - wellDip * 0.45 : 0.0;

    this.probeGroup.position.set(
      Math.cos(this.probeAngle) * orbitVisualR,
      probeY,
      Math.sin(this.probeAngle) * orbitVisualR
    );
    // Blinking proper-time pulse ring visually ticks at the probe's dilated clock rate!
    const pulse = 0.5 + 0.5 * Math.sin(this.probeClockAccum * Math.PI * 2);
    this.probeRing.scale.setScalar(0.8 + pulse * 0.55);
    (this.probeRing.material as THREE.MeshBasicMaterial).opacity = 0.35 + pulse * 0.65;

    this.probeOrbitRing.scale.set(orbitVisualR, 1, orbitVisualR);
    this.probeOrbitRing.position.y = probeY;

    return {
      distantTime: this.distantClockAccum,
      probeTime: this.probeClockAccum,
    };
  }
}
