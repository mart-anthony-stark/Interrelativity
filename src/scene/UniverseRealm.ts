import * as THREE from 'three';
import { cosmologyAtEpoch } from '../physics/relativity';
import { UniverseParams } from '../types/cosmos';
import { getSoftGlowTexture, getStarSpriteTexture, mulberry32 } from './textures';

export interface ClickableTag {
  objectId: string;
  label: string;
}

export class UniverseRealm {
  public readonly group = new THREE.Group();
  public readonly clickables: THREE.Object3D[] = [];

  private cosmicWebGroup = new THREE.Group();
  private cmbShell: THREE.Mesh;
  private cmbMaterial: THREE.ShaderMaterial;
  private multiverseGroup = new THREE.Group();
  private pocketBubbles: {
    group: THREE.Group;
    basePos: THREE.Vector3;
    phase: number;
    shader: THREE.ShaderMaterial;
  }[] = [];

  private currentScale = 1.0;

  constructor() {
    this.group.name = 'UniverseRealm';

    // 1. Build 3D Cosmic Web (supercluster nodes + dark matter filaments + dust galaxies)
    this.buildCosmicWeb();
    this.group.add(this.cosmicWebGroup);

    // 2. Build CMB Horizon Shell with procedural thermal fluctuation shader
    this.cmbMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTempFactor: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        varying vec3 vViewDir;
        void main() {
          vPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uTempFactor;
        varying vec3 vNormal;
        varying vec3 vPos;
        varying vec3 vViewDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          vec3 dir = normalize(vPos);
          float n = noise(dir * 5.0 + uTime * 0.04) * 0.55 + noise(dir * 12.0 - uTime * 0.03) * 0.3 + noise(dir * 24.0) * 0.15;
          float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 2.2);

          // CMB blue-cyan-gold thermal anisotropy palette
          vec3 coldCol = vec3(0.12, 0.28, 0.72);
          vec3 midCol  = vec3(0.42, 0.25, 0.85);
          vec3 hotCol  = vec3(0.98, 0.62, 0.24);
          vec3 cmbCol = mix(coldCol, midCol, smoothstep(0.25, 0.55, n));
          cmbCol = mix(cmbCol, hotCol, smoothstep(0.55, 0.82, n));

          // Early hot universe glows brighter amber-white
          vec3 earlyHot = vec3(1.0, 0.76, 0.38);
          vec3 col = mix(cmbCol, earlyHot, clamp(uTempFactor, 0.0, 0.75));

          float alpha = (0.07 + fresnel * 0.42) * (1.0 + uTempFactor * 0.45);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    this.cmbShell = new THREE.Mesh(new THREE.SphereGeometry(20, 64, 64), this.cmbMaterial);
    this.cmbShell.userData = {
      objectId: 'observable-universe',
      label: 'Observable Universe Horizon (CMB)',
    } satisfies ClickableTag;
    this.group.add(this.cmbShell);
    this.clickables.push(this.cmbShell);

    // 3. Build Multiverse Pocket Universes
    this.buildMultiverse();
    this.group.add(this.multiverseGroup);
  }

