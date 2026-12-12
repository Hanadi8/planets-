import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sparkles } from 'lucide-react';
import { latLonToVector3 } from '../three/geoMath';
import { createAtmosphereGlowMaterial, generatePlanetTextures } from '../three/planetTextures';
import { Language, PlanetData, PlanetFeature } from '../types/planet';
import { useReducedMotion } from '../utils/useReducedMotion';

interface PlanetExplorer3DProps {
  planet: PlanetData;
  lang: Language;
  selectedFeatureId: string | null;
  focusTriggerKey: number;
  venusRadarMode: boolean;
  hudVisible: boolean;
  onSelectFeature: (feature: PlanetFeature) => void;
}

const PLANET_RADIUS = 1.65;

const _worldPos = new THREE.Vector3();
const _surfaceNormal = new THREE.Vector3();
const _toCamera = new THREE.Vector3();
const _projected = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _currentDir = new THREE.Vector3();
const _targetDir = new THREE.Vector3();
const _slerpQuat = new THREE.Quaternion();
const _tempLight = new THREE.Vector3();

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

export const PlanetExplorer3D: React.FC<PlanetExplorer3DProps> = ({
  planet,
  lang,
  selectedFeatureId,
  focusTriggerKey,
  venusRadarMode,
  hudVisible,
  onSelectFeature,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const markerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reducedMotion = useReducedMotion();

  const [webglError, setWebglError] = useState<string | null>(null);
  const [isLoadingAssets, setIsLoadingAssets] = useState(true);

  const reducedRef = useRef(reducedMotion);
  const hudVisibleRef = useRef(hudVisible);
  const langRef = useRef(lang);
  const onSelectRef = useRef(onSelectFeature);

  const flyStateRef = useRef<{
    active: boolean;
    targetDir: THREE.Vector3;
    targetDistance: number;
  }>({
    active: false,
    targetDir: new THREE.Vector3(0.3, 0.2, 1).normalize(),
    targetDistance: 3.7,
  });

  const sceneObjectsRef = useRef<{
    planetMat?: THREE.MeshStandardMaterial;
    cloudMesh?: THREE.Mesh;
    renderer?: THREE.WebGLRenderer;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    requestRender?: () => void;
    texturesToDispose: THREE.Texture[];
  }>({
    texturesToDispose: [],
  });

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSelectRef.current = onSelectFeature;
  }, [onSelectFeature]);

  // Adjust camera view offset for RTL vs LTR panel placement
  useEffect(() => {
    hudVisibleRef.current = hudVisible;
    langRef.current = lang;
    const container = mountRef.current;
    const camera = sceneObjectsRef.current.camera;
    if (!container || !camera) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    if (hudVisible && w >= 1024) {
      const offsetX = lang === 'ar' ? -195 : 195;
      camera.setViewOffset(w, h, offsetX, 0, w, h);
    } else {
      camera.clearViewOffset();
    }
    sceneObjectsRef.current.requestRender?.();
  }, [hudVisible, lang]);

  // Smooth fly-to when a feature is selected or user clicks Center View
  useEffect(() => {
    const feature = planet.features.find((f) => f.id === selectedFeatureId);
    if (feature) {
      const dir = latLonToVector3(feature.lat, feature.lon, 1).normalize();
      flyStateRef.current = {
        active: true,
        targetDir: dir,
        targetDistance: planet.visual.hasRings ? 4.25 : 3.45,
      };
    } else if (focusTriggerKey > 0) {
      const first = planet.features[0];
      const dir = first
        ? latLonToVector3(first.lat, first.lon, 1).normalize()
        : new THREE.Vector3(0.2, 0.15, 1).normalize();
      flyStateRef.current = {
        active: true,
        targetDir: dir,
        targetDistance: planet.visual.hasRings ? 4.4 : 3.8,
      };
    }
    sceneObjectsRef.current.requestRender?.();
  }, [selectedFeatureId, focusTriggerKey, planet]);

  // Swap Venus radar vs cloud textures seamlessly
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (planet.id !== 'venus' || !objs.planetMat || !objs.renderer) return;

    const assets = generatePlanetTextures('venus', { venusRadar: venusRadarMode });
    const newColorTex = new THREE.CanvasTexture(assets.albedoCanvas);
    newColorTex.colorSpace = THREE.SRGBColorSpace;
    newColorTex.anisotropy = objs.renderer.capabilities.getMaxAnisotropy();

    const oldMap = objs.planetMat.map;
    objs.planetMat.map = newColorTex;

    const oldBump = objs.planetMat.bumpMap;
    if (assets.bumpCanvas) {
      const newBumpTex = new THREE.CanvasTexture(assets.bumpCanvas);
      objs.planetMat.bumpMap = newBumpTex;
      objs.planetMat.bumpScale = 0.04;
      objs.texturesToDispose.push(newBumpTex);
    } else {
      objs.planetMat.bumpMap = null;
      objs.planetMat.bumpScale = 0;
    }

    objs.planetMat.needsUpdate = true;
    objs.texturesToDispose.push(newColorTex);
    oldMap?.dispose();
    oldBump?.dispose();
    objs.requestRender?.();
  }, [planet.id, venusRadarMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setIsLoadingAssets(true);
    setWebglError(null);

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(
        langRef.current === 'ar'
          ? 'تعذّر تشغيل العرض ثلاثي الأبعاد في هذا المتصفح.'
          : 'WebGL 3D rendering is unavailable in this browser session.'
      );
      setIsLoadingAssets(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x05070d, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070d);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.25;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    if (hudVisibleRef.current && width >= 1024) {
      const offsetX = langRef.current === 'ar' ? -195 : 195;
      camera.setViewOffset(width, height, offsetX, 0, width, height);
    }

    const firstFeat = planet.features[0];
    const startDir = firstFeat
      ? latLonToVector3(firstFeat.lat, firstFeat.lon, 1).normalize()
      : new THREE.Vector3(0.2, 0.15, 1).normalize();
    const initialDist = planet.visual.hasRings ? 4.4 : 3.75;
    camera.position.copy(startDir).multiplyScalar(initialDist);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2.35;
    controls.maxDistance = 7.0;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.85;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.target.set(0, 0, 0);

    // Three-point space lighting
    const keyLight = new THREE.DirectionalLight(0xfff6e5, 2.75);
    keyLight.position.set(5, 3, 5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Starfield
    const starCount = 1100;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 28 + Math.random() * 40;
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      starPositions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      starPositions[i * 3 + 1] = r * Math.cos(theta);
      starPositions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.14,
      transparent: true,
      opacity: 0.75,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    const assets = generatePlanetTextures(planet.id, { venusRadar: venusRadarMode });
    const texturesToDispose: THREE.Texture[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [starGeo];
    const materialsToDispose: THREE.Material[] = [starMat];

    const albedoTex = new THREE.CanvasTexture(assets.albedoCanvas);
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    albedoTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texturesToDispose.push(albedoTex);

    let bumpTex: THREE.CanvasTexture | null = null;
    if (assets.bumpCanvas) {
      bumpTex = new THREE.CanvasTexture(assets.bumpCanvas);
      texturesToDispose.push(bumpTex);
    }

    const planetGroup = new THREE.Group();
    scene.add(planetGroup);

    const sphereGeo = new THREE.SphereGeometry(PLANET_RADIUS, 96, 64);
    geometriesToDispose.push(sphereGeo);

    const planetMat = new THREE.MeshStandardMaterial({
      map: albedoTex,
      bumpMap: bumpTex,
      bumpScale: bumpTex ? 0.042 : 0,
      roughness: planet.category === 'terrestrial' ? 0.84 : 0.72,
      metalness: 0.04,
    });
    materialsToDispose.push(planetMat);
    planetGroup.add(new THREE.Mesh(sphereGeo, planetMat));

    // Earth cloud layer
    let cloudMesh: THREE.Mesh | undefined;
    if (assets.cloudCanvas) {
      const cloudTex = new THREE.CanvasTexture(assets.cloudCanvas);
      cloudTex.colorSpace = THREE.SRGBColorSpace;
      texturesToDispose.push(cloudTex);

      const cloudGeo = new THREE.SphereGeometry(PLANET_RADIUS * 1.014, 72, 48);
      const cloudMat = new THREE.MeshStandardMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
        roughness: 0.9,
      });
      geometriesToDispose.push(cloudGeo);
      materialsToDispose.push(cloudMat);
      cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      planetGroup.add(cloudMesh);
    }

    // Atmosphere glow
    const atmoGeo = new THREE.SphereGeometry(PLANET_RADIUS * 1.055, 64, 48);
    const atmoMat = createAtmosphereGlowMaterial(
      planet.visual.atmosphereHex,
      planet.visual.atmosphereIntensity
    );
    geometriesToDispose.push(atmoGeo);
    materialsToDispose.push(atmoMat);
    planetGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Rings (Saturn & Uranus)
    if (planet.visual.hasRings && assets.ringCanvas) {
      const innerR = PLANET_RADIUS * (planet.visual.ringInnerRatio || 1.3);
      const outerR = PLANET_RADIUS * (planet.visual.ringOuterRatio || 2.25);
      const ringGeo = new THREE.RingGeometry(innerR, outerR, 128, 1);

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
        opacity: planet.id === 'saturn' ? 0.92 : 0.7,
        depthWrite: false,
        roughness: 0.78,
      });
      geometriesToDispose.push(ringGeo);
      materialsToDispose.push(ringMat);

      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      if (planet.id === 'uranus') ringMesh.rotation.z = 0.14;
      planetGroup.add(ringMesh);
    }

    // Small surface anchor beacons on 3D globe
    const pipGeo = new THREE.SphereGeometry(0.025, 16, 12);
    const pipMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    geometriesToDispose.push(pipGeo);
    materialsToDispose.push(pipMat);

    for (const feat of planet.features) {
      const pip = new THREE.Mesh(pipGeo, pipMat);
      pip.position.copy(latLonToVector3(feat.lat, feat.lon, PLANET_RADIUS + 0.015));
      planetGroup.add(pip);
    }

    const onControlStart = () => {
      flyStateRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(
        langRef.current === 'ar'
          ? 'تم مقاطعة سياق الرسوميات ثلاثية الأبعاد.'
          : '3D graphics context was interrupted.'
      );
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const updateMarkerProjections = () => {
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      for (let i = 0; i < planet.features.length; i++) {
        const btn = markerRefs.current[i];
        if (!btn) continue;
        const feat = planet.features[i];
        latLonToVector3(feat.lat, feat.lon, PLANET_RADIUS + 0.02, _worldPos);
        _surfaceNormal.copy(_worldPos).normalize();
        _toCamera.copy(camera.position).sub(_worldPos).normalize();

        const facing = _surfaceNormal.dot(_toCamera);
        _projected.copy(_worldPos).project(camera);

        const screenX = ((_projected.x + 1) * 0.5) * w;
        const screenY = ((-_projected.y + 1) * 0.5) * h;

        const visible = facing > 0.1 && _projected.z < 1;
        const opacity = visible ? Math.min(1, (facing - 0.1) * 3.8) : 0;

        btn.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        btn.style.opacity = opacity.toFixed(3);
        btn.style.pointerEvents = visible ? 'auto' : 'none';
      }
    };

    const stepFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (cloudMesh && !reducedRef.current) {
        cloudMesh.rotation.y += dt * 0.018;
      }

      keyLight.position
        .copy(camera.position)
        .normalize()
        .multiplyScalar(6)
        .add(_tempLight.set(2.2, 1.8, 1.2));

      if (flyStateRef.current.active) {
        if (reducedRef.current) {
          _desiredCamPos
            .copy(flyStateRef.current.targetDir)
            .multiplyScalar(flyStateRef.current.targetDistance);
          camera.position.copy(_desiredCamPos);
          flyStateRef.current.active = false;
        } else {
          const currentDist = camera.position.length();
          _currentDir.copy(camera.position).normalize();
          _targetDir.copy(flyStateRef.current.targetDir).normalize();

          const angle = _currentDir.angleTo(_targetDir);
          const nextDist = THREE.MathUtils.damp(
            currentDist,
            flyStateRef.current.targetDistance,
            5.2,
            dt
          );

          if (angle < 0.008 && Math.abs(nextDist - flyStateRef.current.targetDistance) < 0.015) {
            _desiredCamPos.copy(_targetDir).multiplyScalar(flyStateRef.current.targetDistance);
            camera.position.copy(_desiredCamPos);
            flyStateRef.current.active = false;
          } else {
            const alpha = 1 - Math.exp(-4.8 * dt);
            _slerpQuat.setFromUnitVectors(_currentDir, _targetDir);
            const stepQuat = new THREE.Quaternion().slerp(_slerpQuat, alpha);
            _currentDir.applyQuaternion(stepQuat).normalize();
            camera.position.copy(_currentDir).multiplyScalar(nextDist);
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
      updateMarkerProjections();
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

    sceneObjectsRef.current = {
      planetMat,
      cloudMesh,
      renderer,
      camera,
      controls,
      requestRender: () => stepFrame(performance.now()),
      texturesToDispose,
    };

    setIsLoadingAssets(false);
    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      if (hudVisibleRef.current && w >= 1024) {
        const offsetX = langRef.current === 'ar' ? -195 : 195;
        camera.setViewOffset(w, h, offsetX, 0, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      sceneObjectsRef.current.texturesToDispose.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, [planet.id]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#05070D]">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={planet.name[lang]}
      />

      {isLoadingAssets && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#05070D]">
          <p className="font-mono text-xs uppercase tracking-widest text-sky-400">
            {planet.name[lang]}
          </p>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#05070D] p-6">
          <div className="max-w-md rounded-xl border border-slate-800 bg-[#0B101C] p-6 text-center">
            <p className="text-sm font-medium text-amber-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* 3D Clickable Scientific Feature Hotspots */}
      {!webglError && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {planet.features.map((feature, idx) => {
            const isSelected = feature.id === selectedFeatureId;

            return (
              <button
                key={feature.id}
                ref={(el) => {
                  markerRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => onSelectRef.current(feature)}
                aria-label={feature.name[lang]}
                style={{ opacity: 0 }}
                className={`absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 min-h-[38px] border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  isSelected
                    ? 'bg-sky-400 text-slate-950 border-sky-200 shadow-lg'
                    : 'bg-[#0B101C]/92 text-slate-100 border-slate-600/80 hover:border-sky-400'
                }`}
              >
                <Sparkles
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-slate-950' : 'text-sky-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold whitespace-nowrap max-w-[160px] truncate">
                  {feature.name[lang]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
