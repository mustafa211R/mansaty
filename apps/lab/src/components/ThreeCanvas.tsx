import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  mountEl: HTMLDivElement;
}

export interface ThreeSceneController {
  onFrame?: (dt: number, elapsed: number) => void;
  onResize?: (w: number, h: number) => void;
  onPointerTap?: (ndcX: number, ndcY: number, event: PointerEvent) => void;
  dispose?: () => void;
}

export interface ThreeCanvasProps {
  className?: string;
  cameraPos?: [number, number, number];
  cameraTarget?: [number, number, number];
  fov?: number;
  backgroundHex?: number;
  fogDensity?: number;
  autoRotate?: boolean;
  onSetup: (ctx: ThreeSceneContext) => ThreeSceneController | void;
  setupDeps?: React.DependencyList;
}

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererName = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName)) {
        return true;
      }
    }
    const vendor = String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software/i.test(vendor);
  } catch {
    return false;
  }
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  className = '',
  cameraPos = [12, 10, 14],
  cameraTarget = [0, 0, 0],
  fov = 46,
  backgroundHex = 0x0b1220,
  fogDensity = 0.012,
  autoRotate = false,
  onSetup,
  setupDeps = [],
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate && !controlsRef.current.enableDamping ? false : autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const probeCanvas = document.createElement('canvas');
    const probeGl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    const isSoftwareGl = detectSoftwareWebGL(probeGl);

    const w0 = Math.max(el.clientWidth || 640, 320);
    const h0 = Math.max(el.clientHeight || 420, 240);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';

    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundHex);
    if (fogDensity > 0) {
      scene.fog = new THREE.FogExp2(backgroundHex, fogDensity);
    }

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(12, 18, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
    }
    scene.add(keyLight);

    const camera = new THREE.PerspectiveCamera(fov, w0 / h0, 0.1, 300);
    camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(cameraTarget[0], cameraTarget[1], cameraTarget[2]);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = isSoftwareGl ? false : autoRotate;
    controls.autoRotateSpeed = 0.8;
    controls.maxDistance = 120;
    controls.minDistance = 2.2;
    controls.update();
    controlsRef.current = controls;

    const ctrl = onSetup({
      scene,
      camera,
      renderer,
      controls,
      isSoftwareGl,
      mountEl: el,
    });

    const handleResize = () => {
      if (!el) return;
      const w = Math.max(el.clientWidth, 100);
      const h = Math.max(el.clientHeight, 100);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      ctrl?.onResize?.(w, h);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(el);

    let downX = 0;
    let downY = 0;
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (!ctrl?.onPointerTap) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ctrl.onPointerTap(ndcX, ndcY, e);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      controls.update();
      ctrl?.onFrame?.(dt, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const gl = renderer.getContext();
        gl.finish();
        timerId = window.setTimeout(() => {
          if (!disposed) tick(performance.now());
        }, 28);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      timerId = window.setTimeout(() => tick(performance.now()), 16);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      ctrl?.dispose?.();
      controls.dispose();
      controlsRef.current = null;
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      el.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backgroundHex, fogDensity, fov, ...setupDeps]);

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-white text-sm font-bold">
          تمت استعادة سياق الرسوميات ثلاثية الأبعاد...
        </div>
      )}
    </div>
  );
};
