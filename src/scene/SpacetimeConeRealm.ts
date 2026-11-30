import * as THREE from 'three';
import { lorentzFactor } from '../physics/relativity';
import { SpacetimeConeParams } from '../types/cosmos';
import { getSoftGlowTexture } from './textures';
import { ClickableTag } from './UniverseRealm';

export class SpacetimeConeRealm {
  public readonly group = new THREE.Group();
  public readonly clickables: THREE.Object3D[] = [];

  private coneHeight = 11;
  private futurePulseRing: THREE.Mesh;

  // Boosted moving observer frame (x' simultaneity plane + ct' worldline)
  private boostedPlane: THREE.Mesh;
  private boostedGrid: THREE.GridHelper;
  private boostedAxisLine: THREE.Line;
  private simultaneityGroup = new THREE.Group();

  // Hyperboloids of constant proper time τ
  private hyperboloidGroup = new THREE.Group();

  // Worldlines (Stationary, Accelerating Rocket, Photon)
  private worldlinesGroup = new THREE.Group();

  // Two rest-frame simultaneous events A (-6, 0) and B (+6, 0)
  private eventAProjLine: THREE.Line;
  private eventBProjLine: THREE.Line;
  private eventAMarker: THREE.Mesh;
  private eventBMarker: THREE.Mesh;

  private pulsePhase = 0;

