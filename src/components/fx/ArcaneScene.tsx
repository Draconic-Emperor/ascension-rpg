import { useEffect, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";

export interface ArcaneSceneProps {
  /** Particle density multiplier. */
  density?: number;
  /** Show the slowly turning magic-circle ring of motes. */
  ring?: boolean;
  /** Render a single still frame (reduced motion). */
  still?: boolean;
  onUnsupported?: () => void;
}

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    // Slow upward drift with a gentle sway; wraps vertically on the GPU.
    p.y = mod(p.y + uTime * (0.08 + aSeed * 0.12) + 6.0, 12.0) - 6.0;
    p.x += sin(uTime * 0.3 + aSeed * 6.2831) * 0.25;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (8.0 / -mv.z);
    vColor = aColor;
    vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0));
  }
`;

const RING_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (8.0 / -mv.z);
    vColor = aColor;
    vAlpha = 0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * 1.4 + aSeed * 18.0));
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float glow = smoothstep(0.5, 0.0, d);
    glow *= glow;
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

const VIOLET = new Color("#8b5cf6");
const LILAC = new Color("#c4b5fd");
const CYAN = new Color("#22d3ee");

function makeMaterial(vertexShader: string, pixelRatio: number) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: FRAGMENT,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

function pickColor(r: number): Color {
  if (r < 0.55) return VIOLET;
  if (r < 0.8) return LILAC;
  return CYAN;
}

function motesGeometry(count: number): BufferGeometry {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    pos[i * 3] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 2] = -Math.random() * 8 - 1;
    const c = pickColor(Math.random());
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = 2 + Math.random() * 5;
    seed[i] = Math.random();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aColor", new BufferAttribute(col, 3));
  g.setAttribute("aSize", new BufferAttribute(size, 1));
  g.setAttribute("aSeed", new BufferAttribute(seed, 1));
  return g;
}

function ringGeometry(): BufferGeometry {
  const rings = [
    { r: 3.2, n: 140 },
    { r: 2.75, n: 110 },
    { r: 1.6, n: 64 },
  ];
  const total = rings.reduce((s, x) => s + x.n, 0) + 36 * 6;
  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const size = new Float32Array(total);
  const seed = new Float32Array(total);
  let k = 0;
  const push = (x: number, y: number, c: Color, s: number) => {
    pos.set([x, y, 0], k * 3);
    col.set([c.r, c.g, c.b], k * 3);
    size[k] = s;
    seed[k] = Math.random();
    k += 1;
  };
  rings.forEach(({ r, n }, ri) => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      push(Math.cos(a) * r, Math.sin(a) * r, ri === 1 ? CYAN : VIOLET, ri === 1 ? 2.2 : 2.8);
    }
  });
  // Hexagram: two triangles traced with motes.
  for (let t = 0; t < 2; t += 1) {
    for (let e = 0; e < 3; e += 1) {
      const a0 = (e / 3) * Math.PI * 2 + (t ? Math.PI / 2 : -Math.PI / 2);
      const a1 = ((e + 1) / 3) * Math.PI * 2 + (t ? Math.PI / 2 : -Math.PI / 2);
      for (let i = 0; i < 36; i += 1) {
        const f = i / 36;
        const x = Math.cos(a0) * 2.75 * (1 - f) + Math.cos(a1) * 2.75 * f;
        const y = Math.sin(a0) * 2.75 * (1 - f) + Math.sin(a1) * 2.75 * f;
        push(x, y, LILAC, 1.8);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aColor", new BufferAttribute(col, 3));
  g.setAttribute("aSize", new BufferAttribute(size, 1));
  g.setAttribute("aSeed", new BufferAttribute(seed, 1));
  return g;
}

/**
 * Lightweight WebGL backdrop: GPU-animated arcane motes plus an optional
 * magic-circle ring. All motion runs in shaders (no per-frame CPU buffer
 * updates); rendering pauses when the tab is hidden.
 */
export default function ArcaneScene({
  density = 1,
  ring = false,
  still = false,
  onUnsupported,
}: ArcaneSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
    } catch {
      onUnsupported?.();
      return;
    }

    const small = window.matchMedia("(max-width: 640px)").matches;
    const pixelRatio = Math.min(small ? 1.25 : 1.5, window.devicePixelRatio || 1);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);

    const scene = new Scene();
    const camera = new PerspectiveCamera(60, 1, 0.1, 50);
    camera.position.set(0, 0, 5);

    const moteCount = Math.round((small ? 260 : 650) * density);
    const motesMat = makeMaterial(VERTEX, pixelRatio);
    const motes = new Points(motesGeometry(moteCount), motesMat);
    scene.add(motes);

    let ringMat: ShaderMaterial | null = null;
    let ringPoints: Points | null = null;
    if (ring) {
      ringMat = makeMaterial(RING_VERTEX, pixelRatio);
      ringPoints = new Points(ringGeometry(), ringMat);
      ringPoints.position.set(0, small ? 0.9 : 0.6, -2.5);
      ringPoints.rotation.x = -1.05;
      scene.add(ringPoints);
    }

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const render = (t: number) => {
      const time = t / 1000;
      motesMat.uniforms.uTime.value = time;
      if (ringMat && ringPoints) {
        ringMat.uniforms.uTime.value = time;
        ringPoints.rotation.z = time * 0.06;
      }
      camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.04;
      camera.position.y += (-pointer.y * 0.25 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, -3);
      renderer.render(scene, camera);
    };

    let raf = 0;
    let running = false;
    const loop = (t: number) => {
      render(t);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || still) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    if (still) {
      render(12_000);
    } else {
      start();
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
    }
    window.addEventListener("resize", resize);

    return () => {
      stop();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      motes.geometry.dispose();
      motesMat.dispose();
      ringPoints?.geometry.dispose();
      ringMat?.dispose();
      renderer.dispose();
    };
  }, [density, ring, still, onUnsupported]);

  return <canvas ref={canvasRef} aria-hidden className="block size-full" />;
}
