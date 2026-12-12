"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import WordShiftButton from "@/components/common/WordShiftButton";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import { useSiteSound } from "@/context/SiteSoundContext";
import { useTrionnSymbolAudio } from "@/hooks/useTrionnSymbolAudio";
import { getCanvasManager } from "@/lib/canvasManager";
import { useTransitionReady } from "@/lib/transitionEvents";

const SPARK_COLORS = [
  0xffffff, 0x88ddff, 0x44aaff, 0x0066ff, 0x00ccff, 0xaaddff, 0x0044cc,
];

const GLOW_LAYERS = [
  { color: 0x0033cc, maxOpacity: 0.12 },
  { color: 0x3399ff, maxOpacity: 0.25 },
  { color: 0x99ddff, maxOpacity: 0.45 },
];

const toSceneXY = (x: number, y: number) => ({
  x: (x - 116) * 0.0115,
  y: (54 - y) * 0.0115,
});

const PATHS_404 = [
  "M155.65 79.8667V65.8667L199.117 1.8667H215.117V2.6667L181.117 52.6667C179.784 54.6223 178.317 56.6223 176.717 58.6667C175.117 60.6223 173.339 62.6223 171.384 64.6667V67.8667H231.917V79.8667H155.65ZM202.85 105.867V73.8667H202.984V49.8667H216.584V73.8667H216.717V105.867H202.85Z",
  "M115.959 107.733C102.803 107.733 93.0254 102.978 86.6254 93.4667C80.2254 83.9556 77.0254 70.7556 77.0254 53.8667C77.0254 36.9778 80.2254 23.7778 86.6254 14.2667C93.0254 4.75556 102.803 0 115.959 0C129.203 0 138.981 4.75556 145.292 14.2667C151.692 23.7778 154.892 36.9778 154.892 53.8667C154.892 70.7556 151.692 83.9556 145.292 93.4667C138.981 102.978 129.203 107.733 115.959 107.733ZM115.959 95.7333C124.403 95.7333 130.492 92.2667 134.225 85.3333C138.048 78.3111 139.959 67.8222 139.959 53.8667C139.959 39.9111 138.048 29.4667 134.225 22.5333C130.492 15.5111 124.403 12 115.959 12C107.603 12 101.514 15.5111 97.6921 22.5333C93.8698 29.4667 91.9587 39.9111 91.9587 53.8667C91.9587 67.8222 93.8698 78.3111 97.6921 85.3333C101.514 92.2667 107.603 95.7333 115.959 95.7333Z",
  "M0 79.8667V65.8667L43.4667 1.8667H59.4667V2.6667L25.4667 52.6667C24.1333 54.6223 22.6667 56.6223 21.0667 58.6667C19.4667 60.6223 17.6889 62.6223 15.7333 64.6667V67.8667H76.2667V79.8667H0ZM47.2 105.867V73.8667H47.3333V49.8667H60.9333V73.8667H61.0667V105.867H47.2Z",
];

const isCmd = (s: string) => /^[a-zA-Z]$/.test(s);

interface Piece {
  mesh: THREE.Object3D & { _flash?: number; _flashActive?: boolean };
  explodeDir: THREE.Vector3;
  spinAxis: THREE.Vector3;
  spinSpeed: number;
  delay: number;
  shapeIdx: number;
  isEdge?: boolean;
}

