"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import WordShiftButton from "@/components/common/WordShiftButton";
import ContactCTA from "@/components/common/ContactCTA";
import Marquee from "@/components/common/Marquee";
import ScrollDownIndicator from "@/components/common/ScrollDownIndicator";
import { useSiteSound } from "@/context/SiteSoundContext";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SPARK_COLORS = [
  0xffffff, 0x88ddff, 0x44aaff, 0x0066ff, 0x00ccff, 0xaaddff, 0x0044cc,
];

const GLOW_LINES = [
  { color: 0x0033cc, maxOpacity: 0.07 },
  { color: 0x3399ff, maxOpacity: 0.15 },
  { color: 0x99ddff, maxOpacity: 0.27 },
];

const GLOW_TUBES = [
  { color: 0x000d33, radius: 0.55, maxOpacity: 0.025 },
  { color: 0x001a66, radius: 0.36, maxOpacity: 0.05 },
  { color: 0x0033aa, radius: 0.22, maxOpacity: 0.08 },
  { color: 0x0055ee, radius: 0.12, maxOpacity: 0.13 },
  { color: 0x44aaff, radius: 0.055, maxOpacity: 0.24 },
  { color: 0xbbddff, radius: 0.02, maxOpacity: 0.35 },
];

const SVG_FILES = [
  "/services-orbit/vector-shape.svg",
  "/services-orbit/2.svg",
  "/services-orbit/3.svg",
  "/services-orbit/4.svg",
  "/services-orbit/5.svg",
  "/services-orbit/6.svg",
];

const SPINS = [
  { x: 0.12, y: 0.19, z: 0.07 },
  { x: 0.16, y: -0.12, z: 0.09 },
  { x: -0.1, y: 0.15, z: 0.12 },
  { x: 0.14, y: -0.17, z: -0.08 },
  { x: -0.15, y: 0.11, z: 0.14 },
  { x: 0.13, y: -0.16, z: -0.1 },
];

const SERVICE_LABELS = [
  "AI-Native Discovery",
  "Leisure Booking Platforms",
  "Vertical Product Strategy",
  "Web Portal Engineering",
  "E-Commerce & Digital Access",
  "Digital Brand & Media",
];

const TEXT_COLOR = "#e8e8e8";

const MARQUEE_PLUS = (
  <svg
    width="40"
    height="40"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="mx-10 lg:mx-16 w-6 lg:w-8 h-6 lg:h-8 mt-2"
  >
    <line x1="20.2256" y1="0" x2="20.2256" y2="40" stroke="#FFFFFF" />
    <line x1="40" y1="20.226" x2="0" y2="20.226" stroke="#FFFFFF" />
  </svg>
);

const smoothstepRange = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const rotateXZ = (x: number, y: number, z: number, rx: number, rz: number) => {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return { x: x * cz - y1 * sz, y: x * sz + y1 * cz, z: z1 };
};

const ellipsePt = (angle: number, rx: number, ry: number) => ({
  x: Math.cos(angle) * rx,
  y: Math.sin(angle) * ry,
});

function transformShape(shape: THREE.Shape, mat: THREE.Matrix3): THREE.Shape {
  const cloned = shape.clone();
  cloned.curves.forEach((curve) => {
    const c = curve as unknown as {
      v0?: THREE.Vector2;
      v1?: THREE.Vector2;
      v2?: THREE.Vector2;
      v3?: THREE.Vector2;
      aX?: number;
      aY?: number;
      xRadius?: number;
      yRadius?: number;
    };
    c.v0?.applyMatrix3(mat);
    c.v1?.applyMatrix3(mat);
    c.v2?.applyMatrix3(mat);
    c.v3?.applyMatrix3(mat);
    if (c.aX !== undefined || c.aY !== undefined) {
      const v = new THREE.Vector3(c.aX || 0, c.aY || 0, 1).applyMatrix3(mat);
      c.aX = v.x;
      c.aY = v.y;
      if (c.xRadius !== undefined) c.xRadius *= Math.abs(mat.elements[0]);
      if (c.yRadius !== undefined) c.yRadius *= Math.abs(mat.elements[4]);
    }
  });
  cloned.currentPoint?.applyMatrix3(mat);
  if (cloned.holes?.length) {
    cloned.holes = cloned.holes.map((h) =>
      transformShape(h as unknown as THREE.Shape, mat)
    );
  }
  return cloned;
}

