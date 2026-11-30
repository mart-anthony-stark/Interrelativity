import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { LiveTelemetry, RealmId, SimState } from '../types/cosmos';
import { GalaxyRealm } from './GalaxyRealm';
import { GeneralRelativityRealm } from './GeneralRelativityRealm';
import { SpacetimeConeRealm } from './SpacetimeConeRealm';
import { SpecialRelativityRealm } from './SpecialRelativityRealm';
import { getStarSpriteTexture, mulberry32 } from './textures';
import { ClickableTag, UniverseRealm } from './UniverseRealm';

interface CameraPreset {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS: Record<RealmId, CameraPreset> = {
  universes: {
    pos: new THREE.Vector3(0, 14, 42),
    target: new THREE.Vector3(0, 0, 0),
  },
  galaxies: {
    pos: new THREE.Vector3(0, 14, 24),
    target: new THREE.Vector3(0, 0, 0),
  },
  'general-relativity': {
    pos: new THREE.Vector3(16, 13, 22),
    target: new THREE.Vector3(0, -1.5, 0),
  },
  'special-relativity': {
    pos: new THREE.Vector3(12, 6.5, 16),
    target: new THREE.Vector3(0, 1.8, -1.5),
  },
  'spacetime-cone': {
    pos: new THREE.Vector3(17, 10, 21),
    target: new THREE.Vector3(0, 0.5, 0),
  },
};

export interface CosmosCallbacks {
  onSelectObject: (objectId: string) => void;
  onTelemetry: (telemetry: LiveTelemetry) => void;
}

export class CosmosEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  // Background deep-field stars
  private bgStars: THREE.Points;

  // All 5 interactive 3D realms
  private universeRealm: UniverseRealm;
  private galaxyRealm: GalaxyRealm;
  private grRealm: GeneralRelativityRealm;
  private srRealm: SpecialRelativityRealm;
  private coneRealm: SpacetimeConeRealm;

  // Camera transition interpolation
  private desiredCamPos = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();
  private isTransitioning = false;
  private lastRealm: RealmId | null = null;
  private lastGalaxyView: string = '';
  private lastMultiverseToggle: boolean = false;