  private buildCosmicWeb(): void {
    const rand = mulberry32(42019);
    const nodeCount = 95;
    const nodes: THREE.Vector3[] = [];

    // Generate supercluster nodes inside a sphere of radius 17.5 (leaving subtle voids!)
    const voidCenter1 = new THREE.Vector3(6.5, 2.5, -5.0);
    const voidCenter2 = new THREE.Vector3(-7.0, -3.5, 4.5);

    while (nodes.length < nodeCount) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 17.2 * Math.cbrt(rand());
      const p = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );
      if (p.distanceTo(voidCenter1) < 4.8 || p.distanceTo(voidCenter2) < 4.5) continue;
      nodes.push(p);
    }

    // Build filament connections between nearby superclusters
    const linePositions: number[] = [];
    const lineColors: number[] = [];
    const colA = new THREE.Color('#6366f1');
    const colB = new THREE.Color('#38bdf8');
    const colHot = new THREE.Color('#f59e0b');

    const filamentPoints: number[] = [];
    const filamentPointColors: number[] = [];

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = nodes[i].distanceTo(nodes[j]);
        if (d < 6.4) {
          linePositions.push(
            nodes[i].x,
            nodes[i].y,
            nodes[i].z,
            nodes[j].x,
            nodes[j].y,
            nodes[j].z
          );
          const intensity = 1.0 - d / 6.4;
          const c1 = colA.clone().lerp(colB, intensity);
          const c2 = colB.clone().lerp(colHot, intensity * 0.45);
          lineColors.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);

          // Scatter luminous galaxy particles organically along each dark-matter filament
          const count = Math.floor(14 + intensity * 26);
          for (let k = 0; k < count; k++) {
            const t = rand();
            const spread = 0.25 + Math.sin(t * Math.PI) * 0.85;
            const px =
              THREE.MathUtils.lerp(nodes[i].x, nodes[j].x, t) + (rand() - 0.5) * spread;
            const py =
              THREE.MathUtils.lerp(nodes[i].y, nodes[j].y, t) + (rand() - 0.5) * spread;
            const pz =
              THREE.MathUtils.lerp(nodes[i].z, nodes[j].z, t) + (rand() - 0.5) * spread;
            filamentPoints.push(px, py, pz);

            const mixC = colB.clone().lerp(colHot, Math.pow(rand(), 2.2));
            if (rand() > 0.6) mixC.lerp(new THREE.Color('#c084fc'), 0.55);
            filamentPointColors.push(mixC.r, mixC.g, mixC.b);
          }
        }
      }
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cosmicWebGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    // Galaxy clusters scattered along filaments
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(filamentPoints, 3));
    ptGeo.setAttribute('color', new THREE.Float32BufferAttribute(filamentPointColors, 3));
    const ptMat = new THREE.PointsMaterial({
      size: 0.34,
      map: getStarSpriteTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cosmicWebGroup.add(new THREE.Points(ptGeo, ptMat));

    // Glowing supercluster core nodes
    const nodePositions = new Float32Array(nodes.length * 3);
    const nodeColors = new Float32Array(nodes.length * 3);
    nodes.forEach((n, idx) => {
      nodePositions[idx * 3] = n.x;
      nodePositions[idx * 3 + 1] = n.y;
      nodePositions[idx * 3 + 2] = n.z;
      const c = new THREE.Color('#fff5e6').lerp(new THREE.Color('#7dd3fc'), rand() * 0.5);
      nodeColors[idx * 3] = c.r;
      nodeColors[idx * 3 + 1] = c.g;
      nodeColors[idx * 3 + 2] = c.b;
    });
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));
    const nodeMat = new THREE.PointsMaterial({
      size: 1.55,
      map: getSoftGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cosmicWebGroup.add(new THREE.Points(nodeGeo, nodeMat));

    // Clickable Laniakea Supercluster core hotspot
    const laniakeaMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 24, 24),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.14,
        wireframe: true,
      })
    );
    laniakeaMesh.position.set(0, 0, 0);
    laniakeaMesh.userData = {
      objectId: 'cosmic-web',
      label: 'Laniakea Supercluster & Cosmic Web',
    } satisfies ClickableTag;
    this.cosmicWebGroup.add(laniakeaMesh);
    this.clickables.push(laniakeaMesh);
  }

  private buildMultiverse(): void {
    const pockets: {
      pos: [number, number, number];
      radius: number;
      colorA: string;
      colorB: string;
      objectId: string;
      label: string;
    }[] = [
      {
        pos: [34, 11, -18],
        radius: 9.2,
        colorA: '#fb7185',
        colorB: '#f97316',
        objectId: 'pocket-alpha',
        label: 'Pocket Universe α (High Dark Energy)',
      },
      {
        pos: [-36, -9, -15],
        radius: 8.4,
        colorA: '#34d399',
        colorB: '#06b6d4',
        objectId: 'pocket-omega',
        label: 'Pocket Universe Ω (Closed High-Gravity)',
      },
      {
        pos: [8, 28, -32],
        radius: 7.5,
        colorA: '#c084fc',
        colorB: '#ec4899',
        objectId: 'multiverse-inflation',
        label: 'Inflationary Pocket Bubble γ',
      },
      {
        pos: [-22, 20, 26],
        radius: 6.8,
        colorA: '#60a5fa',
        colorB: '#a78bfa',
        objectId: 'multiverse-inflation',
        label: 'Inflationary Pocket Bubble δ',
      },
    ];

    pockets.forEach((p, idx) => {
      const bubbleGroup = new THREE.Group();
      const basePos = new THREE.Vector3(...p.pos);
      bubbleGroup.position.copy(basePos);

      const shader = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColA: { value: new THREE.Color(p.colorA) },
          uColB: { value: new THREE.Color(p.colorB) },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vPos;
          void main() {
            vPos = position;
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColA;
          uniform vec3 uColB;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vPos;
          void main() {
            float fresnel = pow(1.0 - abs(dot(vNormal, vView)), 2.0);
            float wave = 0.5 + 0.5 * sin(vPos.x * 0.7 + uTime * 1.1) * cos(vPos.y * 0.7 - uTime * 0.8);
            vec3 col = mix(uColA, uColB, wave);
            float alpha = 0.12 + fresnel * 0.62;
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

      const sphere = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 40, 40), shader);
      sphere.userData = {
        objectId: p.objectId,
        label: p.label,
      } satisfies ClickableTag;
      bubbleGroup.add(sphere);
      this.clickables.push(sphere);

      // Internal miniature star cluster inside each pocket universe
      const rand = mulberry32(900 + idx * 77);
      const count = 420;
      const pts = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const rr = p.radius * 0.78 * Math.cbrt(rand());
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        pts[i * 3] = rr * Math.sin(ph) * Math.cos(th);
        pts[i * 3 + 1] = rr * Math.sin(ph) * Math.sin(th);
        pts[i * 3 + 2] = rr * Math.cos(ph);
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      const pMat = new THREE.PointsMaterial({
        size: 0.45,
        map: getStarSpriteTexture(),
        color: p.colorA,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      bubbleGroup.add(new THREE.Points(pGeo, pMat));

      this.multiverseGroup.add(bubbleGroup);
      this.pocketBubbles.push({ group: bubbleGroup, basePos, phase: idx * 1.6, shader });
    });

    // Quantum foam false-vacuum connecting gossamer strands
    const foamCount = 1400;
    const rand = mulberry32(7711);
    const foamPos = new Float32Array(foamCount * 3);
    for (let i = 0; i < foamCount; i++) {
      const r = 24 + rand() * 38;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      foamPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      foamPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      foamPos[i * 3 + 2] = r * Math.cos(ph);
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(foamPos, 3));
    const fMat = new THREE.PointsMaterial({
      size: 0.55,
      map: getSoftGlowTexture(),
      color: '#a855f7',
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.multiverseGroup.add(new THREE.Points(fGeo, fMat));
  }

  public update(dt: number, elapsed: number, params: UniverseParams): void {
    const cosmo = cosmologyAtEpoch(params.epochGyr);
    // Smoothly map scaleFactor into visually legible range (0.28x .. 1.95x)
    const targetScale = THREE.MathUtils.clamp(0.25 + cosmo.scaleFactor * 0.75, 0.28, 2.0);
    this.currentScale = THREE.MathUtils.lerp(this.currentScale, targetScale, Math.min(1, dt * 4.5));

    this.cosmicWebGroup.visible = params.showCosmicWeb;
    this.cmbShell.visible = params.showCmbHorizon;
    this.multiverseGroup.visible = params.showMultiverse;

    this.cosmicWebGroup.scale.setScalar(this.currentScale);
    this.cmbShell.scale.setScalar(this.currentScale);

    // Gentle cosmic rotation
    this.cosmicWebGroup.rotation.y += dt * 0.035;
    this.cmbShell.rotation.y -= dt * 0.015;

    // Early universe glows hotter
    const tempFactor = THREE.MathUtils.clamp((1.8 - params.epochGyr) / 1.8, 0, 1);
    this.cmbMaterial.uniforms.uTime.value = elapsed;
    this.cmbMaterial.uniforms.uTempFactor.value = tempFactor;

    // Float pocket universes gently in the inflationary sea
    this.pocketBubbles.forEach((b) => {
      b.shader.uniforms.uTime.value = elapsed;
      b.group.position.y = b.basePos.y + Math.sin(elapsed * 0.45 + b.phase) * 1.4;
      b.group.rotation.y += dt * 0.04;
    });
  }
}
