import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Play, X } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

interface ExperimentItem {
  id: string;
  num: string;
  label: string;
  title: string;
  description: string;
  imageUrl: string;
  fallbackHue: number;
  trackId: string;
}

const BASE_PNG =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_';

function makeProxyUrl(id: string): string {
  const pngUrl = `${BASE_PNG}${id}.png`;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(pngUrl)}&w=800&q=85`;
}

const CROSS_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_115952_fb332608-6f05-451c-9416-bbba87baffce.mp4';

const EXPERIMENTS: ExperimentItem[] = [
  {
    id: '115951_dfbb63e2-69b4-466d-9ad7-f4f7de9cd24c',
    num: '01',
    label: 'GLT PRFL',
    title: 'Glitch Profile // Signal Shear',
    description:
      'Procedural scanline displacement and chromatic phase-lock study exploring high-frequency portrait fragmentation.',
    imageUrl: makeProxyUrl('115951_dfbb63e2-69b4-466d-9ad7-f4f7de9cd24c'),
    fallbackHue: 195,
    trackId: 'neon-tide',
  },
  {
    id: '115952_fa09b8fe-2f53-4d81-9284-5d78071532bd',
    num: '02',
    label: 'NBL BLB',
    title: 'Nebula Blob // Ferrofluid',
    description:
      'Raymarched metaball surface tension driven by multi-octave curl noise and iridescent Fresnel reflections.',
    imageUrl: makeProxyUrl('115952_fa09b8fe-2f53-4d81-9284-5d78071532bd'),
    fallbackHue: 280,
    trackId: 'solaris-drift',
  },
  {
    id: '115951_23ecfa34-c7f3-4075-8dcb-d8e0e502fcba',
    num: '03',
    label: 'DTH FRM',
    title: 'Dither Frame // Ordered Matrix',
    description:
      'Bayer 8×8 luminance quantization applied to volumetric light fields for crisp monochrome-to-neon transitions.',
    imageUrl: makeProxyUrl('115951_23ecfa34-c7f3-4075-8dcb-d8e0e502fcba'),
    fallbackHue: 160,
    trackId: 'velvet-static',
  },
  {
    id: '115844_f4f7427a-8b16-4e63-aa5c-b27873498709',
    num: '04',
    label: 'PXL GLPH',
    title: 'Pixel Glyph // Raster Matrix',
    description:
      'Generative typographic glyphs decomposed into sub-pixel RGB cells reacting to spatial velocity.',
    imageUrl: makeProxyUrl('115844_f4f7427a-8b16-4e63-aa5c-b27873498709'),
    fallbackHue: 35,
    trackId: 'citrine-rush',
  },
  {
    id: '115845_9e7421de-5902-47f8-81a3-d02392c56fb0',
    num: '05',
    label: 'CHR KNOT',
    title: 'Chromatic Knot // Torus Field',
    description:
      'Twisted (p,q) torus knot geometry refracting spectral caustics through an anisotropic dispersion shader.',
    imageUrl: makeProxyUrl('115845_9e7421de-5902-47f8-81a3-d02392c56fb0'),
    fallbackHue: 325,
    trackId: 'glass-horizon',
  },
  {
    id: '115844_481db69e-e141-4bb7-869c-4d56cd1a609a',
    num: '06',
    label: 'TYP ARC',
    title: 'Type Arc // Kinetic Baseline',
    description:
      'Cylindrical projection mapping of brutalist monospace letterforms across an infinite orbital horizon.',
    imageUrl: makeProxyUrl('115844_481db69e-e141-4bb7-869c-4d56cd1a609a'),
    fallbackHue: 215,
    trackId: 'kinetic-pulse',
  },
  {
    id: '115845_d2d9b7b9-4f9b-417d-92f4-3cac1fc68881',
    num: '07',
    label: 'MSC CUBE',
    title: 'Mosaic Cube // Voxel Lattice',
    description:
      'Instanced glassmorphic voxel array oscillating in harmonic waves with per-face specular dispersion.',
    imageUrl: makeProxyUrl('115845_d2d9b7b9-4f9b-417d-92f4-3cac1fc68881'),
    fallbackHue: 145,
    trackId: 'sunlit-canopy',
  },
  {
    id: '115844_68bb6bd9-4c0b-4fa9-b6ae-e521d48fabeb',
    num: '08',
    label: 'MLT SPHR',
    title: 'Melt Sphere // Thermal Drift',
    description:
      'Simplex-noise vertex displacement simulating molten chrome spheres cooling into crystalline facets.',
    imageUrl: makeProxyUrl('115844_68bb6bd9-4c0b-4fa9-b6ae-e521d48fabeb'),
    fallbackHue: 260,
    trackId: 'midnight-orbit',
  },
  {
    id: '115844_e3917370-94ca-4fde-b231-938c6630c739',
    num: '09',
    label: 'HLO SILK',
    title: 'Holo Silk // Cloth Interference',
    description:
      'Thin-film interference shader draped over a real-time Verlet cloth simulation with wind turbulence.',
    imageUrl: makeProxyUrl('115844_e3917370-94ca-4fde-b231-938c6630c739'),
    fallbackHue: 300,
    trackId: 'attinchey',
  },
  {
    id: '115845_bc9dcc9e-09cd-4e45-9072-8d19420c45ac',
    num: '10',
    label: 'HEX 7F',
    title: 'Hex 7F // Memory Artifact',
    description:
      'Raw hexadecimal buffer visualization rendered as luminous micro-grids and procedural CRT phosphor bloom.',
    imageUrl: makeProxyUrl('115845_bc9dcc9e-09cd-4e45-9072-8d19420c45ac'),
    fallbackHue: 180,
    trackId: 'neon-tide',
  },
];

type PaletteId = 'BLACK' | 'RED' | 'GREEN' | 'YELLOW' | 'BLUE';

const PALETTES: Record<PaletteId, { hex: string; swatch: string }> = {
  BLACK: { hex: '#0f0e14', swatch: '#0f0e14' },
  RED: { hex: '#1c0a10', swatch: '#7f1d1d' },
  GREEN: { hex: '#081812', swatch: '#14532d' },
  YELLOW: { hex: '#1a1608', swatch: '#713f12' },
  BLUE: { hex: '#091124', swatch: '#1e3a8a' },
};

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*+';

const CARD_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CARD_FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D uMap;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uReveal;
  uniform float uSeed;
  uniform float uHover;
  uniform float uDim;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 px = (vUv - 0.5) * uSize;
    float d = sdRoundedBox(px, uSize * 0.5, uRadius);
    float alpha = 1.0 - smoothstep(-1.2, 1.2, d);
    if (alpha <= 0.002) discard;

    // Subtle hover zoom on texture coordinates
    vec2 texUv = (vUv - 0.5) / (1.0 + uHover * 0.06) + 0.5;
    vec3 texColor = texture2D(uMap, texUv).rgb;

    // Randomized 5x7 dark-block image reveal
    vec2 grid = vec2(5.0, 7.0);
    vec2 cell = floor(vUv * grid);
    float rnd = hash21(cell + uSeed * 13.37);
    float threshold = clamp(uReveal * 1.28 - rnd * 0.28, 0.0, 1.0);
    float blockVisible = smoothstep(0.15, 0.85, threshold);

    vec3 darkBlock = vec3(0.055, 0.05, 0.078);
    vec3 finalCol = mix(darkBlock, texColor, blockVisible);

    // Subtle crisp inner rim on hover
    float rim = smoothstep(-3.0, -0.5, d) * (0.08 + 0.18 * uHover);
    finalCol += vec3(0.75, 0.85, 1.0) * rim;
    finalCol *= uDim;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const POST_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const POST_FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D uScene;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec3 uBgColor;
  varying vec2 vUv;

  float sdRoundedRect(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 res = uResolution;
    vec2 p = (vUv - 0.5) * res;
    vec2 halfSize = res * 0.5 - vec2(14.0);
    float radius = min(res.x, res.y) * 0.045;

    // SDF distance for rounded glass-lens rim
    float d = sdRoundedRect(p, halfSize, radius);

    // Numerical gradient for lens rim normal & tangent
    float eps = 2.0;
    vec2 grad = vec2(
      sdRoundedRect(p + vec2(eps, 0.0), halfSize, radius) - sdRoundedRect(p - vec2(eps, 0.0), halfSize, radius),
      sdRoundedRect(p + vec2(0.0, eps), halfSize, radius) - sdRoundedRect(p - vec2(0.0, eps), halfSize, radius)
    );
    vec2 nrm = normalize(grad + vec2(1e-5));
    vec2 tanDir = vec2(-nrm.y, nrm.x);

    // Glass rim band: strongest near the outer bezel
    float rimWidth = min(res.x, res.y) * 0.075;
    float rimMask = smoothstep(-rimWidth, 8.0, d);
    float innerEdge = smoothstep(-rimWidth * 1.15, -4.0, d);

    // SDF-based refraction offset
    float refractStrength = (0.016 * rimMask + 0.004 * innerEdge);
    vec2 baseOffset = -nrm * refractStrength;

    // RGB chromatic dispersion + 5 tangent sampling taps
    vec3 accum = vec3(0.0);
    float weights[5];
    weights[0] = 0.12;
    weights[1] = 0.22;
    weights[2] = 0.32;
    weights[3] = 0.22;
    weights[4] = 0.12;

    float tapSpread = (0.0022 + 0.0085 * rimMask);
    vec2 dispR = baseOffset * 1.38;
    vec2 dispG = baseOffset * 1.00;
    vec2 dispB = baseOffset * 0.62;

    for (int i = 0; i < 5; i++) {
      float fi = float(i) - 2.0;
      vec2 tOff = tanDir * fi * tapSpread;
      float r = texture2D(uScene, clamp(vUv + dispR + tOff, 0.001, 0.999)).r;
      float g = texture2D(uScene, clamp(vUv + dispG + tOff, 0.001, 0.999)).g;
      float b = texture2D(uScene, clamp(vUv + dispB + tOff, 0.001, 0.999)).b;
      accum += vec3(r, g, b) * weights[i];
    }

    // Centre background illumination
    float centerDist = length((vUv - 0.5) * vec2(res.x / max(res.y, 1.0), 1.0));
    float centerGlow = exp(-centerDist * centerDist * 2.2) * 0.085;
    accum += (uBgColor * 1.4 + vec3(0.06, 0.07, 0.12)) * centerGlow;

    // Three independently moving R, G, B edge-light fields
    vec2 normP = (vUv - 0.5) * 2.0;
    vec2 posR = vec2(cos(uTime * 0.43), sin(uTime * 0.31)) * 0.96;
    vec2 posG = vec2(cos(uTime * 0.29 + 2.1), sin(uTime * 0.47 + 1.3)) * 0.96;
    vec2 posB = vec2(cos(uTime * 0.37 + 4.2), sin(uTime * 0.25 + 3.7)) * 0.96;

    float fieldR = exp(-dot(normP - posR, normP - posR) * 2.6);
    float fieldG = exp(-dot(normP - posG, normP - posG) * 2.6);
    float fieldB = exp(-dot(normP - posB, normP - posB) * 2.6);

    // Blend into mint, cyan, blue, lavender, and pink
    vec3 mint     = vec3(0.38, 0.98, 0.78);
    vec3 cyan     = vec3(0.22, 0.88, 0.98);
    vec3 blue     = vec3(0.32, 0.52, 1.00);
    vec3 lavender = vec3(0.72, 0.54, 0.98);
    vec3 pink     = vec3(0.98, 0.42, 0.76);

    vec3 spectrumA = mix(mint, cyan, 0.5 + 0.5 * sin(uTime * 0.4 + normP.x));
    vec3 spectrumB = mix(blue, lavender, 0.5 + 0.5 * cos(uTime * 0.35 + normP.y));
    vec3 edgePalette =
      fieldR * mix(pink, lavender, 0.45) +
      fieldG * spectrumA +
      fieldB * spectrumB;

    float bezelHighlight = smoothstep(-rimWidth * 0.85, 2.0, d) * (1.0 - smoothstep(4.0, 14.0, d));
    float outerRimGlow = exp(-abs(d) * 0.085);

    accum += edgePalette * (bezelHighlight * 0.55 + outerRimGlow * 0.28);

    // Subtle film grain
    float grain = (hash(vUv * res + fract(uTime * 17.3) * 100.0) - 0.5) * 0.032;
    accum += grain;

    gl_FragColor = vec4(clamp(accum, 0.0, 1.0), 1.0);
  }
`;