  // Raycasting & Touch tracking
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-99, -99);
  private pointerDownPos = new THREE.Vector2();
  private activePointers = new Set<number>();
  private hadMultiTouch = false;
  private hoveredLabel: string | null = null;
  private resizeObserver: ResizeObserver | null = null;

  // State & Loop
  private state: SimState;
  private callbacks: CosmosCallbacks;
  private rafId = 0;
  private clock = new THREE.Clock();
  private telemetryTimer = 0;
  private disposed = false;

  constructor(container: HTMLElement, initialState: SimState, callbacks: CosmosCallbacks) {
    this.container = container;
    this.state = initialState;
    this.callbacks = callbacks;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(height, 1);

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 640 ? 1.75 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Lighting
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#03050b');

    const ambient = new THREE.AmbientLight('#94a3b8', 0.9);
    const keyLight = new THREE.DirectionalLight('#e0f2fe', 1.8);
    keyLight.position.set(18, 24, 15);
    const rimLight = new THREE.DirectionalLight('#a78bfa', 0.9);
    rimLight.position.set(-20, -10, -18);
    this.scene.add(ambient, keyLight, rimLight);

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(this.getResponsiveFov(aspect), aspect, 0.1, 800);
    const initialPreset = CAMERA_PRESETS[initialState.realm];
    this.camera.position.copy(this.adjustPosForAspect(initialPreset.pos, initialPreset.target));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 175;
    this.controls.minDistance = 6;
    this.controls.rotateSpeed = 0.85;
    this.controls.target.copy(initialPreset.target);
    this.controls.addEventListener('start', () => {
      // Cancel automated camera glide the instant user drags
      this.isTransitioning = false;
    });

    // 4. Post-processing Bloom
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.46, 0.48, 0.42);
    this.composer.addPass(this.bloomPass);

    // 5. Background Deep-Space Starfield
    this.bgStars = this.createBackgroundStars();
    this.scene.add(this.bgStars);

    // 6. Instantiate all 5 realms
    this.universeRealm = new UniverseRealm();
    this.galaxyRealm = new GalaxyRealm();
    this.grRealm = new GeneralRelativityRealm();
    this.srRealm = new SpecialRelativityRealm();
    this.coneRealm = new SpacetimeConeRealm();

    this.scene.add(
      this.universeRealm.group,
      this.galaxyRealm.group,
      this.grRealm.group,
      this.srRealm.group,
      this.coneRealm.group
    );

    this.syncRealmVisibility(initialState);
    this.lastRealm = initialState.realm;
    this.lastGalaxyView = initialState.galaxy.viewMode;
    this.lastMultiverseToggle = initialState.universe.showMultiverse;

    // 7. Listeners
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel);

    this.animate();
  }

  private createBackgroundStars(): THREE.Points {
    const rand = mulberry32(2026);
    const count = 3200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#ddd6fe'),
      new THREE.Color('#fef3c7'),
    ];

    for (let i = 0; i < count; i++) {
      const r = 160 + rand() * 180;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      pos[i * 3 + 2] = r * Math.cos(ph);

      const c = palette[Math.floor(rand() * palette.length)];
      const dim = 0.45 + rand() * 0.55;
      col[i * 3] = c.r * dim;
      col[i * 3 + 1] = c.g * dim;
      col[i * 3 + 2] = c.b * dim;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 1.5,
        map: getStarSpriteTexture(),
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
  }

  public updateState(next: SimState): void {
    const realmChanged = next.realm !== this.lastRealm;
    const galaxyViewChanged =
      next.realm === 'galaxies' && next.galaxy.viewMode !== this.lastGalaxyView;
    const multiverseChanged =
      next.realm === 'universes' && next.universe.showMultiverse !== this.lastMultiverseToggle;

    this.state = next;
    this.syncRealmVisibility(next);

    if (realmChanged) {
      this.lastRealm = next.realm;
      const preset = CAMERA_PRESETS[next.realm];
      this.flyTo(preset.pos, preset.target);
    }

    if (galaxyViewChanged) {
      this.lastGalaxyView = next.galaxy.viewMode;
      if (next.galaxy.viewMode === 'cluster') {
        this.flyTo(new THREE.Vector3(0, 34, 62), new THREE.Vector3(0, 0, 0));
      } else {
        this.flyTo(CAMERA_PRESETS.galaxies.pos, CAMERA_PRESETS.galaxies.target);
      }
    }

    if (multiverseChanged) {
      this.lastMultiverseToggle = next.universe.showMultiverse;
      if (next.universe.showMultiverse) {
        this.flyTo(new THREE.Vector3(6, 22, 68), new THREE.Vector3(0, 2, -4));
      } else {
        this.flyTo(CAMERA_PRESETS.universes.pos, CAMERA_PRESETS.universes.target);
      }
    }
  }

  public resetCamera(): void {
    const preset = CAMERA_PRESETS[this.state.realm];
    if (this.state.realm === 'galaxies' && this.state.galaxy.viewMode === 'cluster') {
      this.flyTo(new THREE.Vector3(0, 34, 62), new THREE.Vector3(0, 0, 0));
    } else if (this.state.realm === 'universes' && this.state.universe.showMultiverse) {
      this.flyTo(new THREE.Vector3(6, 22, 68), new THREE.Vector3(0, 2, -4));
    } else {
      this.flyTo(preset.pos, preset.target);
    }
  }

  private getResponsiveFov(aspect: number): number {
    if (aspect >= 1) return 50;
    return Math.min(64, 50 + (1 - aspect) * 24);
  }

  private adjustPosForAspect(pos: THREE.Vector3, target: THREE.Vector3): THREE.Vector3 {
    const aspect = this.camera ? this.camera.aspect : window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect >= 1) return pos.clone();
    const scale = Math.min(1.38, 1 + (1 - aspect) * 0.55);
    return target.clone().add(pos.clone().sub(target).multiplyScalar(scale));
  }

  private flyTo(pos: THREE.Vector3, target: THREE.Vector3): void {
    this.desiredCamPos.copy(this.adjustPosForAspect(pos, target));
    this.desiredTarget.copy(target);
    this.isTransitioning = true;
  }

  private syncRealmVisibility(s: SimState): void {
    this.universeRealm.group.visible = s.realm === 'universes';
    this.galaxyRealm.group.visible = s.realm === 'galaxies';
    this.grRealm.group.visible = s.realm === 'general-relativity';
    this.srRealm.group.visible = s.realm === 'special-relativity';
    this.coneRealm.group.visible = s.realm === 'spacetime-cone';

    // Hide static background stars in Special Relativity so the Aberration/Doppler starfield is pure
    this.bgStars.visible = s.realm !== 'special-relativity';
  }

  private getActiveClickables(): THREE.Object3D[] {
    switch (this.state.realm) {
      case 'universes':
        return this.universeRealm.clickables;
      case 'galaxies':
        return this.galaxyRealm.clickables;
      case 'general-relativity':
        return this.grRealm.clickables;
      case 'special-relativity':
        return this.srRealm.clickables;
      case 'spacetime-cone':
        return this.coneRealm.clickables;
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = this.getResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 640 ? 1.75 : 2));
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
  };

  private updatePointerNDC(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      this.hoveredLabel = null;
      return;
    }
    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.getActiveClickables(), false);
    const visibleHit = hits.find((h) => this.isObjectVisibleInHierarchy(h.object));
    if (visibleHit && visibleHit.object.userData?.label) {
      this.hoveredLabel = (visibleHit.object.userData as ClickableTag).label;
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.hoveredLabel = null;
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size > 1) {
      this.hadMultiTouch = true;
    } else {
      this.hadMultiTouch = false;
      this.pointerDownPos.set(e.clientX, e.clientY);
    }
    if (e.pointerType === 'touch') {
      this.hoveredLabel = null;
    }
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.hadMultiTouch = false;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    const wasMulti = this.hadMultiTouch;
    if (this.activePointers.size === 0) {
      this.hadMultiTouch = false;
    }
    if (wasMulti) return;

    // Only trigger object selection on a crisp click/tap (not an orbit drag)
    const maxDrift = e.pointerType === 'touch' ? 14 : 6;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > maxDrift) return;

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.getActiveClickables(), false);
    const visibleHit = hits.find((h) => this.isObjectVisibleInHierarchy(h.object));
    if (visibleHit && visibleHit.object.userData?.objectId) {
      const tag = visibleHit.object.userData as ClickableTag;
      this.callbacks.onSelectObject(tag.objectId);
    }
  };

  private isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera transition
    if (this.isTransitioning) {
      const alpha = Math.min(1, dt * 3.8);
      this.camera.position.lerp(this.desiredCamPos, alpha);
      this.controls.target.lerp(this.desiredTarget, alpha);
      if (
        this.camera.position.distanceTo(this.desiredCamPos) < 0.08 &&
        this.controls.target.distanceTo(this.desiredTarget) < 0.08
      ) {
        this.isTransitioning = false;
      }
    }

    this.controls.update();
    this.bgStars.rotation.y += dt * 0.006;

    // Update active realm
    let grClocks = { distantTime: 0, probeTime: 0 };
    let srTwin = {
      earthYears: 0,
      shipYears: 0,
      distanceLy: 0,
      tripPhase: 'idle' as 'idle' | 'outbound' | 'inbound' | 'complete',
    };

    if (this.state.realm === 'universes') {
      this.universeRealm.update(dt, elapsed, this.state.universe);
    } else if (this.state.realm === 'galaxies') {
      this.galaxyRealm.update(dt, elapsed, this.state.galaxy);
    } else if (this.state.realm === 'general-relativity') {
      grClocks = this.grRealm.update(dt, elapsed, this.state.gr);
    } else if (this.state.realm === 'special-relativity') {
      srTwin = this.srRealm.update(dt, elapsed, this.state.sr);
    } else if (this.state.realm === 'spacetime-cone') {
      this.coneRealm.update(dt, elapsed, this.state.cone);
    }

    // Throttle React telemetry callback to ~15Hz for ultra-smooth 60fps WebGL rendering
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.065) {
      this.telemetryTimer = 0;
      this.callbacks.onTelemetry({
        grDistantTime: grClocks.distantTime,
        grProbeTime: grClocks.probeTime,
        srEarthYears: srTwin.earthYears,
        srShipYears: srTwin.shipYears,
        srDistanceLy: srTwin.distanceLy,
        srTripPhase: srTwin.tripPhase,
        hoveredLabel: this.hoveredLabel,
      });
    }

    this.composer.render();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerCancel);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