function Scene404({ vibrateElementIds = [] }: { vibrateElementIds?: string[] }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const audio = useTrionnSymbolAudio();
  const { soundEnabled } = useSiteSound();
  const audioRef = useRef(audio);
  useEffect(() => {
    audioRef.current = audio;
  }, [audio]);
  const ready = useTransitionReady();

  useEffect(() => {
    if (!soundEnabled) {
      audio.setSoundEnabled(false);
      audio.stopAllSounds();
    } else {
      audio.setSoundEnabled(true);
      audio.autoStartWoosh();
    }
  }, [soundEnabled, audio]);

  useEffect(() => {
    if (!ready) return;
    const mount = mountRef.current;
    if (!mount) return;

    let touchResetTimer: ReturnType<typeof setTimeout> | undefined;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.width = width;
    overlayCanvas.height = height;
    const ctx2d = overlayCanvas.getContext("2d")!;
    const overlayTex = new THREE.CanvasTexture(overlayCanvas);
    overlayTex.minFilter = THREE.LinearFilter;
    overlayTex.magFilter = THREE.LinearFilter;
    overlayTex.generateMipmaps = false;

    const overlayScene = new THREE.Scene();
    const overlayCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const overlayMat = new THREE.MeshBasicMaterial({
      map: overlayTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const overlayQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), overlayMat);
    overlayQuad.renderOrder = 10000;
    overlayScene.add(overlayQuad);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x0c0c0c, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0c0c);

    const getLayout = () => {
      const aspect = width / Math.max(1, height);
      const shortH = height < 680;
      if (width > 1440) return { fov: 42, z: 6, sx: 1, x: 0, y: 0.62 };
      if (width >= 1180) return { fov: 42, z: 6.08, sx: 0.94, x: 0, y: 0.6 };
      if (width >= 900) return { fov: 42, z: 6.22, sx: 0.88, x: 0, y: 0.58 };
      if (width >= 720)
        return { fov: 42, z: 6.7, sx: aspect < 0.9 ? 0.76 : 0.82, x: 0, y: 0.56 };
      if (width >= 480)
        return { fov: 42, z: 7.45, sx: shortH ? 0.72 : 0.8, x: 0, y: 0.54 };
      return { fov: 42, z: shortH ? 8.2 : 7.85, sx: shortH ? 0.66 : 0.74, x: 0, y: 0.52 };
    };

    const layout0 = getLayout();
    const camera = new THREE.PerspectiveCamera(
      layout0.fov,
      width / height,
      0.1,
      200
    );
    camera.position.set(0, 0, layout0.z);

    scene.add(new THREE.AmbientLight(0x2a3040, 2.8));
    const addDir = (color: number, int: number, x: number, y: number, z: number) => {
      const l = new THREE.DirectionalLight(color, int);
      l.position.set(x, y, z);
      scene.add(l);
    };
    addDir(0xffffff, 1.6, 4, 5, 4);
    addDir(0x8899aa, 0.8, -4, 1, -2);
    addDir(0xccddee, 1.5, 0, -3, -5);
    addDir(0x8899aa, 1, -3, 2, 6);
    addDir(0xaabbcc, 1, 0, 8, 2);
    addDir(0x667788, 1.2, 0, 0, -8);
    addDir(0x667788, 1, -8, 0, 0);
    addDir(0x667788, 1, 8, 0, 0);
    addDir(0x667788, 1, 0, -8, 0);

    const pLight1 = new THREE.PointLight(0xff3300, 12, 22);
    pLight1.position.set(3, -1, 3);
    scene.add(pLight1);
    const pLight2 = new THREE.PointLight(0xff2200, 9, 20);
    pLight2.position.set(-3, 2, -2);
    scene.add(pLight2);
    const pLight3 = new THREE.PointLight(0xff5500, 6, 14);
    pLight3.position.set(0, 4, 3);
    scene.add(pLight3);

    const cubeTarget = new THREE.WebGLCubeRenderTarget(256, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const cubeCamera = new THREE.CubeCamera(0.1, 100, cubeTarget);
    scene.add(cubeCamera);

    const baseMat = new THREE.MeshPhysicalMaterial({
      color: 0x3a3d42,
      emissive: new THREE.Color(0x1a2030),
      emissiveIntensity: 0.15,
      metalness: 1,
      roughness: 0.08,
      transmission: 0.35,
      ior: 2.4,
      transparent: true,
      opacity: 0.88,
      reflectivity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMap: cubeTarget.texture,
      envMapIntensity: 3,
      side: THREE.DoubleSide,
    });

    const extrudeOpts = {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 1,
    };
    const edgeMat1 = new THREE.LineBasicMaterial({
      color: 0x363d4d,
      transparent: true,
      opacity: 0.08,
    });
    const edgeMat2 = new THREE.LineBasicMaterial({
      color: 0x363d4d,
      transparent: true,
      opacity: 0.05,
    });

    const group = new THREE.Group();
    const pieces: Piece[] = [];
    const shapes: { shape: THREE.Shape; shapeIdx: number }[] = [];

    const parsePath = (d: string) => {
      const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
      const out: THREE.Shape[] = [];
      let i = 0;
      let cmd = "";
      let cx = 0;
      let cy = 0;
      let sx = 0;
      let sy = 0;
      let cur: THREE.Shape | null = null;
      const move = (x: number, y: number) => {
        const pt = toSceneXY(x, y);
        const s = new THREE.Shape();
        s.moveTo(pt.x, pt.y);
        out.push(s);
        cur = s;
        cx = sx = x;
        cy = sy = y;
      };
      const getCur = (): THREE.Shape | null => out[out.length - 1] ?? cur;
      while (i < tokens.length) {
        if (isCmd(tokens[i])) cmd = tokens[i++];
        const low = cmd.toLowerCase();
        const rel = cmd === low;
        if (low === "m") {
          let x = parseFloat(tokens[i++]);
          let y = parseFloat(tokens[i++]);
          if (rel) {
            x += cx;
            y += cy;
          }
          move(x, y);
          cmd = rel ? "l" : "L";
        } else if (low === "l") {
          while (i < tokens.length && !isCmd(tokens[i])) {
            let x = parseFloat(tokens[i++]);
            let y = parseFloat(tokens[i++]);
            if (rel) {
              x += cx;
              y += cy;
            }
            const pt = toSceneXY(x, y);
            getCur()?.lineTo(pt.x, pt.y);
            cx = x;
            cy = y;
          }
        } else if (low === "h") {
          while (i < tokens.length && !isCmd(tokens[i])) {
            let x = parseFloat(tokens[i++]);
            if (rel) x += cx;
            const pt = toSceneXY(x, cy);
            getCur()?.lineTo(pt.x, pt.y);
            cx = x;
          }
        } else if (low === "v") {
          while (i < tokens.length && !isCmd(tokens[i])) {
            let y = parseFloat(tokens[i++]);
            if (rel) y += cy;
            const pt = toSceneXY(cx, y);
            getCur()?.lineTo(pt.x, pt.y);
            cy = y;
          }
        } else if (low === "c") {
          while (i < tokens.length && !isCmd(tokens[i])) {
            let x1 = parseFloat(tokens[i++]);
            let y1 = parseFloat(tokens[i++]);
            let x2 = parseFloat(tokens[i++]);
            let y2 = parseFloat(tokens[i++]);
            let x = parseFloat(tokens[i++]);
            let y = parseFloat(tokens[i++]);
            if (rel) {
              x1 += cx;
              y1 += cy;
              x2 += cx;
              y2 += cy;
              x += cx;
              y += cy;
            }
            const p1 = toSceneXY(x1, y1);
            const p2 = toSceneXY(x2, y2);
            const p3 = toSceneXY(x, y);
            getCur()?.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
            cx = x;
            cy = y;
          }
        } else if (low === "z") {
          getCur()?.closePath();
          cx = sx;
          cy = sy;
        } else {
          while (i < tokens.length && !isCmd(tokens[i])) i++;
        }
      }
      return out;
    };

    PATHS_404.forEach((d, idx) => {
      const parsed = parsePath(d);
      if (idx === 1 && parsed.length > 1) {
        const outer = parsed[0];
        outer.holes = parsed.slice(1).map((sub) => {
          const p = new THREE.Path();
          p.curves = sub.curves;
          p.currentPoint.copy(sub.currentPoint);
          return p;
        });
        shapes.push({ shape: outer, shapeIdx: idx });
      } else {
        parsed.forEach((s) => shapes.push({ shape: s, shapeIdx: idx }));
      }
    });

    shapes.forEach(({ shape, shapeIdx }) => {
      const geom = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      geom.computeBoundingBox();
      const center = new THREE.Vector3();
      geom.boundingBox!.getCenter(center);

      const pos = geom.attributes.position.array;
      const norm = geom.attributes.normal.array;
      const triCount = pos.length / 9;
      const buckets: Record<
        string,
        { tris: number[]; nx: number; ny: number; nz: number }
      > = {};

      for (let t = 0; t < triCount; t++) {
        const off = 9 * t;
        const nx = Math.round(10 * norm[off]) / 10;
        const ny = Math.round(10 * norm[off + 1]) / 10;
        const nz = Math.round(10 * norm[off + 2]) / 10;
        const key = `${nx},${ny},${nz}`;
        if (!buckets[key]) buckets[key] = { tris: [], nx, ny, nz };
        buckets[key].tris.push(t);
      }

      Object.values(buckets).forEach((b) => {
        if (!b.tris.length) return;
        const pArr: number[] = [];
        const nArr: number[] = [];
        let ax = 0;
        let ay = 0;
        let az = 0;
        b.tris.forEach((t) => {
          const off = 9 * t;
          for (let k = 0; k < 9; k++) {
            pArr.push(pos[off + k]);
            nArr.push(norm[off + k]);
          }
          ax += pos[off] + pos[off + 3] + pos[off + 6];
          ay += pos[off + 1] + pos[off + 4] + pos[off + 7];
          az += pos[off + 2] + pos[off + 5] + pos[off + 8];
        });
        const vCount = 3 * b.tris.length;
        ax /= vCount;
        ay /= vCount;
        az /= vCount;

        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pArr), 3));
        g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nArr), 3));
        const mesh = new THREE.Mesh(g, baseMat.clone());
        const dx = ax - center.x;
        const dy = ay - center.y;
        const dz = az - center.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const explodeDir = new THREE.Vector3(
          (dx / dist) * 0.6 + 0.4 * b.nx,
          (dy / dist) * 0.6 + 0.4 * b.ny,
          (dz / dist) * 0.6 + 0.4 * b.nz
        ).normalize();
        const spinAxis = new THREE.Vector3(
          Math.random() - 0.5,
          Math.random() - 0.5,
          Math.random() - 0.5
        ).normalize();
        group.add(mesh);
        pieces.push({
          mesh,
          explodeDir,
          spinAxis,
          spinSpeed: (Math.random() - 0.5) * 0.8,
          delay: 0.25 * Math.random(),
          shapeIdx,
        });
      });

      const edges = new THREE.EdgesGeometry(geom, 8);
      const ls1 = new THREE.LineSegments(edges, edgeMat1);
      group.add(ls1);
      pieces.push({
        mesh: ls1,
        explodeDir: new THREE.Vector3(),
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0,
        delay: 0,
        shapeIdx,
        isEdge: true,
      });

      const ls2 = new THREE.LineSegments(edges, edgeMat2);
      ls2.scale.set(1.004, 1.004, 1.004);
      group.add(ls2);
      pieces.push({
        mesh: ls2,
        explodeDir: new THREE.Vector3(),
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0,
        delay: 0,
        shapeIdx,
        isEdge: true,
      });
    });

    const applyLayout = () => {
      const l = getLayout();
      group.scale.set(l.sx, l.sx, l.sx);
      group.position.set(l.x, l.y, -(extrudeOpts.depth ?? 0.42) / 2);
    };
    applyLayout();
    scene.add(group);

    const bolts = Array.from({ length: 5 }, () => {
      const pts = new Float32Array(30);
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.BufferAttribute(pts, 3));
      geom.setDrawRange(0, 10);
      const mat = new THREE.LineBasicMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const line = new THREE.Line(geom, mat);
      line.renderOrder = 999;
      scene.add(line);

      const glowLines = GLOW_LAYERS.map((gl) => {
        const gPts = new Float32Array(30);
        const gGeom = new THREE.BufferGeometry();
        gGeom.setAttribute("position", new THREE.BufferAttribute(gPts, 3));
        gGeom.setDrawRange(0, 10);
        const gMat = new THREE.LineBasicMaterial({
          color: gl.color,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
        });
        const gLine = new THREE.Line(gGeom, gMat);
        gLine.renderOrder = 998;
        scene.add(gLine);
        return { line: gLine, pts: gPts };
      });

      const travelLight = new THREE.PointLight(0xaaccff, 0, 14);
      scene.add(travelLight);
      return { line, pts, glowLines, travelLight, life: 0, maxLife: 0, active: false };
    });

    audio.preloadSparkBuffer();
    audio.initHoverAudio();

    const state = {
      mouseX: 0,
      mouseY: 0,
      mouseScreenX: -9999,
      mouseScreenY: -9999,
      rotX: 0.3,
      rotY: 0.4,
      dragging: false,
      px: 0,
      py: 0,
      lineTime: 0,
      weldCooldown: 0,
      sparkHoverActive: false,
      sparkBurstLeft: 0,
      sparkSoundPlayed: false,
      sparkWasAway: true,
      introAmt: 1,
      holding: false,
      holdTime: 0,
      vibrateAmt: 0,
      vibratePhase: 0,
      clickBurst: 0,
      lineState: [{ prog: 0 }, { prog: 0 }, { prog: 0 }],
      pulses: [
        { line: 0, phase: 0, speed: 1.4, len: 0.03, active: false, rest: 0.5, dir: 1 },
        { line: 1, phase: 0, speed: 1.3, len: 0.03, active: false, rest: 2.2, dir: 1 },
        { line: 2, phase: 0, speed: 1.35, len: 0.03, active: false, rest: 4.1, dir: 1 },
      ],
      envReady: false,
      joinPlayed: false,
      hoveredMesh: null as THREE.Object3D | null,
      vibrateReset: false,
    };

    const tmpVec = new THREE.Vector3();
    const projectPoint = (v: THREE.Vector3) => {
      tmpVec.copy(v).applyMatrix4(group.matrixWorld);
      const wz = tmpVec.z;
      tmpVec.project(camera);
      return {
        x: ((tmpVec.x + 1) / 2) * overlayCanvas.width,
        y: ((-tmpVec.y + 1) / 2) * overlayCanvas.height,
        worldZ: wz,
      };
    };

    const buildLinePts = (
      x0: number,
      y0: number,
      cx: number,
      cy: number,
      x2: number,
      y2: number,
      seed: number
    ) => {
      const mx = 2 * cx - 0.5 * x0 - 0.5 * x2;
      const my = 2 * cy - 0.5 * y0 - 0.5 * y2;
      const pts: { x: number; y: number; t: number }[] = [];
      const len = Math.hypot(x2 - x0, y2 - y0) || 1;
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const u = 1 - t;
        const bx = u * u * x0 + 2 * u * t * mx + t * t * x2;
        const by = u * u * y0 + 2 * u * t * my + t * t * y2;
        const tx = 2 * (1 - t) * (mx - x0) + 2 * t * (x2 - mx);
        const ty = 2 * (1 - t) * (my - y0) + 2 * t * (y2 - my);
        const tl = Math.hypot(tx, ty) || 1;
        const nx = -ty / tl;
        const ny = tx / tl;
        const wave =
          (0.75 * Math.sin(0.38 * state.lineTime + 2.1 * seed + t * Math.PI * 1.1) +
            0.25 * Math.sin(0.19 * state.lineTime + 0.9 * seed + t * Math.PI * 1.9)) *
          Math.sin(t * Math.PI) *
          (0.01 * len);
        pts.push({ x: bx + nx * wave, y: by + ny * wave, t });
      }
      return pts;
    };

    const drawBaseLine = (
      pts: { x: number; y: number }[],
      alpha: number,
      prog: number,
      cx: number,
      cy: number,
      rad: number
    ) => {
      if (pts.length < 2) return;
      const mid = Math.floor(pts.length / 2);
      const span = Math.round((pts.length / 2) * prog);
      const minI = Math.max(0, mid - span);
      const maxI = Math.min(pts.length - 1, mid + span);

      const seg = (a: number, b: number) => {
        const p = pts[a];
        const dist = Math.hypot(p.x - cx, p.y - cy);
        ctx2d.globalAlpha =
          alpha * (1 - 0.84 * Math.max(0, 1 - dist / Math.max(1, rad)));
        ctx2d.beginPath();
        ctx2d.moveTo(pts[a].x, pts[a].y);
        ctx2d.lineTo(pts[b].x, pts[b].y);
        ctx2d.stroke();
      };

      ctx2d.save();
      ctx2d.lineCap = "round";
      ctx2d.lineJoin = "round";
      ctx2d.lineWidth = 0.85;
      ctx2d.strokeStyle = "rgba(58,70,88,1)";
      for (let i = mid; i > minI; i--) seg(i, i - 1);
      for (let i = mid; i < maxI; i++) seg(i, i + 1);
      ctx2d.restore();
    };

    const drawPulse = (
      pts: { x: number; y: number; t: number }[],
      phase: number,
      len: number
    ) => {
      if (pts.length < 2) return;
      const span = 1.4 * len;
      const activePts: { p: { x: number; y: number }; tRatio: number }[] = [];
      for (let i = 0; i < pts.length; i++) {
        const d = phase - pts[i].t;
        if (d >= 0 && d < span) activePts.push({ p: pts[i], tRatio: d / span });
      }
      if (activePts.length < 2) return;
      ctx2d.save();
      ctx2d.lineCap = "round";
      ctx2d.lineJoin = "round";
      for (let i = 0; i < activePts.length - 1; i++) {
        const r = activePts[i].tRatio;
        const fade = Math.pow(1 - r, 0.5);
        let red: number;
        let green: number;
        let blue: number;
        if (r < 0.45) {
          red = 255;
          green = Math.round(130 * (1 - (r / 0.45) * 0.7));
          blue = 0;
        } else {
          const k = Math.min(1, (r - 0.45) / 0.55);
          red = Math.round(140 * (1 - k));
          green = Math.round(150 + 50 * (1 - k));
          blue = 255;
        }
        ctx2d.beginPath();
        ctx2d.moveTo(activePts[i].p.x, activePts[i].p.y);
        ctx2d.lineTo(activePts[i + 1].p.x, activePts[i + 1].p.y);
        ctx2d.lineWidth = 0.8;
        ctx2d.strokeStyle = `rgb(${red},${green},${blue})`;
        ctx2d.globalAlpha = 0.95 * fade;
        ctx2d.stroke();
      }
      ctx2d.restore();
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const clock = new THREE.Clock();
    const hitMeshes = pieces
      .filter((p) => !p.isEdge)
      .map((p) => p.mesh as THREE.Mesh);
    let envFrame = 0;
    const getVibEls = () =>
      vibrateElementIds
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el));

    const manager = getCanvasManager();
    const entryId = manager.register(
      () => {
        const elapsed = clock.getElapsedTime();
        if (state.introAmt > 0.001) state.introAmt *= 0.975;
        else state.introAmt = 0;

        pointer.x = state.mouseX;
        pointer.y = state.mouseY;

        if (state.dragging) {
          group.rotation.x = state.rotX;
          group.rotation.y = state.rotY;
        } else {
          state.rotY += reducedMotion ? 0.0015 : 0.0042;
          state.rotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, state.rotX));
          group.rotation.x += (state.rotX + 0.22 * pointer.y - group.rotation.x) * 0.06;
          group.rotation.y += (state.rotY + 0.22 * pointer.x - group.rotation.y) * 0.06;
        }

        if (
          state.mouseScreenX !== -9999 &&
          state.mouseScreenY !== -9999 &&
          state.clickBurst < 0.05 &&
          state.introAmt < 0.08
        ) {
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(hitMeshes, false);
          const hit = hits.length > 0 ? (hits[0].object as Piece["mesh"]) : null;
          if (hit !== state.hoveredMesh) {
            if (hit) {
              hit._flash = 1;
              hit._flashActive = true;
              audioRef.current.playHoverBeep();
            }
            state.hoveredMesh = hit;
          }
        } else {
          state.hoveredMesh = null;
        }

        const vibEls = getVibEls();
        state.vibratePhase += 1.1;
        if (state.vibrateAmt > 0.01 && state.holding && state.holdTime < 0.7) {
          const vx = Math.sin(state.vibratePhase) * state.vibrateAmt * 2.5;
          const vy = Math.cos(1.3 * state.vibratePhase) * state.vibrateAmt * 1.5;
          vibEls.forEach((el) => {
            el.style.transition = "none";
            el.style.transform = `translate(${vx}px,${vy}px)`;
          });
          state.vibrateReset = false;
        }

        if (state.clickBurst > 0.01 && state.holdTime >= 0.7) {
          const bt = 0.8 * elapsed;
          vibEls.forEach((el, idx) => {
            const off = idx * ((2 * Math.PI) / Math.max(1, vibEls.length));
            const rx = Math.sin(bt + off) * state.clickBurst * 25;
            const ry = Math.cos(0.7 * bt + off) * state.clickBurst * 20;
            const rz = Math.sin(0.5 * bt + 1.3 * off) * state.clickBurst * 15;
            const tx = Math.sin(bt + off) * state.clickBurst * 30;
            const ty = Math.cos(0.6 * bt + off) * state.clickBurst * 20;
            el.style.transition = "none";
            el.style.transform = `perspective(600px) translate(${tx}px,${ty}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
          });
        } else if (!state.holding && state.clickBurst <= 0.01 && !state.vibrateReset) {
          vibEls.forEach((el) => {
            el.style.transition = "transform 0.7s cubic-bezier(0.25,0.46,0.45,0.94)";
            el.style.transform =
              "perspective(600px) translate(0px,0px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)";
          });
          state.vibrateReset = true;
        }

        if (state.holding) {
          state.holdTime += 1 / 60;
          state.vibrateAmt = 1;
          if (state.holdTime < 0.5) {
            state.clickBurst = 0;
          } else {
            if (state.clickBurst === 0) {
              audioRef.current.stopVibrateSound();
              audioRef.current.playExplodeSound();
              audioRef.current.startWooshSound();
            }
            state.vibrateAmt *= 0.88;
            state.clickBurst = Math.min(1, state.clickBurst + 0.02);
          }
        } else {
          state.vibrateAmt = Math.max(0, state.vibrateAmt - 0.08);
          state.clickBurst = Math.max(0, state.clickBurst - 0.025);
        }

        const burst = Math.max(state.clickBurst, state.introAmt);
        pieces.forEach((p) => {
          const t = Math.max(0, burst - p.delay);
          const dist = 5.5 * t;
          const phase = p.shapeIdx * ((2 * Math.PI) / 3);
          const fx = 0.012 * Math.sin(0.4 * elapsed + phase) * (1 - burst);
          const fy = 0.008 * Math.cos(0.35 * elapsed + phase) * (1 - burst);
          const fz = 0.006 * Math.sin(0.3 * elapsed + 1.5 * phase) * (1 - burst);
          const px = 0.008 * pointer.y * Math.cos(phase);
          const py = 0.008 * pointer.x * Math.sin(phase);
          const va = 0.018 * state.vibrateAmt * (1 - state.clickBurst);
          const vx = Math.sin(state.vibratePhase + 20 * p.delay) * va;
          const vy = Math.cos(1.3 * state.vibratePhase + 2 * p.shapeIdx) * va;

          p.mesh.position.set(
            p.explodeDir.x * dist + fx + px + vx,
            p.explodeDir.y * dist + fy + py + vy,
            p.explodeDir.z * dist + fz
          );
          p.mesh.rotation.x = p.spinAxis.x * p.spinSpeed * t * Math.PI;
          p.mesh.rotation.y = p.spinAxis.y * p.spinSpeed * t * Math.PI;
          p.mesh.rotation.z = p.spinAxis.z * p.spinSpeed * t * Math.PI;
        });

        pieces.forEach((p) => {
          if (p.isEdge) return;
          const m = p.mesh as THREE.Mesh & { _flash?: number; _flashActive?: boolean };
          if (!m._flashActive && !m._flash) return;
          const mat = m.material as THREE.MeshPhysicalMaterial;
          m._flash = 0.92 * (m._flash || 0);
          if (m._flash < 0.002) {
            m._flash = 0;
            m._flashActive = false;
          }
          const f = m._flash;
          mat.envMapIntensity = 3 + 1.6 * f;
          mat.roughness = Math.max(0.02, 0.08 - 0.06 * f);
          mat.clearcoatRoughness = Math.max(0.01, 0.05 - 0.035 * f);
          mat.emissiveIntensity = 0.15 + 0.1 * f;
          mat.transmission = 0.35 + 0.32 * f;
          mat.opacity = 0.88 - 0.16 * f;
        });

        pLight1.position.set(
          4 * Math.sin(0.6 * elapsed),
          2 * Math.cos(0.4 * elapsed),
          3 * Math.cos(0.5 * elapsed) + 2
        );
        pLight2.position.set(
          4 * Math.cos(0.5 * elapsed),
          2 * Math.sin(0.7 * elapsed),
          3 * Math.sin(0.3 * elapsed) - 1
        );

        group.visible = false;
        if (!state.envReady) {
          cubeCamera.update(renderer, scene);
          state.envReady = true;
        } else if (
          envFrame++ % 6 === 0 &&
          (state.clickBurst > 0.01 || state.dragging || state.holding)
        ) {
          cubeCamera.update(renderer, scene);
        }
        group.visible = true;

        renderer.render(scene, camera);
        ctx2d.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

        const cw = overlayCanvas.width;
        const ch = overlayCanvas.height;

        bolts.forEach((b) => {
          if (!b.active || b.life <= 0) return;
          const ratio = b.life / b.maxLife;
          const proj: { x: number; y: number }[] = [];
          for (let k = 0; k <= 9; k++) {
            const v = new THREE.Vector3(
              b.pts[3 * k],
              b.pts[3 * k + 1],
              b.pts[3 * k + 2]
            ).project(camera);
            proj.push({ x: (0.5 * v.x + 0.5) * cw, y: (-0.5 * v.y + 0.5) * ch });
          }
          if (proj.length < 2) return;
          [
            { blur: "8px", color: `rgba(40,120,255,${0.18 * ratio})`, lw: 6 },
            { blur: "4px", color: `rgba(100,180,255,${0.3 * ratio})`, lw: 3 },
            { blur: "1.5px", color: `rgba(200,230,255,${0.55 * ratio})`, lw: 1.5 },
          ].forEach(({ blur, color, lw }) => {
            ctx2d.save();
            ctx2d.filter = `blur(${blur})`;
            ctx2d.strokeStyle = color;
            ctx2d.lineWidth = lw;
            ctx2d.beginPath();
            ctx2d.moveTo(proj[0].x, proj[0].y);
            proj.slice(1).forEach((pt) => ctx2d.lineTo(pt.x, pt.y));
            ctx2d.stroke();
            ctx2d.restore();
          });
        });

        state.lineTime += 0.016;
        state.lineState.forEach((ls) => {
          if (ls.prog < 1 && state.introAmt < 0.25) {
            ls.prog = Math.min(1, ls.prog + 0.0205);
          }
        });

        const center2d = projectPoint(new THREE.Vector3(0, 0, 0));
        const fadeRad = Math.min(cw, ch) * (cw < 720 ? 0.2 : 0.13);
        const anchor = projectPoint(new THREE.Vector3(0, 0.08, 0.18));
        const lTop = buildLinePts(0, 0, anchor.x, anchor.y, cw, 0, 1);
        const lMid = buildLinePts(0, 0.5 * ch, anchor.x, anchor.y, cw, 0.5 * ch, 3);
        const lBot = buildLinePts(0, ch, anchor.x, anchor.y, cw, ch, 2);

        state.weldCooldown -= 0.016;
        if (state.lineState.every((ls) => ls.prog >= 0.995)) {
          const allLines = [lTop, lMid, lBot];
          let hitPt: { x: number; y: number } | null = null;
          let hitLineIdx = -1;

          for (let li = 0; li < allLines.length; li++) {
            const pts = allLines[li];
            for (let j = 0; j < pts.length - 1; j++) {
              const ax = pts[j].x;
              const ay = pts[j].y;
              const sx = pts[j + 1].x - ax;
              const sy = pts[j + 1].y - ay;
              const len2 = sx * sx + sy * sy;
              if (len2 < 0.001) continue;
              const projT = Math.max(
                0,
                Math.min(
                  1,
                  ((state.mouseScreenX - ax) * sx +
                    (state.mouseScreenY - ay) * sy) /
                    len2
                )
              );
              const dx = ax + projT * sx - state.mouseScreenX;
              const dy = ay + projT * sy - state.mouseScreenY;
              if (dx * dx + dy * dy < 196) {
                hitPt = { x: ax + projT * sx, y: ay + projT * sy };
                hitLineIdx = li;
                break;
              }
            }
            if (hitPt) break;
          }

          if (hitPt) {
            if (!state.sparkHoverActive && state.sparkWasAway) {
              state.sparkHoverActive = true;
              state.sparkBurstLeft = 5 + Math.floor(2 * Math.random());
              state.sparkSoundPlayed = false;
              state.sparkWasAway = false;
            }
            if (state.weldCooldown <= 0 && state.sparkBurstLeft > 0) {
              const unproject = (sx: number, sy: number) => {
                const ndcX = (sx / cw) * 2 - 1;
                const ndcY = -(sy / ch) * 2 + 1;
                const dir = new THREE.Vector3(ndcX, ndcY, 0.5)
                  .unproject(camera)
                  .sub(camera.position)
                  .normalize();
                return camera.position
                  .clone()
                  .add(dir.multiplyScalar(-camera.position.z / dir.z));
              };
              const origin3d = unproject(hitPt.x, hitPt.y);
              const others = [0, 1, 2]
                .filter((i) => i !== hitLineIdx)
                .sort(() => Math.random() - 0.5)
                .slice(0, Math.random() > 0.5 ? 1 : 2);
              const targets3d: THREE.Vector3[] = [];
              others.forEach((li) => {
                const pts = allLines[li];
                let bestDist = Infinity;
                let bestPt: { x: number; y: number } | null = null;
                for (let j = 0; j < pts.length; j++) {
                  const d2 =
                    (pts[j].x - hitPt!.x) ** 2 + (pts[j].y - hitPt!.y) ** 2;
                  if (d2 < bestDist) {
                    bestDist = d2;
                    bestPt = pts[j];
                  }
                }
                if (bestPt) targets3d.push(unproject(bestPt.x, bestPt.y));
              });

              if (targets3d.length > 0) {
                const playSnd = !state.sparkSoundPlayed;
                bolts.forEach((b) => {
                  const dest =
                    targets3d[Math.floor(Math.random() * targets3d.length)];
                  const end3d = {
                    x: dest.x + (Math.random() - 0.5) * 0.04,
                    y: dest.y + (Math.random() - 0.5) * 0.04,
                    z: dest.z + 0.06 + 0.08 * Math.random(),
                  };
                  const dx = end3d.x - origin3d.x;
                  const dy = end3d.y - origin3d.y;
                  const dz = end3d.z - origin3d.z;
                  const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
                  b.pts[0] = origin3d.x;
                  b.pts[1] = origin3d.y;
                  b.pts[2] = origin3d.z;
                  const nx = -dy / len;
                  const ny = dx / len;
                  const sign = Math.random() > 0.5 ? 1 : -1;
                  for (let k = 1; k <= 9; k++) {
                    const t = k / 9;
                    const j1 = Math.min(0.4 * len, 0.12) * Math.sin(t * Math.PI);
                    const j2 =
                      Math.min(0.18 * len, 0.06) * Math.sin(t * Math.PI) * sign;
                    b.pts[3 * k] =
                      origin3d.x + dx * t + (Math.random() - 0.5) * j1 + nx * j2;
                    b.pts[3 * k + 1] =
                      origin3d.y + dy * t + (Math.random() - 0.5) * j1 + ny * j2;
                    b.pts[3 * k + 2] =
                      origin3d.z + dz * t + (Math.random() - 0.5) * j1 * 0.3;
                  }
                  b.pts[27] = end3d.x;
                  b.pts[28] = end3d.y;
                  b.pts[29] = end3d.z;
                  b.line.geometry.attributes.position.array.set(b.pts);
                  b.line.geometry.attributes.position.needsUpdate = true;
                  (b.line.material as THREE.LineBasicMaterial).color.setHex(
                    SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]
                  );
                  b.glowLines.forEach((gl) => {
                    gl.line.geometry.attributes.position.array.set(b.pts);
                    gl.line.geometry.attributes.position.needsUpdate = true;
                  });
                  b.maxLife = 0.05 + 0.09 * Math.random();
                  b.life = b.maxLife;
                  b.active = true;
                });
                audioRef.current.playSparkSound({ sound: playSnd });
                state.weldCooldown = 0.04 + 0.06 * Math.random();
                if (!state.sparkSoundPlayed && audioRef.current.didSparkSoundStart()) {
                  state.sparkSoundPlayed = true;
                }
                state.sparkBurstLeft--;
                if (state.sparkBurstLeft <= 0) audioRef.current.stopSparkSound(0.05);
              }
            }
          } else {
            if (state.sparkHoverActive) audioRef.current.stopSparkSound(0.05);
            state.sparkHoverActive = false;
            state.sparkWasAway = true;
            state.sparkBurstLeft = 0;
            state.sparkSoundPlayed = false;
          }
        } else {
          if (state.sparkHoverActive) audioRef.current.stopSparkSound(0.05);
          state.sparkHoverActive = false;
          state.sparkWasAway = true;
          state.sparkBurstLeft = 0;
          state.sparkSoundPlayed = false;
        }

        drawBaseLine(lTop, 0.4, state.lineState[0].prog, center2d.x, center2d.y, fadeRad);
        drawBaseLine(lMid, 0.4, state.lineState[1].prog, center2d.x, center2d.y, fadeRad);
        drawBaseLine(lBot, 0.4, state.lineState[2].prog, center2d.x, center2d.y, fadeRad);

        const linesArr = [lTop, lMid, lBot];
        state.pulses.forEach((pulse, idx) => {
          if (pulse.active) {
            pulse.phase += pulse.dir * pulse.speed * 0.016;
            if (pulse.dir === 1) pulse.phase = Math.min(pulse.phase, 0.5 + pulse.len);
            else pulse.phase = Math.max(pulse.phase, 0.5 - pulse.len);
            if (
              pulse.dir === 1
                ? pulse.phase >= 0.5 + pulse.len
                : pulse.phase <= 0.5 - pulse.len
            ) {
              pulse.active = false;
              pulse.rest =
                1.5 + 2.5 * Math.abs(Math.sin(7.3 * state.lineTime + 3.1 * idx));
            }
            const pts = linesArr[pulse.line];
            if (pulse.dir === -1) {
              drawPulse(
                [...pts]
                  .reverse()
                  .map((pt, j) => ({ ...pt, t: j / (pts.length - 1) })),
                1 - pulse.phase,
                pulse.len
              );
            } else {
              drawPulse(pts, pulse.phase, pulse.len);
            }
          } else {
            pulse.rest -= 0.016;
            if (pulse.rest <= 0) {
              pulse.active = true;
              pulse.dir = Math.random() > 0.5 ? 1 : -1;
              pulse.phase = pulse.dir === 1 ? -pulse.len : 1 + pulse.len;
            }
          }
        });

        const nowSec = performance.now() / 1000;
        const depthFade = Math.max(0.15, Math.min(1, 1.5 * anchor.worldZ + 0.6));
        [
          { p: lTop[Math.floor(lTop.length / 2)], seed: 1, li: 0 },
          { p: lMid[Math.floor(lMid.length / 2)], seed: 2.3, li: 1 },
          { p: lBot[Math.floor(lBot.length / 2)], seed: 3.7, li: 2 },
        ].forEach(({ p, seed, li }) => {
          const pulse = state.pulses[li];
          const pBoost = pulse.active
            ? Math.max(
                0,
                1 -
                  (pulse.dir === 1
                    ? Math.max(0, 0.5 - (pulse.phase - pulse.len))
                    : Math.max(0, pulse.phase + pulse.len - 0.5)) /
                    0.18
              )
            : 0;
          const osc = (Math.sin(1.8 * nowSec + 2.1 * seed) + 1) / 2;
          ctx2d.save();
          ctx2d.globalAlpha = (0.65 + 0.25 * pBoost) * depthFade;
          ctx2d.fillStyle =
            pBoost > 0.3 ? "rgba(210,200,190,1)" : "rgba(170,170,170,1)";
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, 1.8 + 0.6 * pBoost, 0, 2 * Math.PI);
          ctx2d.fill();
          ctx2d.restore();

          const ringR = 4 + 3 * osc + 10 * pBoost;
          const ringOp =
            pBoost > 0.05 ? (0.12 + 0.25 * pBoost) * depthFade : (1 - osc) * 0.18 * depthFade;
          ctx2d.save();
          ctx2d.globalAlpha = 0.18 * ringOp * depthFade;
          ctx2d.strokeStyle = "rgba(180,190,200,1)";
          ctx2d.lineWidth = 1.5;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, ringR + 1, 0, 2 * Math.PI);
          ctx2d.stroke();
          ctx2d.globalAlpha = 0.6 * ringOp * depthFade;
          ctx2d.strokeStyle = "rgba(170,170,170,1)";
          ctx2d.lineWidth = 0.6;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, ringR, 0, 2 * Math.PI);
          ctx2d.stroke();
          ctx2d.restore();
        });

        overlayTex.needsUpdate = true;
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(overlayScene, overlayCam);
        renderer.autoClear = true;

        audioRef.current.sparkCooldownRef.current -= 0.016;
        bolts.forEach((b) => {
          if (!b.active) {
            (b.line.material as THREE.LineBasicMaterial).opacity = 0;
            b.glowLines.forEach((gl) => {
              (gl.line.material as THREE.LineBasicMaterial).opacity = 0;
            });
            b.travelLight.intensity = 0;
            return;
          }
          b.life -= 0.016;
          if (b.life <= 0) {
            b.active = false;
            (b.line.material as THREE.LineBasicMaterial).opacity = 0;
            b.glowLines.forEach((gl) => {
              (gl.line.material as THREE.LineBasicMaterial).opacity = 0;
            });
            b.travelLight.intensity = 0;
            return;
          }
          const ratio = b.life / b.maxLife;
          const flick = 0.7 + 0.3 * Math.random();
          (b.line.material as THREE.LineBasicMaterial).opacity = ratio * flick;
          b.glowLines.forEach((gl, gi) => {
            (gl.line.material as THREE.LineBasicMaterial).opacity =
              GLOW_LAYERS[gi].maxOpacity * ratio * flick;
          });
          const pIdx = 3 * Math.floor((1 - ratio) * 9);
          b.travelLight.position.set(
            b.pts[pIdx],
            b.pts[pIdx + 1],
            b.pts[pIdx + 2]
          );
          b.travelLight.intensity = (8 + 6 * Math.random()) * ratio;
        });

        const curAudio = audioRef.current;
        if (curAudio.soundEnabledRef.current && curAudio.audioCtxRef.current) {
          const targetVol = 0.07 + 0.93 * state.clickBurst;
          if (curAudio.wooshGainRef.current && curAudio.wooshNodeRef.current) {
            const v = curAudio.wooshGainRef.current.gain.value;
            curAudio.wooshGainRef.current.gain.setValueAtTime(
              v + (targetVol - v) * 0.05,
              curAudio.audioCtxRef.current.currentTime
            );
          } else if (targetVol > 0.01 && curAudio.wooshAutoStartedRef.current) {
            curAudio.autoStartWoosh();
          }
        }
      },
      true,
      "trionn-404"
    );

    let lastTouchMs = 0;
    const onMouseMove = (e: MouseEvent) => {
      if (performance.now() - lastTouchMs < 500) return;
      state.mouseX = (e.clientX / width) * 2 - 1;
      state.mouseY = -(2 * (e.clientY / height)) + 1;
      state.mouseScreenX = e.clientX;
      state.mouseScreenY = e.clientY;
      if (state.dragging) {
        state.rotY += (e.clientX - state.px) * 0.025;
        state.rotX += (e.clientY - state.py) * 0.025;
        state.rotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, state.rotX));
        state.px = e.clientX;
        state.py = e.clientY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      lastTouchMs = performance.now();
      if (touchResetTimer) clearTimeout(touchResetTimer);
      state.mouseScreenX = e.clientX;
      state.mouseScreenY = e.clientY;
      state.mouseX = (e.clientX / width) * 2 - 1;
      state.mouseY = -(2 * (e.clientY / height)) + 1;
      state.sparkHoverActive = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      lastTouchMs = performance.now();
      if (touchResetTimer) clearTimeout(touchResetTimer);
      state.mouseScreenX = e.clientX;
      state.mouseScreenY = e.clientY;
      state.mouseX = (e.clientX / width) * 2 - 1;
      state.mouseY = -(2 * (e.clientY / height)) + 1;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      lastTouchMs = performance.now();
      touchResetTimer = setTimeout(() => {
        state.mouseScreenX = -9999;
        state.mouseScreenY = -9999;
      }, 150);
    };

    const onCanvasMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        state.dragging = true;
        state.px = e.clientX;
        state.py = e.clientY;
      }
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement;
      if (
        target.id === "sound-toggle" ||
        target.closest("#sound-toggle") ||
        target.tagName === "A" ||
        target.closest("a") ||
        target.tagName === "BUTTON" ||
        target.closest("button")
      ) {
        return;
      }
      state.holding = true;
      state.holdTime = 0;
      state.vibrateAmt = 1;
      state.vibratePhase = 0;
      state.clickBurst = 0;
      state.joinPlayed = false;
      audioRef.current.startVibrateSound();
    };

    const onMouseUp = () => {
      state.dragging = false;
      state.holding = false;
      state.vibrateAmt = 0;
      getVibEls().forEach((el) => {
        el.style.transition = "transform 0.6s cubic-bezier(0.25,0.46,0.45,0.94)";
        el.style.transform = "translate(0px,0px) rotate(0deg)";
      });
      audioRef.current.stopVibrateSound();
      audioRef.current.stopExplodeSound();
      if (state.clickBurst >= 0.98 && !state.joinPlayed) {
        state.joinPlayed = true;
        audioRef.current.playJoinSound();
      }
    };

    const onFirstGesture = () => {
      if (audioRef.current.soundEnabledRef.current) {
        audioRef.current.autoStartWoosh();
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("mousedown", onCanvasMouseDown);
    renderer.domElement.addEventListener("contextmenu", onContext);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    ["mousedown", "touchstart", "mousemove", "scroll"].forEach((ev) =>
      document.addEventListener(ev, onFirstGesture, { once: true })
    );

    let resizeRaf = 0;
    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        width = window.innerWidth;
        height = window.innerHeight;
        const l = getLayout();
        camera.aspect = width / height;
        camera.fov = l.fov;
        camera.position.z = l.z;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(width, height);
        overlayCanvas.width = width;
        overlayCanvas.height = height;
        overlayTex.needsUpdate = true;
        applyLayout();
      });
    };
    window.addEventListener("resize", onResize);

    return () => {
      manager.unregister(entryId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("mousedown", onCanvasMouseDown);
      renderer.domElement.removeEventListener("contextmenu", onContext);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("resize", onResize);
      if (touchResetTimer) clearTimeout(touchResetTimer);
      cancelAnimationFrame(resizeRaf);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      overlayQuad.geometry.dispose();
      overlayMat.dispose();
      overlayTex.dispose();
      pieces.forEach((p) => {
        const obj = p.mesh as THREE.Mesh;
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      });
      audioRef.current.stopAllSounds();
      audioRef.current.audioCtxRef.current?.close().catch(() => {});
      audioRef.current.audioCtxRef.current = null;
      audioRef.current.hoverAudioCtxRef.current?.close().catch(() => {});
      audioRef.current.hoverAudioCtxRef.current = null;
    };
  }, [ready, vibrateElementIds]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-dvh z-0 pointer-events-none"
    />
  );
}

const VIBRATE_IDS = ["nav", "err-404-hold", "err-404-sub", "err-404-actions"];

export default function NotFound() {
  useEffect(() => {
    document.documentElement.classList.add("is-404");
    document.body.classList.add("is-404");
    return () => {
      document.documentElement.classList.remove("is-404");
      document.body.classList.remove("is-404");
    };
  }, []);

  return (
    <div id="hero-404" className="bg-[#0C0C0C] relative overflow-hidden h-dvh">
      <Scene404 vibrateElementIds={VIBRATE_IDS} />
      <section className="relative z-10 w-full h-dvh flex flex-col items-center justify-between text-center pt-20 pb-14 lg:pt-37.5 text-light-font mix-blend-difference pointer-events-none">
        <div className="tr__container mt-auto mb-[20dvh]">
          <div
            id="err-404-sub"
            className="pointer-events-auto max-w-90 lg:max-w-80 mx-auto"
          >
            <FadeInOnScroll delay={0.3}>
              <p className="small">
                The page you’re looking for may have been moved, refined, or no
                longer exists.
              </p>
            </FadeInOnScroll>
          </div>
          <div
            id="err-404-actions"
            className="pointer-events-auto flex items-center justify-center gap-6 sm:gap-10 mt-6 lg:mt-10"
          >
            <FadeInOnScroll delay={0.5}>
              <WordShiftButton
                text="back to home"
                href="/"
                label="Home"
                styleVars={{ buttonWrapperColor: "#D8D8D8" }}
              />
            </FadeInOnScroll>
            <FadeInOnScroll delay={0.6}>
              <WordShiftButton
                text="explore platforms"
                href="/work"
                label="Our Platforms"
                styleVars={{ buttonWrapperColor: "#D8D8D8" }}
              />
            </FadeInOnScroll>
          </div>
        </div>
        <div id="err-404-hold" className="pointer-events-auto hidden md:block">
          <BlurTextReveal
            as="span"
            html='hold to&nbsp;<img src="/images/blast-icon.svg" alt="blast" class="w-6 h-8 mx-0.5 inline-block middle"/>&nbsp;blast'
            animationType="words"
            stagger={0.05}
            className="title blast-icon"
            start="top bottom"
            delay={1.2}
          />
          <BlurTextReveal
            as="span"
            text="Dare ⚡ to touch the lines."
            animationType="words"
            stagger={0.05}
            className="title block -mt-1.5"
            start="top bottom"
            delay={1.2}
          />
        </div>
      </section>
    </div>
  );
}
