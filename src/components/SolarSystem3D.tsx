import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Pause,
  Play,
  RotateCcw,
  GitCompare,
  Languages,
  ArrowUpRight,
  Check,
} from 'lucide-react';
import { PLANETS } from '../data/planetsBilingual';
import { UI_TEXT } from '../data/translations';
import { generatePlanetTextures } from '../three/planetTextures';
import { Language, PlanetData, PlanetId } from '../types/planet';
import { useReducedMotion } from '../utils/useReducedMotion';

interface SolarSystem3DProps {
  lang: Language;
  exploredPlanets: PlanetId[];
  completedQuizzes: PlanetId[];
  onToggleLanguage: () => void;
  onSelectPlanet: (planetId: PlanetId) => void;
  onOpenCompare: () => void;
}

const _proj = new THREE.Vector3();
const _world = new THREE.Vector3();
const _camTargetDesired = new THREE.Vector3();
const _camPosDesired = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSunGlowTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 250, 220, 1)');
  grad.addColorStop(0.24, 'rgba(253, 186, 116, 0.85)');
  grad.addColorStop(0.5, 'rgba(234, 88, 12, 0.28)');
  grad.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

function createSunSurfaceTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#FDE047');
  grad.addColorStop(0.5, '#F59E0B');
  grad.addColorStop(1, '#EA580C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 240; i++) {
    const x = ((i * 73) % 512);
    const y = ((i * 137) % 256);
    const r = 4 + (i % 14);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 249, 195, 0.25)' : 'rgba(194, 65, 12, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

export const SolarSystem3D: React.FC<SolarSystem3DProps> = ({
  lang,
  exploredPlanets,
  completedQuizzes,
  onToggleLanguage,
  onSelectPlanet,
  onOpenCompare,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<PlanetId, HTMLButtonElement | null>>({} as Record<PlanetId, HTMLButtonElement | null>);
  const reducedMotion = useReducedMotion();

  const [isPaused, setIsPaused] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetData | null>(null);
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoomingPlanetId, setZoomingPlanetId] = useState<PlanetId | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const isPausedRef = useRef(isPaused);
  const speedRef = useRef(speedMultiplier);
  const reducedRef = useRef(reducedMotion);
  const zoomingRef = useRef<PlanetId | null>(null);
  const onSelectRef = useRef(onSelectPlanet);

  const sceneCtlRef = useRef<{
    resetCamera?: () => void;
    triggerZoomTo?: (id: PlanetId) => void;
  }>({});

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSelectRef.current = onSelectPlanet;
  }, [onSelectPlanet]);

  const strings = UI_TEXT[lang];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x04060c, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04060c);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 320);
    const defaultCamPos = new THREE.Vector3(0, 26, 48);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 12;
    controls.maxDistance = 95;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.15;
    controls.target.set(0, 0, 0);

    // Lighting: Central Sun PointLight + soft space fill
    const sunLight = new THREE.PointLight(0xfff3d6, 3.6, 220, 0.35);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const ambientFill = new THREE.AmbientLight(0x94a3b8, 0.45);
    scene.add(ambientFill);

    const hemiFill = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.32);
    scene.add(hemiFill);

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    // 3D Starfield
    const starCount = 1800;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 90 + Math.random() * 110;
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      starPos[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      starPos[i * 3 + 1] = r * Math.cos(theta);
      starPos[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
    });
    geometriesToDispose.push(starGeo);
    materialsToDispose.push(starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // Glowing Sun + Corona
    const sunSurfCanvas = createSunSurfaceTexture();
    const sunTex = new THREE.CanvasTexture(sunSurfCanvas);
    sunTex.colorSpace = THREE.SRGBColorSpace;
    texturesToDispose.push(sunTex);

    const sunGeo = new THREE.SphereGeometry(2.7, 48, 32);
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
    geometriesToDispose.push(sunGeo);
    materialsToDispose.push(sunMat);
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);

    const glowCanvas = createSunGlowTexture();
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    glowTex.colorSpace = THREE.SRGBColorSpace;
    texturesToDispose.push(glowTex);

    const coronaMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfbbf24,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materialsToDispose.push(coronaMat);
    const coronaSprite = new THREE.Sprite(coronaMat);
    coronaSprite.scale.set(14.5, 14.5, 1);
    scene.add(coronaSprite);

    // Asteroid Belt InstancedMesh between Mars (15.6) and Jupiter (21.0)
    const asteroidCount = 320;
    const astGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const astMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.9,
      metalness: 0.1,
    });
    geometriesToDispose.push(astGeo);
    materialsToDispose.push(astMat);

    const asteroidBelt = new THREE.InstancedMesh(astGeo, astMat, asteroidCount);
    const asteroidMeta = Array.from({ length: asteroidCount }, () => ({
      radius: 17.6 + Math.random() * 1.9,
      angle: Math.random() * Math.PI * 2,
      yOffset: (Math.random() - 0.5) * 0.65,
      speed: 0.04 + Math.random() * 0.03,
      scale: 0.55 + Math.random() * 0.95,
    }));
    for (let i = 0; i < asteroidCount; i++) {
      const m = asteroidMeta[i];
      _dummyObj.position.set(
        Math.cos(m.angle) * m.radius,
        m.yOffset,
        Math.sin(m.angle) * m.radius
      );
      _dummyObj.scale.setScalar(m.scale);
      _dummyObj.rotation.set(m.angle, m.yOffset, 0);
      _dummyObj.updateMatrix();
      asteroidBelt.setMatrixAt(i, _dummyObj.matrix);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);

    // Build all 8 planets + orbit tracks + generous raycast hit proxies
    interface PlanetRig {
      data: PlanetData;
      pivot: THREE.Group;
      spinMesh: THREE.Mesh;
      hitProxy: THREE.Mesh;
      orbitLine: THREE.LineLoop;
      orbitMat: THREE.LineBasicMaterial;
      angle: number;
      moonPivot?: THREE.Group;
    }

    const planetRigs: Record<PlanetId, PlanetRig> = {} as Record<PlanetId, PlanetRig>;
    const hitProxies: THREE.Object3D[] = [];

    const unitSphereGeo = new THREE.SphereGeometry(1, 48, 32);
    geometriesToDispose.push(unitSphereGeo);

    for (const p of PLANETS) {
      // Orbit ring
      const segs = 128;
      const orbitPoints: THREE.Vector3[] = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        orbitPoints.push(
          new THREE.Vector3(
            Math.cos(a) * p.visual.orbitRadius,
            0,
            Math.sin(a) * p.visual.orbitRadius
          )
        );
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
      const orbitMat = new THREE.LineBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.28,
      });
      geometriesToDispose.push(orbitGeo);
      materialsToDispose.push(orbitMat);
      const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
      scene.add(orbitLine);

      // Planet pivot positioned on orbit
      const pivot = new THREE.Group();
      const angle = p.visual.initialAngle;
      pivot.position.set(
        Math.cos(angle) * p.visual.orbitRadius,
        0,
        Math.sin(angle) * p.visual.orbitRadius
      );
      scene.add(pivot);

      const assets = generatePlanetTextures(p.id, { venusRadar: p.id === 'venus' ? false : true });
      const colorTex = new THREE.CanvasTexture(assets.albedoCanvas);
      colorTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(colorTex);

      const planetMat = new THREE.MeshStandardMaterial({
        map: colorTex,
        roughness: p.category === 'terrestrial' ? 0.82 : 0.68,
        metalness: 0.05,
      });
      materialsToDispose.push(planetMat);

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(
        p.id === 'uranus' ? 97.77 : Math.min(30, p.visual.axialTiltDeg)
      );
      pivot.add(tiltGroup);

      const spinMesh = new THREE.Mesh(unitSphereGeo, planetMat);
      spinMesh.scale.setScalar(p.visual.solarSystemRadius);
      tiltGroup.add(spinMesh);

      // Rings for Saturn and Uranus
      if (p.visual.hasRings && assets.ringCanvas) {
        const innerR = p.visual.solarSystemRadius * (p.visual.ringInnerRatio || 1.32);
        const outerR = p.visual.solarSystemRadius * (p.visual.ringOuterRatio || 2.3);
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 72, 1);
        const posAttr = ringGeo.attributes.position;
        const uvAttr = ringGeo.attributes.uv;
        const v3 = new THREE.Vector3();
        for (let i = 0; i < posAttr.count; i++) {
          v3.fromBufferAttribute(posAttr, i);
          uvAttr.setXY(i, (v3.length() - innerR) / (outerR - innerR), 0.5);
        }
        const ringTex = new THREE.CanvasTexture(assets.ringCanvas);
        ringTex.colorSpace = THREE.SRGBColorSpace;
        texturesToDispose.push(ringTex);

        const ringMat = new THREE.MeshStandardMaterial({
          map: ringTex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: p.id === 'saturn' ? 0.92 : 0.68,
          depthWrite: false,
        });
        geometriesToDispose.push(ringGeo);
        materialsToDispose.push(ringMat);
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        tiltGroup.add(ringMesh);
      }

      // Earth's Moon
      let moonPivot: THREE.Group | undefined;
      if (p.id === 'earth') {
        moonPivot = new THREE.Group();
        const moonMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9 });
        materialsToDispose.push(moonMat);
        const moonMesh = new THREE.Mesh(unitSphereGeo, moonMat);
        moonMesh.scale.setScalar(0.16);
        moonMesh.position.set(1.3, 0.12, 0);
        moonPivot.add(moonMesh);
        pivot.add(moonPivot);
      }

      // Generous invisible hit proxy sphere on Layer 1 for crisp clicking
      const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
      materialsToDispose.push(proxyMat);
      const hitProxy = new THREE.Mesh(unitSphereGeo, proxyMat);
      hitProxy.scale.setScalar(Math.max(1.35, p.visual.solarSystemRadius * 1.45));
      hitProxy.layers.set(1);
      hitProxy.userData.planetId = p.id;
      pivot.add(hitProxy);
      hitProxies.push(hitProxy);

      planetRigs[p.id] = {
        data: p,
        pivot,
        spinMesh,
        hitProxy,
        orbitLine,
        orbitMat,
        angle,
        moonPivot,
      };
    }

    // Raycaster restricted to Layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let currentHoveredId: PlanetId | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    // Camera transition state (Reset or Zoom into clicked planet)
    const camMode = {
      type: 'free' as 'free' | 'reset' | 'zoom-in',
      targetPlanetId: null as PlanetId | null,
      zoomProgress: 0,
    };

    const startZoomToPlanet = (id: PlanetId) => {
      if (zoomingRef.current) return;
      zoomingRef.current = id;
      setZoomingPlanetId(id);
      setHoveredPlanet(null);

      if (reducedRef.current) {
        onSelectRef.current(id);
        return;
      }
      camMode.type = 'zoom-in';
      camMode.targetPlanetId = id;
      camMode.zoomProgress = 0;
      controls.enabled = false;
    };

    sceneCtlRef.current = {
      resetCamera: () => {
        camMode.type = 'reset';
        camMode.targetPlanetId = null;
      },
      triggerZoomTo: startZoomToPlanet,
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (camMode.type === 'reset') {
        camMode.type = 'free';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (camMode.type === 'zoom-in') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);

      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as PlanetId;
        if (currentHoveredId !== pid) {
          if (currentHoveredId) {
            planetRigs[currentHoveredId].orbitMat.color.setHex(0x64748b);
            planetRigs[currentHoveredId].orbitMat.opacity = 0.28;
          }
          currentHoveredId = pid;
          planetRigs[pid].orbitMat.color.setHex(0x38bdf8);
          planetRigs[pid].orbitMat.opacity = 0.72;
          setHoveredPlanet(planetRigs[pid].data);
        }
        setHoverCoords({ x: e.clientX, y: e.clientY });
        renderer.domElement.style.cursor = 'pointer';
      } else if (currentHoveredId) {
        planetRigs[currentHoveredId].orbitMat.color.setHex(0x64748b);
        planetRigs[currentHoveredId].orbitMat.opacity = 0.28;
        currentHoveredId = null;
        setHoveredPlanet(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (camMode.type === 'zoom-in') return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 6) return; // User was dragging camera

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as PlanetId;
        startZoomToPlanet(pid);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();

    const updatePlanetLabels = () => {
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      for (const p of PLANETS) {
        const btn = labelRefs.current[p.id];
        if (!btn) continue;
        const rig = planetRigs[p.id];
        _world.copy(rig.pivot.position);
        _world.y += p.visual.solarSystemRadius + 0.55;
        _proj.copy(_world).project(camera);

        const visible = _proj.z > -1 && _proj.z < 1 && camMode.type !== 'zoom-in';
        const sx = ((_proj.x + 1) * 0.5) * w;
        const sy = ((-_proj.y + 1) * 0.5) * h;

        btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        btn.style.opacity = visible ? '1' : '0';
        btn.style.pointerEvents = visible ? 'auto' : 'none';
      }
    };

    const stepFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Advance orbits when not paused and not zooming
      if (!isPausedRef.current && !reducedRef.current && camMode.type !== 'zoom-in') {
        const mult = speedRef.current;
        sunMesh.rotation.y += dt * 0.08;

        for (const p of PLANETS) {
          const rig = planetRigs[p.id];
          rig.angle += p.visual.orbitalSpeed * mult * dt * 0.65;
          rig.pivot.position.set(
            Math.cos(rig.angle) * p.visual.orbitRadius,
            0,
            Math.sin(rig.angle) * p.visual.orbitRadius
          );
          rig.spinMesh.rotation.y += dt * 0.45;
          if (rig.moonPivot) {
            rig.moonPivot.rotation.y += dt * 1.4 * mult;
          }
        }

        for (let i = 0; i < asteroidCount; i++) {
          const m = asteroidMeta[i];
          m.angle += m.speed * mult * dt * 0.5;
          _dummyObj.position.set(
            Math.cos(m.angle) * m.radius,
            m.yOffset,
            Math.sin(m.angle) * m.radius
          );
          _dummyObj.scale.setScalar(m.scale);
          _dummyObj.rotation.set(m.angle, m.yOffset, 0);
          _dummyObj.updateMatrix();
          asteroidBelt.setMatrixAt(i, _dummyObj.matrix);
        }
        asteroidBelt.instanceMatrix.needsUpdate = true;
      }

      // Handle camera presets or cinematic zoom into clicked planet
      if (camMode.type === 'reset') {
        camera.position.lerp(defaultCamPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(_camTargetDesired.set(0, 0, 0), 1 - Math.exp(-5 * dt));
        if (camera.position.distanceTo(defaultCamPos) < 0.15) {
          camera.position.copy(defaultCamPos);
          controls.target.set(0, 0, 0);
          camMode.type = 'free';
        }
      } else if (camMode.type === 'zoom-in' && camMode.targetPlanetId) {
        const rig = planetRigs[camMode.targetPlanetId];
        const targetCenter = rig.pivot.position;
        const r = rig.data.visual.solarSystemRadius;

        // Approach from slightly elevated sunlit angle
        _camPosDesired
          .copy(targetCenter)
          .add(_world.set(r * 1.8, r * 1.1, r * 2.2));

        const alpha = 1 - Math.exp(-4.6 * dt);
        controls.target.lerp(targetCenter, alpha);
        camera.position.lerp(_camPosDesired, alpha);
        camMode.zoomProgress = Math.min(1, camMode.zoomProgress + dt * 1.45);

        if (camMode.zoomProgress >= 1) {
          camMode.type = 'free';
          onSelectRef.current(camMode.targetPlanetId);
        }
      }

      controls.update();
      renderer.render(scene, camera);
      updatePlanetLabels();
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      stepFrame(performance.now());
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, []);

  const handleTriggerPlanet = (planetId: PlanetId) => {
    if (sceneCtlRef.current.triggerZoomTo && !webglUnavailable) {
      sceneCtlRef.current.triggerZoomTo(planetId);
    } else {
      onSelectPlanet(planetId);
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#04060C] select-none">
      {/* 3D WebGL Solar System Canvas */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={strings.solarSystemEyebrow}
      />

      {/* Fallback message if WebGL fails */}
      {webglUnavailable && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-md rounded-xl border border-slate-800 bg-[#0B101C] p-6 text-center">
            <p className="text-sm text-slate-200">{strings.heroSubtitle}</p>
            <p className="mt-2 text-xs text-slate-400">
              {strings.clickToExplore}
            </p>
          </div>
        </div>
      )}

      {/* 3D Projected Clickable Planet Labels */}
      {!webglUnavailable && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {PLANETS.map((planet) => (
            <button
              key={planet.id}
              ref={(el) => {
                labelRefs.current[planet.id] = el;
              }}
              type="button"
              onClick={() => handleTriggerPlanet(planet.id)}
              style={{ opacity: 0 }}
              className="absolute top-0 left-0 px-2 py-0.5 rounded text-[11px] font-medium text-slate-200/90 hover:text-sky-300 bg-[#04060C]/70 border border-slate-700/50 hover:border-sky-400/70 transition-colors whitespace-nowrap cursor-pointer"
            >
              {planet.name[lang]}
            </button>
          ))}
        </div>
      )}

      {/* Top Bar (3-zone contract, zero backdrop-blur over WebGL) */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8 py-3.5 border-b border-slate-800/80 bg-[#05070D]/95">
        <span className="font-[family-name:var(--font-display)] text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          {strings.brandTitle}
        </span>

        {/* Session Learning Progress (unboxed clean metadata) */}
        <div className="hidden md:flex items-center gap-4 text-xs text-slate-300 whitespace-nowrap">
          <span className="tabular-nums">
            {strings.exploredProgress}:{' '}
            <strong className="font-mono text-sky-400">
              {exploredPlanets.length}/8
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="tabular-nums">
            {strings.quizzesProgress}:{' '}
            <strong className="font-mono text-amber-400">
              {completedQuizzes.length}/8
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCompare}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-700 bg-[#0B101C] text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            <GitCompare className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>{strings.comparePlanets}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Toggle Arabic / English language"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            <Languages className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{strings.switchLanguageLabel}</span>
          </button>
        </div>
      </header>

      {/* Editorial Hero Title (unobtrusive corner overlay) */}
      {!zoomingPlanetId && (
        <div className="pointer-events-none absolute top-20 start-5 sm:start-8 z-10 max-w-md">
          <p className="text-xs font-mono uppercase tracking-wider text-sky-400 mb-1">
            {strings.solarSystemEyebrow}
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-white leading-tight [text-wrap:balance]">
            {strings.heroTitle}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-sm">
            {strings.heroSubtitle}
          </p>
        </div>
      )}

      {/* Hover Tooltip */}
      {hoveredPlanet && !zoomingPlanetId && (
        <div
          className="pointer-events-none fixed z-30 w-60 rounded-lg border border-slate-700 bg-[#0B101C]/95 p-3 shadow-2xl"
          style={{
            left: Math.min(Math.max(16, hoverCoords.x + 18), window.innerWidth - 256),
            top: Math.max(76, hoverCoords.y - 40),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-white">
              {hoveredPlanet.name[lang]}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {hoveredPlanet.planetType[lang]} · {hoveredPlanet.distanceText[lang]}
          </p>
          <p className="text-[11px] font-medium text-sky-300 mt-2">
            {strings.clickToExplore}
          </p>
        </div>
      )}

      {/* Bottom Interactive Dock: Orbit Controls + All 8 Planets */}
      {!zoomingPlanetId && (
        <div className="absolute bottom-4 inset-x-3 z-20 flex flex-col items-center gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 max-w-6xl w-full">
            {/* Orbit Playback & Camera Reset */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B101C]/95 p-1">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                    <span>{strings.resumeOrbits}</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                    <span>{strings.pauseOrbits}</span>
                  </>
                )}
              </button>

              <div className="h-4 w-px bg-slate-800" aria-hidden="true" />
              {[0.5, 1, 2.5].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeedMultiplier(rate)}
                  className={`px-2 py-1.5 rounded-md text-xs font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    speedMultiplier === rate
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {rate}x
                </button>
              ))}

              <div className="h-4 w-px bg-slate-800" aria-hidden="true" />
              <button
                type="button"
                onClick={() => sceneCtlRef.current.resetCamera?.()}
                title={strings.resetCamera}
                aria-label={strings.resetCamera}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{strings.resetCamera}</span>
              </button>
            </div>

            {/* All 8 Planets Quick Selector */}
            <nav
              aria-label={strings.clickToExplore}
              className="flex items-center gap-1 overflow-x-auto max-w-full rounded-lg border border-slate-800 bg-[#0B101C]/95 p-1"
            >
              {PLANETS.map((planet) => {
                const isExplored = exploredPlanets.includes(planet.id);
                const isQuizzed = completedQuizzes.includes(planet.id);

                return (
                  <button
                    key={planet.id}
                    type="button"
                    onClick={() => handleTriggerPlanet(planet.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: planet.visual.baseHex }}
                      aria-hidden="true"
                    />
                    <span>{planet.name[lang]}</span>
                    {(isExplored || isQuizzed) && (
                      <Check
                        className={`w-3 h-3 shrink-0 ${
                          isQuizzed ? 'text-amber-400' : 'text-sky-400'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
};