  constructor() {
    this.group.name = 'SpacetimeConeRealm';

    // 1. Future & Past 45° Minkowski Light Cones (r = ct)
    const futureConeGeo = new THREE.ConeGeometry(this.coneHeight, this.coneHeight, 64, 1, true);
    futureConeGeo.rotateX(Math.PI); // apex at origin (0,0,0), opening upward along +Y (+ct)
    futureConeGeo.translate(0, this.coneHeight / 2, 0);

    const futureConeMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color('#22d3ee') },
        uColorB: { value: new THREE.Color('#f472b6') },
      },
      vertexShader: `
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float h = clamp(vPos.y / 11.0, 0.0, 1.0);
          float rim = pow(1.0 - abs(dot(vNormal, vView)), 1.5);
          float stripes = 0.85 + 0.15 * sin(vPos.y * 4.5);
          vec3 col = mix(uColorA, uColorB, h);
          float alpha = (0.11 + rim * 0.38) * (1.0 - h * 0.45) * stripes;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    const futureCone = new THREE.Mesh(futureConeGeo, futureConeMat);
    futureCone.userData = {
      objectId: 'light-cone-causality',
      label: 'Future Light Cone (Causal Future)',
    } satisfies ClickableTag;
    this.clickables.push(futureCone);
    this.group.add(futureCone);

    // Past Light Cone (opening downward along -Y)
    const pastConeGeo = new THREE.ConeGeometry(this.coneHeight, this.coneHeight, 64, 1, true);
    pastConeGeo.translate(0, -this.coneHeight / 2, 0);
    const pastConeMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color('#a78bfa') },
        uColorB: { value: new THREE.Color('#f59e0b') },
      },
      vertexShader: futureConeMat.vertexShader,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float h = clamp(-vPos.y / 11.0, 0.0, 1.0);
          float rim = pow(1.0 - abs(dot(vNormal, vView)), 1.5);
          vec3 col = mix(uColorA, uColorB, h);
          float alpha = (0.09 + rim * 0.32) * (1.0 - h * 0.45);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const pastCone = new THREE.Mesh(pastConeGeo, pastConeMat);
    pastCone.userData = {
      objectId: 'light-cone-causality',
      label: 'Past Light Cone (Causal Past)',
    } satisfies ClickableTag;
    this.clickables.push(pastCone);
    this.group.add(pastCone);

    // Crisp 45-degree photon generator lines on cone rims
    const genPts: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cx = Math.cos(a) * this.coneHeight;
      const cz = Math.sin(a) * this.coneHeight;
      genPts.push(-cx, -this.coneHeight, -cz, cx, this.coneHeight, cz);
    }
    const genGeo = new THREE.BufferGeometry();
    genGeo.setAttribute('position', new THREE.Float32BufferAttribute(genPts, 3));
    this.group.add(
      new THREE.LineSegments(
        genGeo,
        new THREE.LineBasicMaterial({
          color: '#fde047',
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
        })
      )
    );

    // Expanding light pulse ring rising up the Future Light Cone
    this.futurePulseRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.04, 12, 64),
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      })
    );
    this.futurePulseRing.rotation.x = Math.PI / 2;
    this.group.add(this.futurePulseRing);

    // Origin "HERE & NOW" glowing singularity dot
    const originGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: '#ffffff',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    originGlow.scale.set(2.2, 2.2, 1);
    this.group.add(originGlow);

    // 2. Rest-Frame Spatial Plane (t = 0) & Vertical Time Axis (ct)
    const restGrid = new THREE.GridHelper(24, 16, 0x38bdf8, 0x1e293b);
    (restGrid.material as THREE.Material).transparent = true;
    (restGrid.material as THREE.Material).opacity = 0.32;
    this.group.add(restGrid);

    const ctAxis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -this.coneHeight - 1.5, 0),
        new THREE.Vector3(0, this.coneHeight + 1.8, 0),
      ]),
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.8 })
    );
    this.group.add(ctAxis);

    // 3. Lorentz-Boosted Simultaneity Plane (t' = 0) + Boosted Time Axis (ct')
    this.boostedPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshBasicMaterial({
        color: '#f472b6',
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.boostedPlane.rotation.x = Math.PI / 2;
    this.simultaneityGroup.add(this.boostedPlane);

    this.boostedGrid = new THREE.GridHelper(22, 12, 0xf472b6, 0x831843);
    (this.boostedGrid.material as THREE.Material).transparent = true;
    (this.boostedGrid.material as THREE.Material).opacity = 0.42;
    this.simultaneityGroup.add(this.boostedGrid);

    this.boostedAxisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -this.coneHeight, 0),
        new THREE.Vector3(0, this.coneHeight, 0),
      ]),
      new THREE.LineBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.95 })
    );
    this.simultaneityGroup.add(this.boostedAxisLine);
    this.group.add(this.simultaneityGroup);

    // 4. Two spacelike-separated Events A (-6.5, 0, 0) & B (+6.5, 0, 0)
    // Simultaneous in Rest Frame (t = 0), but NON-simultaneous in Boosted Frame!
    this.eventAMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#34d399' })
    );
    this.eventAMarker.position.set(-6.5, 0, 0);
    this.eventAMarker.userData = {
      objectId: 'light-cone-causality',
      label: 'Event A (x = −6.5, t = 0) — Relativity of Simultaneity',
    } satisfies ClickableTag;
    this.clickables.push(this.eventAMarker);
    this.group.add(this.eventAMarker);

    this.eventBMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' })
    );
    this.eventBMarker.position.set(6.5, 0, 0);
    this.eventBMarker.userData = {
      objectId: 'light-cone-causality',
      label: 'Event B (x = +6.5, t = 0) — Relativity of Simultaneity',
    } satisfies ClickableTag;
    this.clickables.push(this.eventBMarker);
    this.group.add(this.eventBMarker);

    this.eventAProjLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.9 })
    );
    this.eventBProjLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.9 })
    );
    this.group.add(this.eventAProjLine, this.eventBProjLine);

    // 5. Constant Proper-Time Invariant Hyperboloids (c²t² - r² = τ²)
    this.buildHyperboloids();
    this.group.add(this.hyperboloidGroup);

    // 6. Curved Accelerating Worldline inside the light cone
    this.buildWorldlines();
    this.group.add(this.worldlinesGroup);
  }

  private buildHyperboloids(): void {
    const taus = [3.5, 6.8];
    taus.forEach((tau) => {
      // Upper and lower hyperboloid profile rings in XY and ZY planes
      [-1, 1].forEach((sign) => {
        for (let rot = 0; rot < 4; rot++) {
          const pts: THREE.Vector3[] = [];
          const angle = (rot / 4) * Math.PI;
          for (let r = -7.2; r <= 7.2; r += 0.35) {
            const t = Math.sqrt(tau * tau + r * r);
            if (t > this.coneHeight) continue;
            pts.push(new THREE.Vector3(Math.cos(angle) * r, sign * t, Math.sin(angle) * r));
          }
          const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({
              color: sign > 0 ? '#38bdf8' : '#a78bfa',
              transparent: true,
              opacity: 0.34,
            })
          );
          this.hyperboloidGroup.add(line);
        }
      });
    });
  }

  private buildWorldlines(): void {
    // Accelerating rocket curved timelike worldline (always steeper than 45°!)
    const rocketPts: THREE.Vector3[] = [];
    for (let t = -9.5; t <= 9.5; t += 0.25) {
      const x = Math.sin(t * 0.24) * 2.8;
      const z = (Math.cos(t * 0.24) - 1) * 1.4;
      rocketPts.push(new THREE.Vector3(x, t, z));
    }
    const rocketLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(rocketPts),
      new THREE.LineBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.9,
      })
    );
    this.worldlinesGroup.add(rocketLine);
  }

  public update(dt: number, _elapsed: number, params: SpacetimeConeParams): void {
    const beta = THREE.MathUtils.clamp(params.lorentzBeta, -0.85, 0.85);
    const tiltAngle = Math.atan(beta); // Exact Minkowski tilt angle for x' and ct' axes!

    // Tilt the moving observer's plane of simultaneity (t' = 0 => ct = beta * x)
    this.simultaneityGroup.visible = params.showSimultaneityPlanes;
    this.boostedPlane.rotation.set(Math.PI / 2, tiltAngle, 0, 'ZYX');
    this.boostedGrid.rotation.set(0, 0, tiltAngle);

    // Update boosted time worldline ct' (x = beta * ct)
    const maxT = this.coneHeight;
    const axisPts = [
      new THREE.Vector3(-beta * maxT, -maxT, 0),
      new THREE.Vector3(beta * maxT, maxT, 0),
    ];
    this.boostedAxisLine.geometry.dispose();
    this.boostedAxisLine.geometry = new THREE.BufferGeometry().setFromPoints(axisPts);

    // Show vertical displacement between Events A/B (at t=0) and the boosted NOW plane (t = beta * x)
    const yNowAtA = beta * -6.5;
    const yNowAtB = beta * 6.5;
    this.eventAProjLine.geometry.dispose();
    this.eventAProjLine.geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-6.5, 0, 0),
      new THREE.Vector3(-6.5, yNowAtA, 0),
    ]);
    this.eventBProjLine.geometry.dispose();
    this.eventBProjLine.geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(6.5, 0, 0),
      new THREE.Vector3(6.5, yNowAtB, 0),
    ]);

    // Scale event markers subtly with gamma to indicate boosted observation
    const gScale = 0.95 + (lorentzFactor(beta) - 1) * 0.15;
    this.eventAMarker.scale.setScalar(Math.min(1.4, gScale));
    this.eventBMarker.scale.setScalar(Math.min(1.4, gScale));

    this.hyperboloidGroup.visible = params.showHyperboloids;
    this.worldlinesGroup.visible = params.showWorldlines;

    // Expanding light pulse ring ascending the Future Light Cone at 45° (r = ct)
    this.futurePulseRing.visible = params.animateLightPulse;
    if (params.animateLightPulse) {
      this.pulsePhase = (this.pulsePhase + dt * 0.28) % 1.0;
      const r = Math.max(0.08, this.pulsePhase * this.coneHeight);
      this.futurePulseRing.position.y = r;
      this.futurePulseRing.scale.set(r, r, 1);
      (this.futurePulseRing.material as THREE.MeshBasicMaterial).opacity =
        (1.0 - this.pulsePhase) * 0.95;
    }
  }
}