function createFallbackTexture(exp: ExperimentItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 680);
    grad.addColorStop(0, `hsl(${exp.fallbackHue}, 75%, 22%)`);
    grad.addColorStop(0.5, `hsl(${(exp.fallbackHue + 45) % 360}, 85%, 42%)`);
    grad.addColorStop(1, '#0f0e14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 680);

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(256, 340, 48 + i * 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(exp.label, 36, 610);
    ctx.font = '18px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(`EXP // ${exp.num}`, 36, 642);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

interface CardInstance {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  expIndex: number;
  copyIndex: number;
  globalIndex: number;
  revealStart: number;
  revealValue: number;
  hoverValue: number;
  screenX: number;
  screenY: number;
  screenW: number;
  screenH: number;
  tiltDeg: number;
}

export function LabGalleryScreen() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const indexTextRef = useRef<HTMLSpanElement | null>(null);

  const [isGridMode, setIsGridMode] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [palette, setPalette] = useState<PaletteId>('BLACK');
  const [selectedExp, setSelectedExp] = useState<ExperimentItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isGridRef = useRef(false);
  const sfxRef = useRef(true);
  const paletteRef = useRef<PaletteId>('BLACK');
  const selectedExpRef = useRef<ExperimentItem | null>(null);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const tracks = usePlayerStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);

  useEffect(() => {
    isGridRef.current = isGridMode;
  }, [isGridMode]);

  useEffect(() => {
    sfxRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  useEffect(() => {
    selectedExpRef.current = selectedExp;
  }, [selectedExp]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  const playBlip = useCallback((freq = 540, duration = 0.055, gainVal = 0.045) => {
    if (!sfxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, ctx.currentTime + duration);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore WebAudio restrictions if user hasn't interacted yet
    }
  }, []);

  // Escape key closes detail overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedExpRef.current) {
        setSelectedExp(null);
        playBlip(340, 0.06);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playBlip]);

  // Core Three.js WebGL Gallery + Glass Post-Processing
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const getSize = () => ({
      width: Math.max(container.clientWidth, 320),
      height: Math.max(container.clientHeight, 320),
    });

    const { width: initW, height: initH } = getSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const renderTarget = new THREE.WebGLRenderTarget(
      Math.floor(initW * dpr),
      Math.floor(initH * dpr),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
      }
    );

    const scene = new THREE.Scene();
    const bgColorCurrent = new THREE.Color(PALETTES.BLACK.hex);
    const bgColorTarget = new THREE.Color(PALETTES.BLACK.hex);
    scene.background = bgColorCurrent;

    const camera = new THREE.OrthographicCamera(
      -initW / 2,
      initW / 2,
      initH / 2,
      -initH / 2,
      -1000,
      1000
    );
    camera.position.z = 10;

    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postUniforms = {
      uScene: { value: renderTarget.texture },
      uResolution: { value: new THREE.Vector2(initW * dpr, initH * dpr) },
      uTime: { value: 0 },
      uBgColor: { value: bgColorCurrent.clone() },
    };
    const postMaterial = new THREE.ShaderMaterial({
      uniforms: postUniforms,
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: POST_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });
    const postGeometry = new THREE.PlaneGeometry(2, 2);
    const postQuad = new THREE.Mesh(postGeometry, postMaterial);
    postScene.add(postQuad);

    // Load 10 textures (with procedural fallback if blocked/offline)
    const textures: THREE.Texture[] = EXPERIMENTS.map((exp) => createFallbackTexture(exp));
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    EXPERIMENTS.forEach((exp, idx) => {
      loader.load(
        exp.imageUrl,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.minFilter = THREE.LinearFilter;
          loadedTex.magFilter = THREE.LinearFilter;
          const old = textures[idx];
          textures[idx] = loadedTex;
          cards.forEach((c) => {
            if (c.expIndex === idx) {
              c.material.uniforms.uMap.value = loadedTex;
            }
          });
          old.dispose();
        },
        undefined,
        () => {
          // Keep procedural fallback silently on network/CORS error
        }
      );
    });

    // Build 30 card meshes (10 cards duplicated 3 times)
    const cardGeometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    const cards: CardInstance[] = [];
    const totalCount = EXPERIMENTS.length * 3;

    for (let i = 0; i < totalCount; i++) {
      const expIndex = i % EXPERIMENTS.length;
      const copyIndex = Math.floor(i / EXPERIMENTS.length);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: textures[expIndex] },
          uSize: { value: new THREE.Vector2(200, 280) },
          uRadius: { value: 14 },
          uReveal: { value: 0 },
          uSeed: { value: (i * 1.73 + 0.41) % 17.0 },
          uHover: { value: 0 },
          uDim: { value: 1 },
        },
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
      });
      const mesh = new THREE.Mesh(cardGeometry, material);
      scene.add(mesh);

      cards.push({
        mesh,
        material,
        expIndex,
        copyIndex,
        globalIndex: i,
        revealStart: 0.12 + (i % 10) * 0.075,
        revealValue: 0,
        hoverValue: 0,
        screenX: 0,
        screenY: 0,
        screenW: 0,
        screenH: 0,
        tiltDeg: 0,
      });
    }

    // Pointer & interaction state
    let pointerX = -9999;
    let pointerY = -9999;
    let hoveredGlobalIndex = -1;
    let isDragging = false;
    let dragStartX = 0;
    let dragLastX = 0;
    let dragDistance = 0;
    let gridMix = isGridRef.current ? 1 : 0;
    let lastCenteredIdx = 0;
    let scrambleAmount = 0;

    const getCardMetrics = (w: number, h: number) => {
      const isMobile = w < 760;
      const cardW = isMobile ? Math.min(w * 0.44, 195) : w * 0.174;
      const pitch = isMobile ? cardW * 1.07 : w * 0.1786;
      const baseH = cardW * 1.36;
      const smileDepth = isMobile ? h * 0.055 : h * 0.085;
      return { isMobile, cardW, pitch, baseH, smileDepth };
    };

    const onResize = () => {
      if (disposed) return;
      const { width: w, height: h } = getSize();
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      renderTarget.setSize(Math.floor(w * nextDpr), Math.floor(h * nextDpr));
      postUniforms.uResolution.value.set(w * nextDpr, h * nextDpr);

      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const onWheel = (e: WheelEvent) => {
      if (selectedExpRef.current || isGridRef.current) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      scrollTargetRef.current += delta * 0.0028;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (selectedExpRef.current) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragLastX = e.clientX;
      dragDistance = 0;
      const rect = container.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;

      if (isDragging && !isGridRef.current && !selectedExpRef.current) {
        const dx = e.clientX - dragLastX;
        dragLastX = e.clientX;
        dragDistance += Math.abs(dx);
        const { pitch } = getCardMetrics(rect.width, rect.height);
        scrollTargetRef.current -= (dx / Math.max(pitch, 1)) * 1.15;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      const moved = Math.abs(e.clientX - dragStartX) + dragDistance;
      if (moved < 8 && !selectedExpRef.current) {
        // Hit-test cards using CPU-projected coordinates (reverse draw order)
        const rect = container.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;

        for (let i = cards.length - 1; i >= 0; i--) {
          const c = cards[i];
          if (isGridRef.current && c.copyIndex !== 1) continue;
          const halfW = c.screenW * 0.5;
          const halfH = c.screenH * 0.5;
          if (
            cx >= c.screenX - halfW &&
            cx <= c.screenX + halfW &&
            cy >= c.screenY - halfH &&
            cy <= c.screenY + halfH
          ) {
            playBlip(680, 0.075, 0.055);
            setSelectedExp(EXPERIMENTS[c.expIndex]);
            break;
          }
        }
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      pointerX = -9999;
      pointerY = -9999;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedExpRef.current) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollTargetRef.current += 1;
        playBlip(480, 0.04);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollTargetRef.current -= 1;
        playBlip(420, 0.04);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('wheel', onWheel, { passive: false });
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onKeyDown);

    let startTime = performance.now();
    let prevTime = startTime;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const elapsed = (now - startTime) * 0.001;
      const dt = Math.min((now - prevTime) * 0.001, 0.05);
      prevTime = now;

      const { width: w, height: h } = getSize();
      const { isMobile, cardW, pitch, baseH, smileDepth } = getCardMetrics(w, h);

      // Smooth background palette interpolation
      bgColorTarget.set(PALETTES[paletteRef.current].hex);
      bgColorCurrent.lerp(bgColorTarget, 1 - Math.exp(-dt * 5.0));
      postUniforms.uBgColor.value.copy(bgColorCurrent);
      postUniforms.uTime.value = elapsed;

      // Eased inertia scroll (no auto-movement or snapping)
      const prevScroll = scrollCurrentRef.current;
      scrollCurrentRef.current += (scrollTargetRef.current - scrollCurrentRef.current) * (1 - Math.exp(-dt * 8.5));
      const vel = Math.abs(scrollCurrentRef.current - prevScroll) / Math.max(dt, 0.001);
      scrollVelRef.current = vel;

      // Smooth LIST/GRID morph
      const targetGrid = isGridRef.current ? 1 : 0;
      gridMix += (targetGrid - gridMix) * (1 - Math.exp(-dt * 7.5));

      const totalCards = EXPERIMENTS.length;
      const totalSpan = totalCards * pitch;

      // Hit test hover
      let nextHoverIdx = -1;
      if (!selectedExpRef.current && pointerX > 0 && pointerY > 0) {
        for (let i = cards.length - 1; i >= 0; i--) {
          const c = cards[i];
          if (isGridRef.current && c.copyIndex !== 1) continue;
          if (
            pointerX >= c.screenX - c.screenW * 0.5 &&
            pointerX <= c.screenX + c.screenW * 0.5 &&
            pointerY >= c.screenY - c.screenH * 0.5 &&
            pointerY <= c.screenY + c.screenH * 0.5
          ) {
            nextHoverIdx = c.globalIndex;
            break;
          }
        }
      }
      if (nextHoverIdx !== hoveredGlobalIndex) {
        hoveredGlobalIndex = nextHoverIdx;
        if (hoveredGlobalIndex !== -1) {
          playBlip(610, 0.035, 0.025);
        }
      }
      domEl.style.cursor = hoveredGlobalIndex !== -1 ? 'pointer' : isDragging ? 'grabbing' : 'grab';

      let closestCenterDist = Infinity;
      let centeredExpIdx = lastCenteredIdx;

      // Update each of the 30 cards
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const isHovered = hoveredGlobalIndex === c.globalIndex ? 1 : 0;
        c.hoverValue += (isHovered - c.hoverValue) * (1 - Math.exp(-dt * 10.0));

        // Randomized 5x7 reveal progress
        if (elapsed > c.revealStart) {
          c.revealValue = Math.min(1, c.revealValue + dt * 1.45);
        }

        // Gallery strip coordinates (wrapped across 3 copies = 30 meshes)
        const basePos = c.globalIndex - scrollCurrentRef.current - 10;
        const halfSpanCards = totalCards * 1.5;
        let wrappedIndex = ((basePos % (totalCards * 3)) + totalCards * 3) % (totalCards * 3);
        if (wrappedIndex > halfSpanCards) wrappedIndex -= totalCards * 3;

        const stripX = wrappedIndex * pitch;
        const normX = Math.min(Math.abs(stripX) / Math.max(w * 0.55, 1), 1.35);

        // Smile-shaped curve: centre cards tallest, outer cards progressively shorter
        const heightCurve = Math.max(0.56, 1.0 - Math.pow(normX, 1.8) * 0.38);
        const smileY = -smileDepth * (1.0 - normX * normX * 1.18) + (isMobile ? 16 : 8);
        const tiltRad = (stripX / Math.max(w, 1)) * (isMobile ? 0.14 : 0.22);

        if (Math.abs(stripX) < closestCenterDist) {
          closestCenterDist = Math.abs(stripX);
          centeredExpIdx = c.expIndex;
        }

        // 5x2 Grid coordinates (only middle copyIndex === 1 visible in grid)
        const col = c.expIndex % 5;
        const row = Math.floor(c.expIndex / 5);
        const gridCols = isMobile ? 2 : 5;
        const gridRows = isMobile ? 5 : 2;
        const gCol = isMobile ? c.expIndex % 2 : col;
        const gRow = isMobile ? Math.floor(c.expIndex / 2) : row;

        const gridMaxW = w * 0.82;
        const gridMaxH = h * (isMobile ? 0.62 : 0.58);
        const cellW = gridMaxW / gridCols;
        const cellH = gridMaxH / gridRows;
        const gCardW = Math.min(cellW * 0.78, isMobile ? 140 : 170);
        const gCardH = Math.min(cellH * 0.78, gCardW * 1.25);

        const gridX = (gCol - (gridCols - 1) * 0.5) * cellW;
        const gridY = ((gridRows - 1) * 0.5 - gRow) * cellH + 10;

        // Morph between strip & grid
        const hoverScale = 1.0 + c.hoverValue * 0.5; // 1.5x hover scale
        const stripW = cardW * hoverScale;
        const stripH = baseH * heightCurve * hoverScale;

        const finalX = THREE.MathUtils.lerp(stripX, gridX, gridMix);
        const finalY = THREE.MathUtils.lerp(smileY, gridY, gridMix);
        const finalW = THREE.MathUtils.lerp(stripW, gCardW * (1 + c.hoverValue * 0.25), gridMix);
        const finalH = THREE.MathUtils.lerp(stripH, gCardH * (1 + c.hoverValue * 0.25), gridMix);
        const finalTilt = THREE.MathUtils.lerp(tiltRad, 0, gridMix);

        // Hide extra copies smoothly when morphed into 5x2 grid
        const dim = c.copyIndex === 1 ? 1.0 : 1.0 - gridMix;

        c.mesh.position.set(finalX, finalY, c.hoverValue * 20);
        c.mesh.scale.set(finalW, finalH, 1);
        c.mesh.rotation.z = finalTilt;
        c.mesh.visible = dim > 0.02;

        c.material.uniforms.uSize.value.set(finalW, finalH);
        c.material.uniforms.uRadius.value = Math.min(finalW, finalH) * 0.075;
        c.material.uniforms.uReveal.value = c.revealValue;
        c.material.uniforms.uHover.value = c.hoverValue;
        c.material.uniforms.uDim.value = dim;

        // Accurate CPU screen projection for labels & click detection
        c.screenX = w * 0.5 + finalX;
        c.screenY = h * 0.5 - finalY;
        c.screenW = finalW;
        c.screenH = finalH;
        c.tiltDeg = THREE.MathUtils.radToDeg(-finalTilt);

        // Update DOM label above card
        const labelEl = labelRefs.current[i];
        if (labelEl) {
          const inView =
            c.mesh.visible &&
            c.screenX + c.screenW * 0.5 > -60 &&
            c.screenX - c.screenW * 0.5 < w + 60;
          if (!inView) {
            labelEl.style.opacity = '0';
          } else {
            const labelY = c.screenY - c.screenH * 0.5 - (isMobile ? 16 : 22);
            labelEl.style.opacity = String(Math.max(0, Math.min(1, dim * c.revealValue)));
            labelEl.style.transform = `translate3d(${c.screenX}px, ${labelY}px, 0) translate(-50%, -100%) rotate(${c.tiltDeg}deg)`;
          }
        }
      }

      // Scramble title while scrolling; settle on centred card's label
      if (centeredExpIdx !== lastCenteredIdx) {
        lastCenteredIdx = centeredExpIdx;
        scrambleAmount = 1.0;
      } else if (vel > 0.35) {
        scrambleAmount = Math.min(1.0, scrambleAmount + dt * 4.0);
      } else {
        scrambleAmount = Math.max(0, scrambleAmount - dt * 2.8);
      }

      const activeExp = EXPERIMENTS[centeredExpIdx] ?? EXPERIMENTS[0];
      if (titleRef.current) {
        if (scrambleAmount > 0.08) {
          const target = activeExp.label;
          let scrambled = '';
          for (let k = 0; k < target.length; k++) {
            if (target[k] === ' ') {
              scrambled += ' ';
            } else if (Math.random() < scrambleAmount * 0.75) {
              scrambled += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
            } else {
              scrambled += target[k];
            }
          }
          titleRef.current.textContent = scrambled;
        } else {
          titleRef.current.textContent = activeExp.label;
        }
      }

      // Update progress line & animated index indicator
      if (progressBarRef.current) {
        const modScroll = ((scrollCurrentRef.current % totalCards) + totalCards) % totalCards;
        const pct = (modScroll / totalCards) * 100;
        progressBarRef.current.style.width = `${Math.max(6, pct)}%`;
      }
      if (indexTextRef.current) {
        indexTextRef.current.textContent = `${activeExp.num} / 10`;
      }

      // Pass 1: Render curved gallery to WebGLRenderTarget
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);

      // Pass 2: Render full-screen glass refraction + RGB dispersion + edge-light shader
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);

      void totalSpan;
    };

    // Start animation only after fonts are ready
    const readyPromise = document.fonts ? document.fonts.ready : Promise.resolve();
    void readyPromise.then(() => {
      if (!disposed) {
        startTime = performance.now();
        prevTime = startTime;
        rafId = requestAnimationFrame(animate);
      }
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);

      cardGeometry.dispose();
      postGeometry.dispose();
      postMaterial.dispose();
      cards.forEach((c) => c.material.dispose());
      textures.forEach((t) => t.dispose());
      renderTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [playBlip]);

  const handleCrossClick = () => {
    const jump = 3 + Math.floor(Math.random() * 4); // 3 to 6 cards ahead
    scrollTargetRef.current += jump;
    playBlip(760, 0.08, 0.06);
  };

  const handleToggleGrid = () => {
    setIsGridMode((prev) => !prev);
    playBlip(520, 0.06, 0.05);
  };

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      if (next) {
        sfxRef.current = true;
        playBlip(660, 0.06, 0.05);
      }
      return next;
    });
  };

  const handlePlayPairedTrack = (exp: ExperimentItem) => {
    if (tracks.length === 0) return;
    const match = tracks.find((t) => t.id === exp.trackId) ?? tracks[0];
    playTrack(match, tracks);
    playBlip(820, 0.08, 0.05);
    showToast(`Playing "${match.title}" in Hugo Music`);
  };

  return (
    <section
      aria-label="VEKTOR LAB WebGL Gallery"
      className="relative w-full h-full overflow-hidden select-none text-white"
      style={{
        backgroundColor: PALETTES[palette].hex,
        fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      }}
    >
      {/* Full-viewport WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* CPU-tracked Tilted Experiment Labels Above Cards */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {Array.from({ length: EXPERIMENTS.length * 3 }).map((_, i) => {
          const exp = EXPERIMENTS[i % EXPERIMENTS.length];
          return (
            <div
              key={i}
              ref={(el) => {
                labelRefs.current[i] = el;
              }}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className="absolute top-0 left-0 text-[10px] sm:text-[11px] tracking-[0.2em] text-white/75 whitespace-nowrap uppercase"
            >
              <span className="text-white/40 mr-1.5">{exp.num}</span>
              {exp.label}
            </div>
          );
        })}
      </div>

      {/* Fixed Minimal Top Navigation */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-8 py-4 text-[11px] sm:text-xs tracking-[0.18em] uppercase">
        <div className="flex items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => {
              playBlip(560, 0.05);
              showToast('LAB.EXP // 10 WebGL Shader & Dispersion Studies');
            }}
            className="hover:text-cyan-300 transition-colors cursor-pointer"
          >
            LAB.EXP
          </button>
          <button
            type="button"
            onClick={handleToggleGrid}
            className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
              isGridMode
                ? 'border-cyan-300/70 text-cyan-200 bg-cyan-400/10'
                : 'border-white/20 text-white/80 hover:border-white/50'
            }`}
          >
            {isGridMode ? 'STRIP' : 'LIST/GRID'}
          </button>
        </div>

        {/* Centre VZX Line-Art Logo */}
        <div className="flex items-center justify-center" aria-label="VZX Logo">
          <svg
            width="54"
            height="22"
            viewBox="0 0 64 24"
            fill="none"
            className="text-white/90"
            aria-hidden="true"
          >
            <path
              d="M3 4L12 20L21 4M26 4H40L26 20H40M45 4L61 20M61 4L45 20"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        </div>

        <div className="flex items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => {
              playBlip(560, 0.05);
              showToast('VEKTOR LAB // Creative-Code Studio integrated in Hugo Music');
            }}
            className="hidden min-[760px]:inline-block hover:text-cyan-300 transition-colors cursor-pointer"
          >
            ABOUT
          </button>
          <button
            type="button"
            onClick={() => {
              playBlip(620, 0.05);
              showToast('CONTACT // hello@vektorlab.studio');
            }}
            className="hover:text-cyan-300 transition-colors cursor-pointer"
          >
            LET&apos;S TALK
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-black/75 border border-white/20 backdrop-blur-md text-[11px] tracking-[0.14em] uppercase text-cyan-200 whitespace-nowrap shadow-lg"
        >
          {toastMsg}
        </div>
      )}

      {/* Bottom-Left Large Monospace Scrambled Title + Progress Line */}
      <div className="pointer-events-none absolute left-4 sm:left-8 bottom-14 sm:bottom-16 z-20 max-w-[55vw]">
        <div className="flex items-center gap-3 mb-2 text-[10px] sm:text-[11px] tracking-[0.2em] text-white/60">
          <span ref={indexTextRef}>01 / 10</span>
          <div className="w-24 sm:w-40 h-[2px] bg-white/15 overflow-hidden rounded-full">
            <div
              ref={progressBarRef}
              className="h-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-fuchsia-400 transition-[width] duration-150"
              style={{ width: '10%' }}
            />
          </div>
        </div>
        <div
          ref={titleRef}
          className="text-2xl min-[760px]:text-5xl font-bold tracking-[0.06em] leading-none text-white/95"
        >
          GLT PRFL
        </div>
      </div>

      {/* Centre-Bottom Spinning Cross Video (click jumps 3-6 cards ahead) */}
      <button
        type="button"
        onClick={handleCrossClick}
        aria-label="Jump ahead 3 to 6 experiments"
        title="Jump 3–6 experiments ahead"
        className="absolute left-1/2 -translate-x-1/2 bottom-12 sm:bottom-14 z-20 w-12 h-12 min-[760px]:w-16 min-[760px]:h-16 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform focus-visible:outline focus-visible:outline-white"
      >
        <video
          src={CROSS_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-contain pointer-events-none"
          style={{ mixBlendMode: 'screen' }}
        />
      </button>

      {/* Bottom Footer */}
      <footer className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-8 py-3.5 text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-white/75">
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={handleToggleSfx}
            className={`cursor-pointer transition-colors ${
              sfxEnabled ? 'text-emerald-300' : 'text-white/40'
            }`}
          >
            SFX: {sfxEnabled ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              playBlip(540, 0.05);
              showToast('EXPERIMENTS HUB // Drag, wheel, or use ←/→ keys');
            }}
            className="hidden min-[760px]:inline-block hover:text-white transition-colors cursor-pointer"
          >
            EXPERIMENTS HUB
          </button>
          <span className="hidden min-[760px]:inline-block text-white/45">VEKTOR ©2026</span>
        </div>

        {/* Palette Selector */}
        <div className="flex items-center gap-1.5 sm:gap-2" role="group" aria-label="Background palette">
          {(Object.keys(PALETTES) as PaletteId[]).map((key) => {
            const active = palette === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setPalette(key);
                  playBlip(580, 0.05);
                }}
                aria-pressed={active}
                className={`px-1.5 sm:px-2 py-0.5 rounded border text-[9px] sm:text-[10px] transition-all cursor-pointer ${
                  active
                    ? 'border-white text-white bg-white/15'
                    : 'border-white/20 text-white/60 hover:text-white'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>
      </footer>

      {/* Full-Screen Detail Overlay */}
      {selectedExp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedExp.title}
          className="absolute inset-0 z-40 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
        >
          <div className="relative w-full max-w-4xl rounded-2xl border border-white/15 bg-[#121118]/95 p-5 sm:p-8 flex flex-col min-[760px]:flex-row gap-6 items-center shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setSelectedExp(null);
                playBlip(340, 0.06);
              }}
              aria-label="Close experiment detail"
              className="absolute top-4 right-4 w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full min-[760px]:w-1/2 aspect-[4/5] max-h-[48vh] min-[760px]:max-h-[62vh] rounded-xl overflow-hidden border border-white/10 bg-black/50 shrink-0">
              <img
                src={selectedExp.imageUrl}
                alt={selectedExp.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="w-full min-[760px]:w-1/2 flex flex-col gap-4 text-left">
              <div className="text-xs tracking-[0.22em] text-cyan-300 uppercase">
                EXPERIMENT // {selectedExp.num}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-wider uppercase text-white">
                {selectedExp.label}
              </h2>
              <div className="text-sm text-white/60">{selectedExp.title}</div>
              <p className="text-sm leading-relaxed text-white/80">
                {selectedExp.description}
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handlePlayPairedTrack(selectedExp)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-400 text-black font-semibold text-xs tracking-[0.12em] uppercase hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Paired Track
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedExp(null);
                    playBlip(340, 0.06);
                  }}
                  className="px-4 py-2.5 rounded-lg border border-white/20 text-xs tracking-[0.12em] uppercase text-white/80 hover:text-white hover:border-white/50 transition-colors cursor-pointer"
                >
                  Close (Esc)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