function mergeBufferGeometries(geos: THREE.BufferGeometry[]) {
  const valid = geos.filter((g) => g.attributes.position && g.attributes.normal);
  if (!valid.length) return null;
  if (valid.length === 1) return valid[0];
  let totalFloats = 0;
  for (const g of valid) totalFloats += 3 * g.attributes.position.count;
  const pos = new Float32Array(totalFloats);
  const norm = new Float32Array(totalFloats);
  let off = 0;
  for (const g of valid) {
    const p = g.attributes.position.array as Float32Array;
    const n = g.attributes.normal.array as Float32Array;
    pos.set(p, off);
    norm.set(n, off);
    off += p.length;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  return merged;
}

export function ServicesOrbitHero() {
  const scopeRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const sec2Ref = useRef<HTMLElement>(null);
  const sec3Ref = useRef<HTMLElement>(null);
  const sec4Ref = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const { soundEnabled } = useSiteSound();
  const soundRef = useRef(soundEnabled);
  const stripesRef = useRef<(HTMLDivElement | null)[]>([]);
  const pausedRef = useRef(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const ready = useTransitionReady();

  const audioCtrlRef = useRef({
    primeWoosh: () => {},
    muteWoosh: () => {},
  });

  const getSmoothScroll = useCallback(() => window.scrollY, []);
  const getScrollProgress = useCallback(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
  }, []);

  useEffect(() => {
    soundRef.current = soundEnabled;
    if (soundEnabled) audioCtrlRef.current.primeWoosh();
    else audioCtrlRef.current.muteWoosh();
  }, [soundEnabled]);

  useEffect(() => {
    if (!ready || !canvasRef.current) return;
    const canvas = canvasRef.current;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let isCompact = w <= 768 || w < h;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "low-power",
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(
      window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio, 1.5)
    );
    renderer.setClearColor(0x0a0a0a, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    scene.fog = new THREE.Fog(0x0a0a0a, 40, 80);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);
    camera.position.set(0, 0, isCompact ? 18 : 28);

    const activeTweens = new Set<gsap.core.Tween>();
    let paused = false;
    const trackTween = (tw: gsap.core.Tween) => {
      activeTweens.add(tw);
      const rm = () => activeTweens.delete(tw);
      tw.eventCallback("onComplete", rm);
      tw.eventCallback("onInterrupt", rm);
      if (paused) tw.pause();
      return tw;
    };

    const ambLight = new THREE.AmbientLight(0x2a3040, 1.8);
    scene.add(ambLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const addDir = (col: number, int: number, x: number, y: number, z: number) => {
      const l = new THREE.DirectionalLight(col, int);
      l.position.set(x, y, z);
      scene.add(l);
    };
    addDir(0x8899aa, 0.6, -4, 1, -2);
    addDir(0xccddee, 0.9, 0, -3, -5);
    addDir(0x8899aa, 0.6, -3, 2, 6);
    addDir(0xaabbcc, 0.6, 0, 8, 2);
    addDir(0x667788, 0.7, 0, 0, -8);
    addDir(0x667788, 0.6, -8, 0, 0);
    addDir(0x667788, 0.6, 8, 0, 0);
    addDir(0x667788, 0.6, 0, -8, 0);

    const pLight1 = new THREE.PointLight(0xff3300, 4, 55);
    scene.add(pLight1);
    const pLight2 = new THREE.PointLight(0xff2200, 3, 50);
    scene.add(pLight2);
    const pLight3 = new THREE.PointLight(0xff5500, 2, 40);
    scene.add(pLight3);

    const cubeTarget = new THREE.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const cubeCamera = new THREE.CubeCamera(0.1, 200, cubeTarget);
    scene.add(cubeCamera);

    const makeMetalMat = (hex: number) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: 0x0a0c10,
        emissiveIntensity: 0.08,
        metalness: 1,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMap: cubeTarget.texture,
        envMapIntensity: 1.8,
        side: THREE.DoubleSide,
      });

    const metalMats = [
      makeMetalMat(0x3a3d42),
      makeMetalMat(0x2e3136),
      makeMetalMat(0x44474c),
    ];

    const applyLightingPreset = () => {
      if (isCompact) {
        ambLight.intensity = 3.8;
        keyLight.intensity = 2.8;
        metalMats.forEach((m) => {
          m.emissiveIntensity = 0.35;
          m.roughness = 0.11;
          m.envMapIntensity = 3.4;
        });
      } else if (w <= 1440) {
        ambLight.intensity = 3.5;
        keyLight.intensity = 2.6;
        metalMats.forEach((m) => {
          m.emissiveIntensity = 0.32;
          m.roughness = 0.12;
          m.envMapIntensity = 3.2;
        });
      } else {
        ambLight.intensity = 3;
        keyLight.intensity = 2.2;
        metalMats.forEach((m) => {
          m.emissiveIntensity = 0.25;
          m.roughness = 0.12;
          m.envMapIntensity = 2.8;
        });
      }
    };
    applyLightingPreset();

    const hoverMat = new THREE.MeshPhysicalMaterial({
      color: 0x7a6035,
      emissive: 0x0a0c10,
      emissiveIntensity: 0.08,
      metalness: 1,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMap: cubeTarget.texture,
      envMapIntensity: 2.4,
      side: THREE.DoubleSide,
    });

    const edgeMat1 = new THREE.LineBasicMaterial({
      color: 0x444444,
      transparent: true,
      opacity: 0.1,
    });
    const edgeMat2 = new THREE.LineBasicMaterial({
      color: 0x555555,
      transparent: true,
      opacity: 0.06,
    });

    const orbitCfg = { rx: 19, ry: 6.5, incX: -0.18, incZ: 0, speed: -0.25 };
    let yOff = 1.3;
    let layoutCfg = {
      SIDE_STEP: 5.28,
      GRID_STEP: 6.48,
      ROW_TOP_Y: 3.84,
      ROW_BOTTOM_Y: -3.84,
      PARK_LEFT: -10,
      PARK_RIGHT: 10,
    };

    const recalcLayout = () => {
      orbitCfg.rx = isCompact ? 4 : w <= 1440 ? 13 : 19;
      orbitCfg.ry = isCompact ? 1.4 : w <= 1440 ? 4.5 : 6.5;
      yOff = isCompact ? 0.45 : 1.3;
      const halfH = 28 * Math.tan((42 * Math.PI) / 180 / 2);
      const halfW = (w / h) * halfH;
      const wuPx = halfH / (h / 2);
      const sideStep = isCompact ? 1.824 : 5.28;
      const gap = isCompact ? 16 * wuPx : w <= 1440 ? 0.576 : 1.68;
      const gridStep = isCompact ? 1.44 + gap : 4.8 + gap;
      layoutCfg = {
        SIDE_STEP: sideStep,
        GRID_STEP: gridStep,
        ROW_TOP_Y: isCompact ? 0.792 : 3.84,
        ROW_BOTTOM_Y: isCompact ? -0.792 : -3.84,
        PARK_LEFT: isCompact ? -(0.55 * halfW) : -(halfW - 4.08),
        PARK_RIGHT: isCompact ? 0.55 * halfW : halfW - 4.08,
      };
    };
    recalcLayout();

    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const makeRingLine = (offY: number, rev: boolean) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 361; i++) {
        const pt = ellipsePt(
          Math.PI + (i / 360) * Math.PI * 2 * (rev ? -1 : 1),
          orbitCfg.rx,
          orbitCfg.ry
        );
        const r = rotateXZ(pt.x, pt.y + offY, 0, orbitCfg.incX, orbitCfg.incZ);
        pts.push(new THREE.Vector3(r.x, r.y, r.z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      geo.setDrawRange(0, 0);
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          color: 0x3a4658,
          transparent: true,
          opacity: 0,
        })
      );
      orbitGroup.add(line);
      return line;
    };

    const makePulseLayers = (offY: number, rev: boolean) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 361; i++) {
        const pt = ellipsePt(
          Math.PI + (i / 360) * Math.PI * 2 * (rev ? -1 : 1),
          orbitCfg.rx,
          orbitCfg.ry
        );
        const r = rotateXZ(pt.x, pt.y + offY, 0, orbitCfg.incX, orbitCfg.incZ);
        pts.push(new THREE.Vector3(r.x, r.y, r.z));
      }
      return [
        { color: 0x113388, opacity: 0.55, lenMult: 1 },
        { color: 0xcc3300, opacity: 0.75, lenMult: 0.65 },
        { color: 0xff7722, opacity: 0.9, lenMult: 0.3 },
      ].map((cfg) => {
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        geo.setDrawRange(0, 0);
        const line = new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({
            color: cfg.color,
            transparent: true,
            opacity: 0,
          })
        ) as unknown as THREE.Line & { _maxOp: number; _lenMult: number };
        line._maxOp = cfg.opacity;
        line._lenMult = cfg.lenMult;
        return line;
      });
    };

    let ringA = makeRingLine(yOff, false);
    let ringB = makeRingLine(-yOff, true);
    let ringC = makeRingLine(0, false);

    const ringPulses = [
      {
        layers: makePulseLayers(yOff, false),
        refLine: ringA,
        progress: 0,
        active: false,
        timer: 4 * Math.random(),
        startPt: 0,
      },
      {
        layers: makePulseLayers(-yOff, true),
        refLine: ringB,
        progress: 0,
        active: false,
        timer: 4 * Math.random() + 1.5,
        startPt: 0,
      },
      {
        layers: makePulseLayers(0, false),
        refLine: ringC,
        progress: 0,
        active: false,
        timer: 4 * Math.random() + 0.8,
        startPt: 0,
      },
    ];
    ringPulses.forEach((rp) => rp.layers.forEach((l) => orbitGroup.add(l)));

    const symbols = SVG_FILES.map((_, idx) => {
      const group = new THREE.Group();
      group.visible = false;
      orbitGroup.add(group);
      const side = Math.floor(4 * Math.random());
      const introPos =
        side === 0
          ? new THREE.Vector3((Math.random() - 0.5) * 30, 28, (Math.random() - 0.5) * 10)
          : side === 1
          ? new THREE.Vector3((Math.random() - 0.5) * 30, -28, (Math.random() - 0.5) * 10)
          : side === 2
          ? new THREE.Vector3(28, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 10)
          : new THREE.Vector3(-28, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 10);

      return {
        group,
        phase: (idx / 6) * Math.PI * 2,
        spin: SPINS[idx],
        spinBoost: 1,
        accRot: { x: 0, y: 0, z: 0 },
        rotOffset: {
          x: Math.random() * Math.PI * 2,
          y: Math.random() * Math.PI * 2,
          z: Math.random() * Math.PI * 2,
        },
        ready: false,
        isHovered: false,
        returning: false,
        lerpT: 1,
        introPos,
        introDelay: 0.28 * idx,
        introDone: false,
        parkSide: 0,
        parkSideSet: false,
        parkSlot: 0,
        parkOrbitX: 0,
        parkOrbitY: 0,
        parkOrbitZ: 0,
      };
    });

    const loader = new SVGLoader();
    SVG_FILES.forEach((url, idx) => {
      fetch(url)
        .then((r) => r.text())
        .then((svgText) => {
          const parsed = loader.parse(svgText);
          const shapes: THREE.Shape[] = [];
          parsed.paths.forEach((p) => {
            shapes.push(...(SVGLoader.createShapes(p) || []));
          });
          if (!shapes.length) return;

          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          shapes.forEach((s) =>
            s.getPoints(40).forEach((pt) => {
              minX = Math.min(minX, pt.x);
              minY = Math.min(minY, pt.y);
              maxX = Math.max(maxX, pt.x);
              maxY = Math.max(maxY, pt.y);
            })
          );
          const scale = 4.8 / (maxY - minY || 1);
          const cx = (minX + maxX) / 2;
          const cy = (minY + maxY) / 2;
          const mat = new THREE.Matrix3().set(
            scale,
            0,
            -cx * scale,
            0,
            -scale,
            cy * scale,
            0,
            0,
            1
          );
          const sym = symbols[idx];
          const metal = metalMats[idx % metalMats.length];

          shapes.forEach((s) => {
            const ts = transformShape(s, mat);
            const geom = new THREE.ExtrudeGeometry(ts, {
              depth: 0.55,
              bevelEnabled: true,
              bevelThickness: 0.008,
              bevelSize: 0.006,
              bevelSegments: 1,
            });
            geom.computeBoundingBox();

            const pos = geom.attributes.position.array;
            const norm = geom.attributes.normal.array;
            const triCount = pos.length / 9;
            const groups: Record<string, number[]> = {};
            for (let t = 0; t < triCount; t++) {
              const off = 9 * t;
              const key = `${Math.round(10 * norm[off]) / 10},${
                Math.round(10 * norm[off + 1]) / 10
              },${Math.round(10 * norm[off + 2]) / 10}`;
              if (!groups[key]) groups[key] = [];
              groups[key].push(t);
            }
            const geos: THREE.BufferGeometry[] = [];
            Object.values(groups).forEach((tris) => {
              const pArr: number[] = [];
              const nArr: number[] = [];
              tris.forEach((t) => {
                const off = 9 * t;
                for (let k = 0; k < 9; k++) {
                  pArr.push(pos[off + k]);
                  nArr.push(norm[off + k]);
                }
              });
              const g = new THREE.BufferGeometry();
              g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pArr), 3));
              g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nArr), 3));
              geos.push(g);
            });

            if (geos.length === 1) {
              sym.group.add(new THREE.Mesh(geos[0], metal));
            } else if (geos.length > 1) {
              const merged = mergeBufferGeometries(geos);
              if (merged) {
                geos.forEach((g) => g.dispose());
                sym.group.add(new THREE.Mesh(merged, metal));
              } else {
                geos.forEach((g) => sym.group.add(new THREE.Mesh(g, metal)));
              }
            }

            const edges = new THREE.EdgesGeometry(geom, 8);
            geom.dispose();
            sym.group.add(new THREE.LineSegments(edges, edgeMat1));
            const edges2 = new THREE.LineSegments(edges, edgeMat2);
            edges2.scale.set(1.004, 1.004, 1.004);
            sym.group.add(edges2);
          });
          sym.ready = true;
        })
        .catch((err) => console.warn("SVG fail", url, err));
    });

    const clock = new THREE.Clock();
    const raycaster = new THREE.Raycaster();
    const setSymMat = (sym: (typeof symbols)[number], mat: THREE.Material) => {
      sym.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).material = mat;
      });
    };

    let mouseX = 0;
    let mouseY = 0;
    let rotZSmooth = 0;
    let rotXSmooth = 0;
    let ptrX = -9999;
    let ptrY = -9999;
    let sparkCooldown = 0;
    let sparkActive = false;
    let sparkLeft = 0;
    let sparkTimer = 0;
    let sparkOrigin: THREE.Vector3 | null = null;
    let sparkDests: THREE.Vector3[] | null = null;
    let sparkPlayed = false;
    let ptrFresh = false;
    let ptrTime = 0;
    let isTouchPtr = false;

    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();

    const createWeldFX = () => {
      let fxScene: THREE.Scene | null = null;
      let aCtx: AudioContext | null = null;
      let sBuf: AudioBuffer | null = null;
      let sGain: GainNode | null = null;
      let bufLoaded = false;
      let sndCooldown = 0;
      let activeSrc: AudioBufferSourceNode | null = null;
      let holdUntil = 0;
      let cd = 0;

      const ensureCtx = () => {
        if (!aCtx) {
          const AC =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          aCtx = new AC();
          sGain = aCtx.createGain();
          sGain.gain.value = 0.12;
          sGain.connect(aCtx.destination);
          fetch("/services-orbit/spark.mp3")
            .then((r) => r.arrayBuffer())
            .then((b) => aCtx!.decodeAudioData(b))
            .then((buf) => {
              sBuf = buf;
              bufLoaded = true;
            })
            .catch(() => {});
        }
      };

      const stopSound = (force = false) => {
        if ((force || performance.now() >= holdUntil) && activeSrc) {
          try {
            activeSrc.stop(0);
          } catch {}
          try {
            activeSrc.disconnect();
          } catch {}
          activeSrc = null;
        }
      };

      const unsubs: (() => void)[] = [];
      ["mousedown", "touchstart", "pointerdown", "mousemove"].forEach((ev) => {
        const fn = () => {
          ensureCtx();
          document.removeEventListener(ev, fn);
        };
        document.addEventListener(ev, fn);
        unsubs.push(() => document.removeEventListener(ev, fn));
      });

      interface Bolt {
        line: THREE.Line;
        pts: Float32Array;
        glowLines: { line: THREE.Line; pts: Float32Array }[];
        glowTubes: {
          group: THREE.Group;
          segments: THREE.Mesh[];
          material: THREE.MeshBasicMaterial;
          layer: (typeof GLOW_TUBES)[number];
        }[];
        travelLight: THREE.PointLight;
        life: number;
        maxLife: number;
        active: boolean;
      }

      const bolts: Bolt[] = [];

      return {
        init(sc: THREE.Scene) {
          fxScene = sc;
          for (let i = 0; i < 5; i++) {
            const pts = new Float32Array(30);
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
            geo.setDrawRange(0, 10);
            const line = new THREE.Line(
              geo,
              new THREE.LineBasicMaterial({
                color: 0x88ccff,
                transparent: true,
                opacity: 0,
                depthTest: false,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
              })
            );
            line.renderOrder = 999;
            sc.add(line);

            const glowLines = GLOW_LINES.map((gl) => {
              const gp = new Float32Array(30);
              const gg = new THREE.BufferGeometry();
              gg.setAttribute("position", new THREE.BufferAttribute(gp, 3));
              gg.setDrawRange(0, 10);
              const gLine = new THREE.Line(
                gg,
                new THREE.LineBasicMaterial({
                  color: gl.color,
                  transparent: true,
                  opacity: 0,
                  depthTest: false,
                  depthWrite: false,
                  blending: THREE.AdditiveBlending,
                })
              );
              gLine.renderOrder = 998;
              sc.add(gLine);
              return { line: gLine, pts: gp };
            });

            const glowTubes = GLOW_TUBES.map((gt) => {
              const mat = new THREE.MeshBasicMaterial({
                color: gt.color,
                transparent: true,
                opacity: 0,
                depthTest: false,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
              });
              const cGeo = new THREE.CylinderGeometry(gt.radius, gt.radius, 1, 8, 1, true);
              const grp = new THREE.Group();
              grp.renderOrder = 996;
              grp.visible = false;
              const segs: THREE.Mesh[] = [];
              for (let s = 0; s < 9; s++) {
                const m = new THREE.Mesh(cGeo, mat);
                m.renderOrder = 996;
                m.visible = false;
                grp.add(m);
                segs.push(m);
              }
              sc.add(grp);
              return { group: grp, segments: segs, material: mat, layer: gt };
            });

            const travelLight = new THREE.PointLight(0xaaccff, 0, 14);
            sc.add(travelLight);
            bolts.push({
              line,
              pts,
              glowLines,
              glowTubes,
              travelLight,
              life: 0,
              maxLife: 0,
              active: false,
            });
          }
        },
        update(dt: number) {
          sndCooldown -= dt;
          cd -= dt;
          bolts.forEach((b) => {
            if (!b.active) {
              (b.line.material as THREE.LineBasicMaterial).opacity = 0;
              b.glowLines.forEach((gl) => {
                (gl.line.material as THREE.LineBasicMaterial).opacity = 0;
              });
              b.glowTubes.forEach((gt) => {
                gt.group.visible = false;
                gt.material.opacity = 0;
              });
              b.travelLight.intensity = 0;
              return;
            }
            b.life -= dt;
            if (b.life <= 0) {
              b.active = false;
              (b.line.material as THREE.LineBasicMaterial).opacity = 0;
              b.glowLines.forEach((gl) => {
                (gl.line.material as THREE.LineBasicMaterial).opacity = 0;
              });
              b.glowTubes.forEach((gt) => {
                gt.group.visible = false;
                gt.material.opacity = 0;
              });
              b.travelLight.intensity = 0;
              return;
            }
            const ratio = b.life / b.maxLife;
            const flick = 0.7 + 0.3 * Math.random();
            (b.line.material as THREE.LineBasicMaterial).opacity = ratio * flick;
            b.glowLines.forEach((gl, gi) => {
              (gl.line.material as THREE.LineBasicMaterial).opacity =
                GLOW_LINES[gi].maxOpacity * ratio * flick;
            });
            b.glowTubes.forEach((gt) => {
              gt.group.visible = true;
              gt.material.opacity =
                gt.layer.maxOpacity * ratio * flick * (0.9 + 0.1 * Math.random());
            });
            const pIdx = 3 * Math.floor((1 - ratio) * 9);
            b.travelLight.position.set(b.pts[pIdx], b.pts[pIdx + 1], b.pts[pIdx + 2]);
            b.travelLight.intensity = (12 + 8 * Math.random()) * ratio;
          });
          if (!bolts.some((b) => b.active)) stopSound();
        },
        triggerAt(origin: THREE.Vector3, dests: THREE.Vector3[], playSound = true) {
          if (cd > 0 || !dests.length) return false;
          bolts.forEach((b) => {
            const dest = dests[Math.floor(Math.random() * dests.length)];
            const end = {
              x: dest.x + (Math.random() - 0.5) * 0.04,
              y: dest.y + (Math.random() - 0.5) * 0.04,
              z: dest.z + 0.06 + 0.08 * Math.random(),
            };
            const dx = end.x - origin.x;
            const dy = end.y - origin.y;
            const dz = end.z - origin.z;
            const len = Math.hypot(dx, dy, dz) || 0.001;
            b.pts[0] = origin.x;
            b.pts[1] = origin.y;
            b.pts[2] = origin.z;
            const nx = -dy / len;
            const ny = dx / len;
            const sign = Math.random() > 0.5 ? 1 : -1;
            for (let k = 1; k <= 9; k++) {
              const u = k / 9;
              const j1 = Math.min(0.65 * len, 0.22) * Math.sin(u * Math.PI);
              const j2 = Math.min(0.28 * len, 0.1) * Math.sin(u * Math.PI) * sign;
              b.pts[3 * k] =
                origin.x + dx * u + (Math.random() - 0.5) * j1 + nx * j2;
              b.pts[3 * k + 1] =
                origin.y + dy * u + (Math.random() - 0.5) * j1 + ny * j2;
              b.pts[3 * k + 2] =
                origin.z + dz * u + (Math.random() - 0.5) * j1 * 0.3;
            }
            b.pts[27] = end.x;
            b.pts[28] = end.y;
            b.pts[29] = end.z;
            const posAttr = b.line.geometry.attributes.position as THREE.BufferAttribute;
            (posAttr.array as Float32Array).set(b.pts);
            posAttr.needsUpdate = true;
            (b.line.material as THREE.LineBasicMaterial).color.setHex(
              SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]
            );
            b.glowLines.forEach((gl) => {
              const ga = gl.line.geometry.attributes.position as THREE.BufferAttribute;
              (ga.array as Float32Array).set(b.pts);
              ga.needsUpdate = true;
            });
            b.glowTubes.forEach((gt) => {
              gt.group.visible = true;
              gt.material.opacity = 0;
              for (let r = 0; r < 9; r++) {
                tmpA.set(b.pts[3 * r], b.pts[3 * r + 1], b.pts[3 * r + 2]);
                tmpB.set(
                  b.pts[(r + 1) * 3],
                  b.pts[(r + 1) * 3 + 1],
                  b.pts[(r + 1) * 3 + 2]
                );
                const d = tmpA.distanceTo(tmpB);
                const seg = gt.segments[r];
                if (d < 1e-4) {
                  seg.visible = false;
                  continue;
                }
                tmpMid.copy(tmpA).lerp(tmpB, 0.5);
                tmpDir.copy(tmpB).sub(tmpA).normalize();
                tmpQuat.setFromUnitVectors(upVec, tmpDir);
                seg.position.copy(tmpMid);
                seg.quaternion.copy(tmpQuat);
                seg.scale.set(1, d, 1);
                seg.visible = true;
              }
            });
            b.maxLife = 0.05 + 0.09 * Math.random();
            b.life = b.maxLife;
            b.active = true;
          });

          if (playSound && soundRef.current) {
            ensureCtx();
            if (aCtx && bufLoaded && sBuf && sGain) {
              if (aCtx.state === "suspended") aCtx.resume().catch(() => {});
              else {
                try {
                  stopSound(true);
                  const src = aCtx.createBufferSource();
                  src.buffer = sBuf;
                  src.playbackRate.value = 0.75 + 0.5 * Math.random();
                  src.connect(sGain);
                  src.onended = () => {
                    if (activeSrc === src) activeSrc = null;
                  };
                  activeSrc = src;
                  src.start(0);
                  sndCooldown = 0.25;
                  holdUntil = performance.now() + 360;
                } catch {
                  activeSrc = null;
                }
              }
            }
          }
          cd = 0.04 + 0.06 * Math.random();
          return true;
        },
        stopAll() {
          stopSound(true);
          bolts.forEach((b) => {
            b.active = false;
            b.life = 0;
            (b.line.material as THREE.LineBasicMaterial).opacity = 0;
            b.glowLines.forEach((gl) => {
              (gl.line.material as THREE.LineBasicMaterial).opacity = 0;
            });
            b.glowTubes.forEach((gt) => {
              gt.group.visible = false;
              gt.material.opacity = 0;
            });
            b.travelLight.intensity = 0;
          });
          cd = 0;
        },
        primeAudio() {
          ensureCtx();
          if (aCtx?.state === "suspended") aCtx.resume().catch(() => {});
        },
        dispose() {
          unsubs.forEach((fn) => fn());
          stopSound(true);
          aCtx?.close().catch(() => {});
          aCtx = null;
          if (!fxScene) return;
          bolts.forEach((b) => {
            fxScene!.remove(b.line);
            b.line.geometry.dispose();
            (b.line.material as THREE.Material).dispose();
            b.glowLines.forEach((gl) => {
              fxScene!.remove(gl.line);
              gl.line.geometry.dispose();
              (gl.line.material as THREE.Material).dispose();
            });
            b.glowTubes.forEach((gt) => {
              fxScene!.remove(gt.group);
              gt.segments[0]?.geometry.dispose();
              gt.material.dispose();
            });
            fxScene!.remove(b.travelLight);
          });
          bolts.length = 0;
          fxScene = null;
        },
      };
    };

    const weldFX = createWeldFX();
    weldFX.init(scene);

    let wCtx: AudioContext | null = null;
    let wBuf: AudioBuffer | null = null;
    let wSrc: AudioBufferSourceNode | null = null;
    let wGain: GainNode | null = null;
    let wReady = false;
    let wPlaying = false;

    const initWoosh = () => {
      if (wCtx) return;
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      wCtx = new AC();
      wGain = wCtx.createGain();
      wGain.gain.value = 0;
      wGain.connect(wCtx.destination);
      fetch("/services-orbit/woosh.mp3")
        .then((r) => r.arrayBuffer())
        .then((b) => wCtx!.decodeAudioData(b))
        .then((buf) => {
          wBuf = buf;
          wReady = true;
          if (soundRef.current) startWoosh();
        })
        .catch(() => {});
    };

    const startWoosh = () => {
      if (soundRef.current && wReady && !wPlaying && wCtx && wGain && wBuf) {
        if (wCtx.state === "suspended") wCtx.resume().catch(() => {});
        wSrc = wCtx.createBufferSource();
        wSrc.buffer = wBuf;
        wSrc.loop = true;
        wSrc.connect(wGain);
        wSrc.start(0);
        wPlaying = true;
      }
    };

    audioCtrlRef.current = {
      primeWoosh: () => {
        initWoosh();
        weldFX.primeAudio();
        if (wCtx && wReady && soundRef.current && !wPlaying) startWoosh();
      },
      muteWoosh: () => {
        if (wGain && wCtx) wGain.gain.setTargetAtTime(0, wCtx.currentTime, 0.2);
        const s = wSrc;
        wSrc = null;
        wPlaying = false;
        setTimeout(() => {
          try {
            s?.stop();
          } catch {}
        }, 400);
      },
    };
    if (soundRef.current) audioCtrlRef.current.primeWoosh();

    const gestureUnsubs: (() => void)[] = [];
    ["mousedown", "touchstart", "pointerdown"].forEach((ev) => {
      const fn = () => {
        if (soundRef.current) initWoosh();
        document.removeEventListener(ev, fn);
      };
      document.addEventListener(ev, fn);
      gestureUnsubs.push(() => document.removeEventListener(ev, fn));
    });

    setTimeout(() => {
      symbols.forEach((s) => (s.group.visible = false));
      cubeCamera.update(renderer, scene);
      symbols.forEach((s) => (s.group.visible = true));
    }, 500);

    let dragSym = -1;
    let isDraggingSym = false;
    const onDocDown = (e: MouseEvent) => {
      raycaster.setFromCamera(
        new THREE.Vector2((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1),
        camera
      );
      const targets: { obj: THREE.Object3D; idx: number }[] = [];
      symbols.forEach((s, idx) =>
        s.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) targets.push({ obj: o, idx });
        })
      );
      const hits = raycaster.intersectObjects(
        targets.map((t) => t.obj),
        false
      );
      if (hits.length) {
        const hit = targets.find((t) => t.obj === hits[0].object);
        if (hit) {
          isDraggingSym = true;
          dragSym = hit.idx;
          symbols[hit.idx].spinBoost = 12;
        }
      }
    };
    const onDocMove = (e: MouseEvent) => {
      if (isDraggingSym && dragSym >= 0) symbols[dragSym].spinBoost = 12;
      mouseX = (e.clientX / w - 0.5) * 2;
      mouseY = (e.clientY / h - 0.5) * 2;
      ptrX = e.clientX;
      ptrY = e.clientY;
      ptrFresh = true;
      ptrTime = performance.now();
    };
    const onDocUp = () => {
      isDraggingSym = false;
      dragSym = -1;
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("mousemove", onDocMove);
    document.addEventListener("mouseup", onDocUp);

    const listListeners: { el: HTMLElement; enter: () => void; leave: () => void }[] = [];
    const bindListHover = () => {
      listListeners.forEach(({ el, enter, leave }) => {
        el.removeEventListener("mouseenter", enter);
        el.removeEventListener("mouseleave", leave);
      });
      listListeners.length = 0;
      const items = listRef.current?.querySelectorAll("li");
      items?.forEach((li, idx) => {
        const enter = () => {
          const sym = symbols[idx];
          if (!sym?.ready) return;
          const sc = window.matchMedia("(max-width: 767px)").matches ? 0.6 : 1.5;
          sym.isHovered = true;
          sym.returning = false;
          sym.spinBoost = 8;
          gsap.killTweensOf(sym.group.position);
          gsap.killTweensOf(sym.group.scale);
          trackTween(
            gsap.to(sym.group.position, {
              x: 0,
              y: 0,
              z: 0,
              duration: 0.7,
              ease: "power3.out",
            })
          );
          trackTween(
            gsap.to(sym.group.scale, {
              x: sc,
              y: sc,
              z: sc,
              duration: 0.7,
              ease: "power3.out",
            })
          );
          setSymMat(sym, hoverMat);
        };
        const leave = () => {
          const sym = symbols[idx];
          if (!sym?.ready) return;
          sym.isHovered = false;
          sym.returning = true;
          sym.lerpT = 0;
          gsap.killTweensOf(sym.group.scale);
          trackTween(
            gsap.to(sym.group.scale, {
              x: 1,
              y: 1,
              z: 1,
              duration: 0.5,
              ease: "power3.out",
            })
          );
          setSymMat(sym, metalMats[idx % metalMats.length]);
        };
        li.addEventListener("mouseenter", enter);
        li.addEventListener("mouseleave", leave);
        listListeners.push({ el: li, enter, leave });
      });
    };
    bindListHover();

    const sampleRing = (line: THREE.Line, samples: number) => {
      const pos = line.geometry.attributes.position as THREE.BufferAttribute;
      if (!pos) return [];
      const cnt = line.geometry.drawRange.count;
      if (cnt < 2) return [];
      const step = Math.max(1, Math.floor(cnt / samples));
      const out: {
        sx: number;
        sy: number;
        wx: number;
        wy: number;
        wz: number;
        t: number;
      }[] = [];
      const v = new THREE.Vector3();
      for (let i = 0; i < cnt; i += step) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(line.matrixWorld);
        const p = v.clone().project(camera);
        out.push({
          sx: (0.5 * p.x + 0.5) * w,
          sy: (-0.5 * p.y + 0.5) * h,
          wx: v.x,
          wy: v.y,
          wz: v.z,
          t: i / (cnt - 1),
        });
      }
      return out;
    };

    const onPtrMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        ptrX = e.clientX;
        ptrY = e.clientY;
        ptrFresh = true;
        ptrTime = performance.now();
        isTouchPtr = false;
      }
    };
    const onPtrLeave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        ptrX = -9999;
        ptrY = -9999;
        ptrFresh = false;
        isTouchPtr = false;
        if (sparkActive) {
          sparkActive = false;
          sparkLeft = 0;
          sparkTimer = 0;
          sparkOrigin = null;
          sparkDests = null;
          sparkPlayed = false;
          weldFX.stopAll();
        }
      }
    };
    const onPtrTouchDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        ptrX = e.clientX;
        ptrY = e.clientY;
        ptrFresh = true;
        ptrTime = performance.now();
        isTouchPtr = true;
        sparkActive = false;
      }
    };
    const onPtrTouchMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        ptrX = e.clientX;
        ptrY = e.clientY;
        ptrFresh = true;
        ptrTime = performance.now();
        isTouchPtr = true;
      }
    };
    const onPtrTouchEnd = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        ptrX = -9999;
        ptrY = -9999;
        ptrFresh = false;
      }
    };

    document.addEventListener("pointermove", onPtrMove);
    document.addEventListener("pointerleave", onPtrLeave);
    document.addEventListener("pointerdown", onPtrTouchDown);
    document.addEventListener("pointermove", onPtrTouchMove);
    document.addEventListener("pointerup", onPtrTouchEnd);
    document.addEventListener("pointercancel", onPtrTouchEnd);

    let prevElapsed = 0;
    let dtSmooth = 0.016;
    let prevProgress = 0;
    let audioMuted = false;

    const tick = () => {
      if (document.hidden || pausedRef.current) {
        if (!paused) {
          paused = true;
          activeTweens.forEach((tw) => tw.pause());
        }
        if (!audioMuted) {
          audioMuted = true;
          weldFX.stopAll();
          if (wGain && wCtx) wGain.gain.setTargetAtTime(0, wCtx.currentTime, 0.15);
        }
        return;
      }
      if (paused) {
        paused = false;
        activeTweens.forEach((tw) => tw.resume());
      }
      audioMuted = false;

      const sy = getSmoothScroll();
      const elapsed = clock.getElapsedTime();
      const rawDt = elapsed - prevElapsed;
      prevElapsed = elapsed;
      dtSmooth += (Math.min(rawDt, 0.033) - dtSmooth) * 0.1;

      let pSec4: number | null = null;
      if (sec4Ref.current) {
        const top = Math.max(
          sec4Ref.current.getBoundingClientRect().top + sy,
          1e-6
        );
        pSec4 = Math.min(Math.max(sy / top, 0), 1);
      }
      const g = pSec4 !== null ? pSec4 : getScrollProgress();
      const parkT = smoothstepRange(0.1, 0.22, g);
      const gridT = smoothstepRange(0.38, 0.4, g);
      const scrollingUp = g < prevProgress;
      prevProgress = g;

      const ringIntro = Math.max(0, Math.min((elapsed - 0.3) / 3.2, 1));
      const ringCollapse = smoothstepRange(0.1, 0.23, g);
      const ringRot = ringCollapse * Math.PI * 0.55;
      const ringScale = 1 - 0.6 * ringCollapse;
      const drawCount = Math.max(
        0,
        Math.ceil(ringIntro * ringIntro * (3 - 2 * ringIntro) * 361) -
          Math.ceil(361 * ringCollapse)
      );

      ringA.geometry.setDrawRange(0, drawCount);
      ringB.geometry.setDrawRange(0, drawCount);
      ringC.geometry.setDrawRange(0, drawCount);
      ringA.rotation.z = ringRot;
      ringB.rotation.z = -ringRot;
      ringC.rotation.z = 0.5 * ringRot;
      ringA.scale.set(0.97 * ringScale, 0.97 * ringScale, 0.97 * ringScale);
      ringB.scale.set(0.97 * ringScale, 0.97 * ringScale, 0.97 * ringScale);
      ringC.scale.set(ringScale, ringScale, ringScale);
      (ringA.material as THREE.LineBasicMaterial).opacity = 0.28;
      (ringB.material as THREE.LineBasicMaterial).opacity = 0.28;
      (ringC.material as THREE.LineBasicMaterial).opacity = 0.28;

      if (drawCount > 10 && ringCollapse < 0.05) {
        ringPulses.forEach((rp) => {
          rp.timer -= dtSmooth;
          if (!rp.active && rp.timer <= 0) {
            rp.active = true;
            rp.progress = 0;
            rp.startPt = Math.floor(Math.random() * Math.max(1, drawCount - 12));
          }
          if (rp.active && rp.refLine) {
            rp.progress += 280 * dtSmooth;
            const fl = 0.85 + 0.15 * Math.random();
            rp.layers.forEach((l) => {
              const cnt = Math.ceil(12 * l._lenMult);
              const start =
                rp.startPt +
                Math.floor(rp.progress) +
                Math.floor(12 * (1 - l._lenMult) * 0.5);
              const end = Math.min(start + cnt, drawCount);
              l.geometry.setDrawRange(start, Math.max(0, end - start));
              (l.material as THREE.LineBasicMaterial).opacity = l._maxOp * fl;
              l.rotation.copy(rp.refLine.rotation);
              l.scale.copy(rp.refLine.scale);
            });
            if (rp.startPt + Math.floor(rp.progress) + 12 >= drawCount || rp.progress > 361) {
              rp.active = false;
              rp.layers.forEach((l) => {
                (l.material as THREE.LineBasicMaterial).opacity = 0;
                l.geometry.setDrawRange(0, 0);
              });
              rp.timer = 2 + 5 * Math.random();
            }
          } else {
            rp.layers.forEach((l) => {
              (l.material as THREE.LineBasicMaterial).opacity = 0;
              l.geometry.setDrawRange(0, 0);
            });
          }
        });
      } else {
        ringPulses.forEach((rp) =>
          rp.layers.forEach((l) => {
            (l.material as THREE.LineBasicMaterial).opacity = 0;
            l.geometry.setDrawRange(0, 0);
          })
        );
      }

      const sideCounts: Record<string, number> = { "-1": 0, "1": 0 };
      const { SIDE_STEP, GRID_STEP, ROW_TOP_Y, ROW_BOTTOM_Y, PARK_LEFT, PARK_RIGHT } =
        layoutCfg;

      symbols.forEach((sym) => {
        const ang = elapsed * orbitCfg.speed + sym.phase;
        const orbPt = ellipsePt(ang, orbitCfg.rx, orbitCfg.ry);
        const worldPt = rotateXZ(orbPt.x, orbPt.y, 0, orbitCfg.incX, orbitCfg.incZ);

        if (parkT > 0 && !sym.parkSideSet) {
          sym.parkSide = worldPt.x >= 0 ? 1 : -1;
          const slot = sideCounts[String(sym.parkSide)] || 0;
          sym.parkSlot = slot;
          sideCounts[String(sym.parkSide)] = slot + 1;
          sym.parkOrbitX = worldPt.x;
          sym.parkOrbitY = worldPt.y;
          sym.parkOrbitZ = worldPt.z;
          sym.parkSideSet = true;
        } else if (sym.parkSideSet) {
          sideCounts[String(sym.parkSide)] = Math.max(
            sideCounts[String(sym.parkSide)] || 0,
            sym.parkSlot + 1
          );
        }
        if (parkT === 0 && sym.parkSideSet) {
          sym.parkSideSet = false;
          sym.parkSlot = 0;
        }

        const parkX = sym.parkSide >= 0 ? PARK_RIGHT : PARK_LEFT;
        const parkY = (sym.parkSlot - 1) * SIDE_STEP;
        const row = sym.parkSide >= 0 ? "bottom" : "top";
        const colIdx = sym.parkSide < 0 ? 2 - sym.parkSlot : sym.parkSlot;

        let tx: number;
        let ty: number;
        let tz = 0;

        if (gridT > 0) {
          const dest =
            row === "top"
              ? { x: (colIdx - 1) * GRID_STEP, y: ROW_TOP_Y }
              : { x: (colIdx - 1) * GRID_STEP, y: ROW_BOTTOM_Y };
          const dly = 0.28 * sym.parkSlot;
          const span = 1 - dly;
          const u = span > 0 ? Math.max(0, Math.min(1, (gridT - dly) / span)) : 0;
          const e = u * u * (3 - 2 * u);
          tx = parkX + (dest.x - parkX) * e;
          ty = parkY + (dest.y - parkY) * e;
        } else if (parkT > 0) {
          let u = parkT;
          if (scrollingUp) {
            const dly = (2 - sym.parkSlot) * 0.28;
            const span = 1 - dly;
            const raw = span > 0 ? Math.max(0, Math.min(1, (parkT - (1 - parkT) * dly) / span)) : parkT;
            u = raw * raw * (3 - 2 * raw);
          }
          sym.parkOrbitX += (worldPt.x - sym.parkOrbitX) * 0.008;
          sym.parkOrbitY += (worldPt.y - sym.parkOrbitY) * 0.008;
          sym.parkOrbitZ += (worldPt.z - sym.parkOrbitZ) * 0.008;
          tx = sym.parkOrbitX + (parkX - sym.parkOrbitX) * u;
          ty = sym.parkOrbitY + (parkY - sym.parkOrbitY) * u;
          tz = sym.parkOrbitZ * (1 - u);
        } else {
          tx = worldPt.x;
          ty = worldPt.y;
          tz = worldPt.z;
        }

        const targetPos = new THREE.Vector3(tx, ty, tz);
        if (sym.introDone) {
          if (!sym.isHovered) {
            if (sym.returning) {
              sym.lerpT = Math.min(sym.lerpT + 0.045, 1);
              const e = sym.lerpT * sym.lerpT * (3 - 2 * sym.lerpT);
              sym.group.position.x += (targetPos.x - sym.group.position.x) * e * 0.12;
              sym.group.position.y += (targetPos.y - sym.group.position.y) * e * 0.12;
              sym.group.position.z += (targetPos.z - sym.group.position.z) * e * 0.12;
              if (
                (sym.group.position.x - targetPos.x) ** 2 +
                  (sym.group.position.y - targetPos.y) ** 2 <
                0.01
              ) {
                sym.returning = false;
                sym.group.position.copy(targetPos);
              }
            } else {
              sym.group.position.x += (targetPos.x - sym.group.position.x) * 0.055;
              sym.group.position.y += (targetPos.y - sym.group.position.y) * 0.055;
              sym.group.position.z += (targetPos.z - sym.group.position.z) * 0.055;
            }
          }
        } else {
          const tIntro = elapsed - sym.introDelay;
          if (tIntro < 0) {
            sym.group.visible = false;
          } else {
            sym.group.visible = true;
            const u = Math.min(tIntro / 1.4, 1);
            sym.group.position.lerpVectors(sym.introPos, targetPos, u * u * (3 - 2 * u));
            if (u >= 1) sym.introDone = true;
          }
        }

        if (sym.spinBoost > 1) {
          sym.spinBoost += (1 - sym.spinBoost) * 0.018;
          if (sym.spinBoost < 1.01) sym.spinBoost = 1;
        }
        sym.accRot.x += sym.spin.x * sym.spinBoost * dtSmooth;
        sym.accRot.y += sym.spin.y * sym.spinBoost * dtSmooth;
        sym.accRot.z += sym.spin.z * sym.spinBoost * dtSmooth;
        sym.group.rotation.x = sym.rotOffset.x + sym.accRot.x;
        sym.group.rotation.y = sym.rotOffset.y + sym.accRot.y;
        sym.group.rotation.z = sym.rotOffset.z + sym.accRot.z;

        const depthScale = 1 - (Math.sin(ang) + 1) * 0.11;
        const targetSc = isCompact
          ? (0.38 + gridT * -0.08) * (gridT > 0 ? 1 : depthScale)
          : ((w <= 1440 ? 0.82 : 1) + 0.15 * gridT) * (gridT > 0 ? 1 : depthScale);
        if (!sym.isHovered) {
          sym.group.scale.x += (targetSc - sym.group.scale.x) * 0.06;
          sym.group.scale.y += (targetSc - sym.group.scale.y) * 0.06;
          sym.group.scale.z += (targetSc - sym.group.scale.z) * 0.06;
        }
      });

      pLight1.position.set(
        18 * Math.sin(0.08 * elapsed),
        10 * Math.cos(0.06 * elapsed),
        12 * Math.cos(0.05 * elapsed) + 4
      );
      pLight2.position.set(
        18 * Math.cos(0.07 * elapsed),
        10 * Math.sin(0.09 * elapsed),
        12 * Math.sin(0.04 * elapsed) - 3
      );
      pLight3.position.set(
        14 * Math.sin(0.05 * elapsed),
        12 * Math.cos(0.07 * elapsed),
        10 * Math.sin(0.06 * elapsed) + 2
      );

      if (!isCompact) {
        const damp = 1 - parkT;
        rotZSmooth += (0.08 * mouseX * damp - rotZSmooth) * 0.05;
        rotXSmooth += (0.28 * mouseY * damp - rotXSmooth) * 0.05;
        orbitGroup.rotation.z = rotZSmooth;
        orbitGroup.rotation.x = rotXSmooth;
        orbitGroup.rotation.y = 0.025 * mouseX * damp;
        camera.position.x += (-0.25 * mouseX * damp - camera.position.x) * 0.04;
        camera.position.y += (1.2 * mouseY * damp - camera.position.y) * 0.04;
      }

      const tiltMag = Math.min(2.8 * Math.hypot(rotZSmooth, rotXSmooth), 1);
      [ringA, ringB].forEach((ring, ri) => {
        const baseY = ri === 0 ? yOff : -yOff;
        const rev = ri === 1;
        const pos = ring.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < 361; i++) {
          const ang = Math.PI + (i / 360) * Math.PI * 2 * (rev ? -1 : 1);
          const off = baseY * (1 - Math.cos(ang) * Math.cos(ang) * tiltMag);
          const pt = ellipsePt(ang, orbitCfg.rx, orbitCfg.ry);
          const r = rotateXZ(pt.x, pt.y + off, 0, orbitCfg.incX, orbitCfg.incZ);
          pos.setXYZ(i, r.x, r.y, r.z);
        }
        pos.needsUpdate = true;
        ring.position.y = 0;
      });
      ringC.position.y = 0;

      if (soundRef.current && wPlaying && wGain && wCtx) {
        const vol = 0.18 * Math.max(0, 1 - smoothstepRange(0.05, 0.2, g));
        wGain.gain.setTargetAtTime(vol, wCtx.currentTime, 0.3);
      }

      weldFX.update(dtSmooth);
      sparkCooldown -= dtSmooth;
      const fresh = ptrFresh && performance.now() - ptrTime < 180;
      let hitOrigin: THREE.Vector3 | null = null;
      let hitDests: THREE.Vector3[] | null = null;

      if ((sparkActive || fresh) && drawCount > 10 && ringCollapse < 0.05) {
        const sampled = [
          sampleRing(ringA, 80),
          sampleRing(ringB, 80),
          sampleRing(ringC, 80),
        ];
        let hitPt: (typeof sampled)[0][0] | null = null;
        let hitLine = -1;
        for (let li = 0; li < sampled.length; li++) {
          const pts = sampled[li];
          let best = Infinity;
          let cand: (typeof pts)[0] | null = null;
          for (let j = 0; j < pts.length - 1; j++) {
            const ax = pts[j].sx;
            const ay = pts[j].sy;
            const sx = pts[j + 1].sx - ax;
            const sy = pts[j + 1].sy - ay;
            const len2 = sx * sx + sy * sy;
            if (len2 < 0.001) continue;
            const u = Math.max(
              0,
              Math.min(1, ((ptrX - ax) * sx + (ptrY - ay) * sy) / len2)
            );
            const dx = ax + u * sx - ptrX;
            const dy = ay + u * sy - ptrY;
            const d2 = dx * dx + dy * dy;
            if (d2 < 64 && d2 < best) {
              best = d2;
              cand = {
                sx: ax + u * sx,
                sy: ay + u * sy,
                wx: pts[j].wx + u * (pts[j + 1].wx - pts[j].wx),
                wy: pts[j].wy + u * (pts[j + 1].wy - pts[j].wy),
                wz: pts[j].wz + u * (pts[j + 1].wz - pts[j].wz),
                t: pts[j].t,
              };
            }
          }
          if (cand) {
            hitPt = cand;
            hitLine = li;
            break;
          }
        }
        if (hitPt) {
          hitOrigin = new THREE.Vector3(hitPt.wx, hitPt.wy, hitPt.wz);
          const others = [0, 1, 2]
            .filter((i) => i !== hitLine)
            .sort(() => Math.random() - 0.5)
            .slice(0, Math.random() > 0.5 ? 1 : 2);
          const dests: THREE.Vector3[] = [];
          others.forEach((li) => {
            const pts = sampled[li];
            let best = Infinity;
            let bestP: (typeof pts)[0] | null = null;
            for (const pt of pts) {
              const d2 = (pt.sx - hitPt!.sx) ** 2 + (pt.sy - hitPt!.sy) ** 2;
              if (d2 < best) {
                best = d2;
                bestP = pt;
              }
            }
            if (bestP) dests.push(new THREE.Vector3(bestP.wx, bestP.wy, bestP.wz));
          });
          hitDests = dests.length ? dests : null;
        }
      }

      if (hitOrigin && hitDests && hitDests.length > 0) {
        sparkOrigin = hitOrigin;
        sparkDests = hitDests;
        if (!sparkActive) {
          sparkActive = true;
          sparkLeft = 5 + Math.floor(2 * Math.random());
          sparkTimer = 0;
          sparkCooldown = 0;
          sparkPlayed = false;
        }
      } else if (sparkActive) {
        sparkActive = false;
        if (!isTouchPtr) {
          sparkLeft = 0;
          sparkTimer = 0;
          sparkOrigin = null;
          sparkDests = null;
          sparkPlayed = false;
          weldFX.stopAll();
        }
      }

      if (sparkActive && sparkLeft > 0 && sparkCooldown <= 0 && sparkOrigin && sparkDests) {
        sparkTimer -= dtSmooth;
        if (sparkTimer <= 0) {
          if (weldFX.triggerAt(sparkOrigin, sparkDests, !sparkPlayed)) {
            if (!sparkPlayed) sparkPlayed = true;
            sparkLeft--;
            sparkTimer = 0.07;
            sparkCooldown = 0.035;
          }
        }
      }

      orbitGroup.updateMatrixWorld(true);
      ringA.updateMatrixWorld(true);
      ringB.updateMatrixWorld(true);
      ringC.updateMatrixWorld(true);
      renderer.render(scene, camera);
    };

    const onResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const nowCompact = w <= 768 || w < h;
      const changed = nowCompact !== isCompact;
      isCompact = nowCompact;
      camera.position.z = isCompact ? 18 : 28;
      applyLightingPreset();
      recalcLayout();
      renderer.setPixelRatio(
        window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio, 1.5)
      );
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (changed) {
        [ringA, ringB, ringC].forEach((r) => {
          orbitGroup.remove(r);
          r.geometry.dispose();
          (r.material as THREE.Material).dispose();
        });
        ringPulses.forEach((rp) =>
          rp.layers.forEach((l) => {
            orbitGroup.remove(l);
            l.geometry.dispose();
            (l.material as THREE.Material).dispose();
          })
        );
        ringA = makeRingLine(yOff, false);
        ringB = makeRingLine(-yOff, true);
        ringC = makeRingLine(0, false);
        ringPulses[0].layers = makePulseLayers(yOff, false);
        ringPulses[1].layers = makePulseLayers(-yOff, true);
        ringPulses[2].layers = makePulseLayers(0, false);
        ringPulses.forEach((rp, i) => {
          rp.refLine = [ringA, ringB, ringC][i];
          rp.layers.forEach((l) => orbitGroup.add(l));
        });
      }
      bindListHover();
    };

    window.addEventListener("resize", onResize);
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("mousemove", onDocMove);
      document.removeEventListener("mouseup", onDocUp);
      document.removeEventListener("pointermove", onPtrMove);
      document.removeEventListener("pointerleave", onPtrLeave);
      document.removeEventListener("pointerdown", onPtrTouchDown);
      document.removeEventListener("pointermove", onPtrTouchMove);
      document.removeEventListener("pointerup", onPtrTouchEnd);
      document.removeEventListener("pointercancel", onPtrTouchEnd);
      listListeners.forEach(({ el, enter, leave }) => {
        el.removeEventListener("mouseenter", enter);
        el.removeEventListener("mouseleave", leave);
      });
      gestureUnsubs.forEach((fn) => fn());
      weldFX.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material?.dispose();
        }
        const line = obj as THREE.Line;
        if (line.isLine || (obj as THREE.LineSegments).isLineSegments) {
          line.geometry?.dispose();
          if (Array.isArray(line.material)) line.material.forEach((m) => m.dispose());
          else line.material?.dispose();
        }
      });
      cubeTarget.dispose();
      renderer.dispose();
      if (wCtx) {
        wCtx.close().catch(() => {});
        wCtx = null;
        wSrc = null;
        wGain = null;
        wPlaying = false;
      }
      audioCtrlRef.current = { primeWoosh: () => {}, muteWoosh: () => {} };
    };
  }, [ready, getSmoothScroll, getScrollProgress]);

  useGSAP(
    () => {
      if (!ready || !canvasWrapRef.current) return;
      const st = ScrollTrigger.create({
        trigger: scopeRef.current,
        start: "top top",
        end: "bottom top",
        pin: canvasWrapRef.current,
        pinSpacing: false,
      });
      const refresh = () => st.refresh();
      const rafA = requestAnimationFrame(refresh);
      const onLoad = () => {
        refresh();
        requestAnimationFrame(refresh);
      };
      if (document.readyState === "complete") requestAnimationFrame(refresh);
      else window.addEventListener("load", onLoad, { once: true });

      let rafB = 0;
      const ro = new ResizeObserver(() => {
        if (st.progress > 0) {
          ro.disconnect();
          return;
        }
        cancelAnimationFrame(rafB);
        rafB = requestAnimationFrame(refresh);
      });
      ro.observe(document.body);

      return () => {
        cancelAnimationFrame(rafA);
        cancelAnimationFrame(rafB);
        window.removeEventListener("load", onLoad);
        ro.disconnect();
        st.kill();
      };
    },
    { scope: scopeRef, dependencies: [ready] }
  );

  useGSAP(
    () => {
      if (!ready || !sec3Ref.current) return;
      const stripes = stripesRef.current;
      gsap.set(stripes, { scaleY: 0, transformOrigin: "bottom" });

      const tl = gsap.timeline({
        scrollTrigger: {
          id: "sec-3",
          trigger: sec3Ref.current,
          start: "top top",
          end: ScrollTrigger.isTouch ? "+=150%" : "+=200%",
          pin: sec3Ref.current,
          pinSpacing: true,
          scrub: 0.6,
          anticipatePin: 1,
          onUpdate: (self) => {
            const threshold = window.innerWidth < 768 ? 0.5 : 0.7;
            pausedRef.current = self.progress >= threshold;
          },
        },
        defaults: { ease: "none" },
      });

      const nextEl = document.getElementById("services-orbit-scope-v2")
        ?.nextElementSibling as HTMLElement | null;
      if (nextEl) gsap.set(nextEl, { marginTop: "-100dvh" });

      const n = stripes.length;
      if (n > 0) {
        tl.addLabel("stripes_start");
        for (let i = 0; i < n; i++) {
          const at = ((0.3 * (n - 1 - i)) / (n - 1 || 1)) * 1;
          tl.to(stripes[i], { scaleY: 1, duration: 0.3, ease: "none" }, `stripes_start+=${at}`);
        }
        tl.to({}, { duration: 0.1 });
      }

      const st = tl.scrollTrigger;
      const refresh = () => st?.refresh();
      const rafA = requestAnimationFrame(refresh);
      const onLoad = () => {
        refresh();
        requestAnimationFrame(refresh);
      };
      if (document.readyState === "complete") requestAnimationFrame(refresh);
      else window.addEventListener("load", onLoad, { once: true });

      let rafB = 0;
      const ro = new ResizeObserver(() => {
        if (st && st.progress > 0) {
          ro.disconnect();
          return;
        }
        cancelAnimationFrame(rafB);
        rafB = requestAnimationFrame(refresh);
      });
      ro.observe(document.body);

      return () => {
        cancelAnimationFrame(rafA);
        cancelAnimationFrame(rafB);
        window.removeEventListener("load", onLoad);
        ro.disconnect();
        st?.kill();
      };
    },
    { scope: scopeRef, dependencies: [ready] }
  );

  return (
    <div
      id="services-orbit-scope-v2"
      className="services-orbit-scope relative min-h-dvh font-[Helvetica_Neue,Helvetica,Arial,sans-serif] text-[#e8e8e8] overflow-hidden"
      style={{ background: "#0a0a0a", color: TEXT_COLOR }}
      ref={scopeRef}
    >
      <div
        ref={canvasWrapRef}
        className="absolute top-0 left-0 w-full h-dvh z-0 isolate transform-[translateZ(0)] backface-hidden max-[768px]:contain-[layout_style] max-[768px]:transform-[translateZ(0)]"
      >
        <canvas
          ref={canvasRef}
          id="main-canvas-services-v2"
          className="block h-full w-full"
        />
      </div>

      <section className="sec-expertise relative z-1 flex min-h-dvh w-screen flex-col justify-center bg-transparent px-6 pt-12 pb-14 sm:px-10 sm:pt-12 sm:pb-14 contain-[layout_style] transform-[translateZ(0)] backface-hidden text-light-font">
        <div className="exp-top-label absolute top-30 left-0 tr__container w-full flex justify-center md:hidden">
          <BlurTextReveal
            as="span"
            text="✦ WHAT WE DO BEST"
            animationType="words"
            stagger={0.05}
            className="title block text-center"
          />
        </div>
        <div className="exp-left flex flex-col gap-4 justify-center items-center tr__container">
          <div className="exp-top-label hidden md:flex">
            <BlurTextReveal
              as="span"
              text="✦ WHAT WE DO BEST"
              animationType="words"
              stagger={0.05}
              className="title block text-center"
            />
          </div>
          <BlurTextReveal
            as="h1"
            text="Platform capabilities"
            animationType="chars"
            stagger={0.05}
            className="text-center"
          />
        </div>
        <div className="exp-bottom flex justify-center w-full md:max-w-160 4xl:max-w-150 text-center mx-auto mt-auto absolute bottom-40 md:bottom-14 left-1/2 -translate-x-1/2 tr__container">
          <FadeInOnScroll
            delay={0.5}
            start="top 100%"
            className="exp-services flex flex-col justify-center items-center"
          >
            <ul
              ref={listRef}
              className="srv-list flex justify-center flex-wrap gap-x-2 gap-y-1"
            >
              {SERVICE_LABELS.map((lbl, idx) => (
                <li
                  key={lbl}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  className="cursor-pointer title transition-colors duration-200"
                  style={{ color: hoveredIdx === idx ? TEXT_COLOR : "#666666" }}
                >
                  {lbl}
                </li>
              ))}
            </ul>
          </FadeInOnScroll>
        </div>
        <div className="flex items-center absolute bottom-14 left-0 w-full justify-center md:justify-end opacity-50 tr__container pointer-events-none banner-scroll">
          <ScrollDownIndicator />
        </div>
      </section>

      <section
        ref={sec2Ref}
        className="sec-focused relative z-1 flex min-h-dvh w-screen items-center bg-transparent contain-[layout_style] transform-[translateZ(0)]"
        id="sec2-v2"
      >
        <div className="foc-inner tr__container grid grid-cols-12 gap-6 text-light-font w-full">
          <div className="col-span-12 gap-20 flex flex-col items-center text-center">
            <BlurTextReveal
              as="h2"
              html="Six consumer platforms <br/>built for UAE leisure <br/>discovery and booking."
              animationType="words"
              stagger={0.08}
              className="foc-title w-full"
            />
            <div className="flex gap-10 foc-cta">
              <WordShiftButton
                text="Explore our platforms"
                href="/work"
                styleVars={{ buttonWrapperColor: "#D8D8D8" }}
              />
              <ContactCTA
                text="contact waltx"
                styleVars={{ buttonWrapperColor: "#D8D8D8" }}
              />
            </div>
          </div>
        </div>
      </section>

      <section
        ref={sec3Ref}
        className="sec-disciplines relative z-1 flex min-h-dvh w-screen items-center justify-center bg-transparent contain-[layout_style]"
        id="sec3-v2"
      >
        <div className="disc-inner flex w-full flex-col items-center justify-center gap-20">
          <Marquee gap={0} speed={0.8}>
            <div className="uppercase mrquee-text flex items-center">
              <span className="marquee-text-item">Discovery</span>
              {MARQUEE_PLUS}
              <span className="marquee-text-item">A.I.</span>
              {MARQUEE_PLUS}
              <span className="marquee-text-item">Booking</span>
              {MARQUEE_PLUS}
              <span className="marquee-text-item">Leisure</span>
              {MARQUEE_PLUS}
            </div>
          </Marquee>
          <div className="tr__container w-full absolute top-1/2 left-0 mt-20 lg:mt-37.5">
            <BlurTextReveal
              as="span"
              text="✦ Built and operated from Masdar City, Abu Dhabi."
              animationType="words"
              stagger={0.05}
              className="title block text-center"
            />
          </div>
        </div>
        <div className="absolute inset-0 pointer-events-none flex flex-col w-full h-full z-30">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              ref={(el) => {
                stripesRef.current[idx] = el;
              }}
              style={{
                flex: 1,
                width: "100%",
                marginTop: idx > 0 ? "-0.5px" : undefined,
                paddingBottom: "0.5px",
                backgroundColor: "#fff",
                transform: "scaleY(0)",
                transformOrigin: "bottom",
                willChange: "transform",
              }}
            />
          ))}
        </div>
      </section>

      <section
        ref={sec4Ref}
        aria-hidden="true"
        className="sec-orbit-anchor pointer-events-none relative z-1 block w-screen"
        style={{ height: 0 }}
        id="sec4-v2"
      />
    </div>
  );
}

export default ServicesOrbitHero;
