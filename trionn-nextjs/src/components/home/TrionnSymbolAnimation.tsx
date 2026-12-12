"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "lenis/react";
import { useSiteSound } from "@/context/SiteSoundContext";
import { useTrionnSymbolAudio } from "@/hooks/useTrionnSymbolAudio";
import { getCanvasManager } from "@/lib/canvasManager";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

const BOLT_COLORS = [
  0xffffff,
  0x88ddff,
  0x44aaff,
  0x0066ff,
  0x00ccff,
  0xaaddff,
  0x0044cc,
];

const BOLT_GLOW_LAYERS = [
  { color: 0x0033cc, maxOpacity: 0.12 },
  { color: 0x3399ff, maxOpacity: 0.25 },
  { color: 0x99ddff, maxOpacity: 0.45 },
];

const BOLT_TUBE_LAYERS = [
  { color: 0x000d33, radius: 0.1375, maxOpacity: 0.025 },
  { color: 0x001a66, radius: 0.09, maxOpacity: 0.05 },
  { color: 0x0033aa, radius: 0.055, maxOpacity: 0.08 },
  { color: 0x0055ee, radius: 0.03, maxOpacity: 0.13 },
  { color: 0x44aaff, radius: 0.01375, maxOpacity: 0.24 },
  { color: 0xbbddff, radius: 0.005, maxOpacity: 0.35 },
];

function buildShape(define: (s: THREE.Shape) => void) {
  const shape = new THREE.Shape();
  define(shape);
  return shape;
}

interface ShardItem {
  mesh: THREE.Mesh | THREE.LineSegments;
  explodeDir: THREE.Vector3;
  spinAxis: THREE.Vector3;
  spinSpeed: number;
  delay: number;
  shapeIdx: number;
  isEdge?: boolean;
}

interface SparkBolt {
  line: THREE.Line;
  pts: Float32Array;
  glowLines: { line: THREE.Line; pts: Float32Array }[];
  glowTubes: {
    group: THREE.Group;
    segments: THREE.Mesh[];
    material: THREE.MeshBasicMaterial;
    layer: (typeof BOLT_TUBE_LAYERS)[number];
  }[];
  travelLight: THREE.PointLight;
  life: number;
  maxLife: number;
  active: boolean;
}

export interface TrionnSymbolAnimationProps {
  vibrateElementIds?: string[];
}

export function TrionnSymbolAnimation({
  vibrateElementIds = [],
}: TrionnSymbolAnimationProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const s4WrapRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const vibrateElsRef = useRef<(HTMLElement | null)[]>([]);
  const visibleRef = useRef(true);
  const soundRef = useRef(false);
  const s3VisibleRef = useRef(false);
  const pastThresholdRef = useRef(false);
  const { soundEnabled } = useSiteSound();

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    vibrateElsRef.current = vibrateElementIds.map((id) =>
      document.getElementById(id)
    );
  }, [vibrateElementIds]);

  useEffect(() => {
    const s3 = document.getElementById("s3-text");
    if (!s3) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        s3VisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    io.observe(s3);
    return () => io.disconnect();
  }, []);

  const audio = useTrionnSymbolAudio();
  const scrollYRef = useRef(0);
  const taskIdRef = useRef<number | null>(null);

  useLenis(({ scroll }) => {
    scrollYRef.current = scroll;
  });

  const simRef = useRef({
    scrollProgress: 0,
    targetScrollProgress: 0,
    s4Amt: 0,
    targetS4Amt: 0,
    introAmt: 1,
    lastScroll: 0,
    lastNorm: 0,
    s4ty: 100,
    rotX: 0.3,
    rotY: 0.4,
    dragging: false,
    px: 0,
    py: 0,
    isHovered: false,
    hoverAmt: 0,
    clickBurst: 0,
    vibrateAmt: 0,
    vibratePhase: 0,
    holding: false,
    holdTime: 0,
    joinPlayed: false,
    mouseX: 0,
    mouseY: 0,
    mouseScreenX: -9999,
    mouseScreenY: -9999,
    isTouchPointer: false,
    lineTime: 0,
    weldCooldown: 0,
    touchY: 0,
    scene: null as THREE.Scene | null,
    camera: null as THREE.PerspectiveCamera | null,
    renderer: null as THREE.WebGLRenderer | null,
    group: null as THREE.Group | null,
    cubeCamera: null as THREE.CubeCamera | null,
    cubeRT: null as THREE.WebGLCubeRenderTarget | null,
    particles: [] as ShardItem[],
    p1: null as THREE.PointLight | null,
    p2: null as THREE.PointLight | null,
    bolts: [] as SparkBolt[],
    lineCanvas: null as HTMLCanvasElement | null,
    lctx: null as CanvasRenderingContext2D | null,
    smoothUndrawAmt: 0,
    sparkHoverActive: false,
    sparkBurstLeft: 0,
    sparkSoundPlayed: false,
    sparkWasAway: true,
    lineState: [{ prog: 0 }, { prog: 0 }, { prog: 0 }],
    pulses: [
      { line: 0, phase: 0, speed: 1.4, len: 0.03, active: false, rest: 0.5, dir: 1 },
      { line: 1, phase: 0, speed: 1.3, len: 0.03, active: false, rest: 2.2, dir: 1 },
      { line: 2, phase: 0, speed: 1.35, len: 0.03, active: false, rest: 4.1, dir: 1 },
    ],
    envReady: false,
    clock: null as THREE.Clock | null,
    hoveredMesh: null as THREE.Mesh | null,
    _canvasCleared: false,
    _vibrateReset: false,
    _lastTy: -999,
    _lastScrollHintOpacity: "1",
  });

  const transitionReady = useTransitionReady();

  useEffect(() => {
    if (!transitionReady) return;
    const state = simRef.current;
    const container = wrapRef.current;
    if (!container) return;

    let touchTimeout: ReturnType<typeof setTimeout> | undefined;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const getDpr = () => Math.min(window.devicePixelRatio || 1, vw < 768 ? 1 : 1.5);
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const lineCanvas = document.createElement("canvas");
    lineCanvas.width = vw;
    lineCanvas.height = vh;
    state.lineCanvas = lineCanvas;
    state.lctx = lineCanvas.getContext("2d");

    const lineTex = new THREE.CanvasTexture(lineCanvas);
    lineTex.minFilter = THREE.LinearFilter;
    lineTex.magFilter = THREE.LinearFilter;
    lineTex.generateMipmaps = false;

    const overlayScene = new THREE.Scene();
    const overlayCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const overlayMat = new THREE.MeshBasicMaterial({
      map: lineTex,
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
    renderer.setSize(vw, vh);
    renderer.setPixelRatio(getDpr());
    renderer.setClearColor(0x0c0c0c, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);
    state.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0c0c);
    state.scene = scene;

    const getCameraLayout = () => {
      if (vw > 1440) return { fov: 42, z: 6, sx: 1, x: 0, y: 0 };
      if (vw >= 1024) return { fov: 40, z: 6.28, sx: 0.9, x: 0, y: -0.02 };
      if (vw >= 768) return { fov: 38, z: 7.55, sx: 0.84, x: 0, y: -0.035 };
      return { fov: 36, z: 9.35, sx: 0.74, x: 0, y: -0.055 };
    };

    const camCfg = getCameraLayout();
    const camera = new THREE.PerspectiveCamera(camCfg.fov, vw / vh, 0.1, 200);
    camera.position.set(0, 0, camCfg.z);
    state.camera = camera;

    scene.add(new THREE.AmbientLight(0x2a3040, 2.8));
    const addDirLight = (col: number, int: number, x: number, y: number, z: number) => {
      const l = new THREE.DirectionalLight(col, int);
      l.position.set(x, y, z);
      scene.add(l);
    };
    addDirLight(0xffffff, 1.6, 4, 5, 4);
    addDirLight(0x8899aa, 0.8, -4, 1, -2);
    addDirLight(0xccddee, 1.5, 0, -3, -5);
    addDirLight(0x8899aa, 1, -3, 2, 6);
    addDirLight(0xaabbcc, 1, 0, 8, 2);
    addDirLight(0x667788, 1.2, 0, 0, -8);
    addDirLight(0x667788, 1, -8, 0, 0);
    addDirLight(0x667788, 1, 8, 0, 0);
    addDirLight(0x667788, 1, 0, -8, 0);

    const p1 = new THREE.PointLight(0xff3300, 12, 22);
    p1.position.set(3, -1, 3);
    scene.add(p1);
    const p2 = new THREE.PointLight(0xff2200, 9, 20);
    p2.position.set(-3, 2, -2);
    scene.add(p2);
    const p3 = new THREE.PointLight(0xff5500, 6, 14);
    p3.position.set(0, 4, 3);
    scene.add(p3);
    state.p1 = p1;
    state.p2 = p2;

    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(600);
    for (let i = 0; i < 600; i++) dustPos[i] = (Math.random() - 0.5) * 20;
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xff3300,
        size: 0.022,
        transparent: true,
        opacity: 0.35,
      })
    );
    dust.visible = vw >= 768;
    scene.add(dust);

    const cubeRT = new THREE.WebGLCubeRenderTarget(256, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const cubeCamera = new THREE.CubeCamera(0.1, 100, cubeRT);
    scene.add(cubeCamera);
    state.cubeCamera = cubeCamera;
    state.cubeRT = cubeRT;

    const baseMaterial = new THREE.MeshPhysicalMaterial({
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
      envMap: cubeRT.texture,
      envMapIntensity: 3,
      side: THREE.DoubleSide,
    });

    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 1,
    };
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x363e4d,
      transparent: true,
      opacity: 0.08,
    });
    const outerEdgeMat = new THREE.LineBasicMaterial({
      color: 0x363e4d,
      transparent: true,
      opacity: 0.05,
    });

    const symbolGroup = new THREE.Group();
    state.group = symbolGroup;
    const shards: ShardItem[] = [];

    const syncGroupTransform = () => {
      const cfg = getCameraLayout();
      const depth = extrudeOpts.depth ?? 0.42;
      symbolGroup.scale.set(cfg.sx, cfg.sx, cfg.sx);
      symbolGroup.position.set(cfg.x, cfg.y, -depth / 2);
    };

    const trionnShapes = [
      buildShape((s) => {
        s.moveTo(-0.140182, -0.2239285);
        s.bezierCurveTo(-0.1261855, -0.2239285, -0.113243, -0.2163645, -0.106392, -0.204135);
        s.lineTo(-0.0132215, -0.038037);
        s.bezierCurveTo(0.001271, -0.0121985, -0.0174065, 0.0196695, -0.047027, 0.0196695);
        s.lineTo(-0.4300165, 0.0196695);
        s.bezierCurveTo(-0.4598385, 0.0196695, -0.478485, 0.0519715, -0.4635585, 0.07781);
        s.lineTo(0.1073065, 1.065563);
        s.bezierCurveTo(0.114111, 1.0773585, 0.114235, 1.0918665, 0.1076165, 1.1037705);
        s.lineTo(0.013516, 1.2732165);
        s.bezierCurveTo(-0.001116, 1.2995355, -0.0388585, 1.299861, -0.053909, 1.2737745);
        s.lineTo(-0.7673585, 0.039029);
        s.bezierCurveTo(-0.774287, 0.0270475, -0.78709, 0.0196695, -0.8009315, 0.0196695);
        s.lineTo(-1.2267785, 0.0196695);
        s.bezierCurveTo(-1.2403875, 0.0196695, -1.2530045, 0.0125395, -1.2600105, 0.000868);
        s.lineTo(-1.359753, -0.16523);
        s.bezierCurveTo(-1.375253, -0.191053, -1.356653, -0.2239285, -1.3265365, -0.2239285);
        s.lineTo(-0.140182, -0.2239285);
        s.closePath();
      }),
      buildShape((s) => {
        s.moveTo(0.655185, 0.5729575);
        s.bezierCurveTo(0.648272, 0.584908, 0.648241, 0.5996175, 0.6551075, 0.611599);
        s.lineTo(0.8809425, 1.005919);
        s.bezierCurveTo(0.887685, 1.0176835, 0.887778, 1.0321295, 0.8811905, 1.043987);
        s.lineTo(0.787028, 1.213526);
        s.bezierCurveTo(0.772396, 1.239845, 0.7346535, 1.2401705, 0.7195875, 1.2140995);
        s.lineTo(0.130789, 0.1955945);
        s.bezierCurveTo(0.123876, 0.183644, 0.123845, 0.1689035, 0.1307425, 0.156922);
        s.lineTo(0.2290435, -0.014322);
        s.bezierCurveTo(0.243939, -0.0402845, 0.281418, -0.040269, 0.2962825, -0.0142755);
        s.lineTo(0.470022, 0.2892765);
        s.bezierCurveTo(0.4848865, 0.315239, 0.522319, 0.3152855, 0.5372455, 0.2893385);
        s.lineTo(1.107289, -0.7013285);
        s.bezierCurveTo(1.1142175, -0.713341, 1.1270205, -0.72075, 1.1408775, -0.72075);
        s.lineTo(1.335604, -0.7207655);
        s.bezierCurveTo(1.365426, -0.720781, 1.384088, -0.6884635, 1.369146, -0.662625);
        s.lineTo(0.655185, 0.5729575);
        s.closePath();
      }),
      buildShape((s) => {
        s.moveTo(0.2825805, -0.599881);
        s.bezierCurveTo(0.2973675, -0.625704, 0.2787055, -0.6578665, 0.2489455, -0.6578665);
        s.lineTo(-0.900178, -0.6578665);
        s.bezierCurveTo(-0.9137715, -0.6578665, -0.9263885, -0.665012, -0.9333945, -0.676668);
        s.lineTo(-1.033137, -0.8427815);
        s.bezierCurveTo(-1.0486525, -0.8686045, -1.030037, -0.9014645, -0.9999205, -0.9014645);
        s.lineTo(0.433659, -0.9014645);
        s.bezierCurveTo(0.4475625, -0.9014645, 0.460412, -0.90892, 0.4673095, -0.92101);
        s.lineTo(0.691486, -1.31347);
        s.bezierCurveTo(0.6983835, -1.3255445, 0.7112175, -1.333, 0.7251365, -1.333);
        s.lineTo(0.9199715, -1.333);
        s.bezierCurveTo(0.9497625, -1.333, 0.968409, -1.3007755, 0.9535755, -1.2749525);
        s.lineTo(0.361491, -0.2442025);
        s.bezierCurveTo(0.3545625, -0.232159, 0.3417595, -0.22475, 0.327887, -0.22475);
        s.lineTo(0.1348655, -0.22475);
        s.bezierCurveTo(0.1051055, -0.22475, 0.0864435, -0.2569125, 0.1012305, -0.2827355);
        s.lineTo(0.2825805, -0.599881);
        s.closePath();
      }),
    ];

    trionnShapes.forEach((shape, shapeIdx) => {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      geo.computeBoundingBox();
      const center = new THREE.Vector3();
      geo.boundingBox!.getCenter(center);

      const posArr = geo.attributes.position.array;
      const normArr = geo.attributes.normal.array;
      const triCount = posArr.length / 9;
      const groups: Record<string, { tris: number[]; nx: number; ny: number; nz: number }> = {};

      for (let i = 0; i < triCount; i++) {
        const idx = 9 * i;
        const nx = Math.round(10 * normArr[idx]) / 10;
        const ny = Math.round(10 * normArr[idx + 1]) / 10;
        const nz = Math.round(10 * normArr[idx + 2]) / 10;
        const key = `${nx},${ny},${nz}`;
        if (!groups[key]) groups[key] = { tris: [], nx, ny, nz };
        groups[key].tris.push(i);
      }

      Object.values(groups).forEach((grp) => {
        if (!grp.tris.length) return;
        const gPos: number[] = [];
        const gNorm: number[] = [];
        let cx = 0;
        let cy = 0;
        let cz = 0;

        grp.tris.forEach((tIdx) => {
          const base = 9 * tIdx;
          for (let k = 0; k < 9; k++) {
            gPos.push(posArr[base + k]);
            gNorm.push(normArr[base + k]);
          }
          cx += posArr[base] + posArr[base + 3] + posArr[base + 6];
          cy += posArr[base + 1] + posArr[base + 4] + posArr[base + 7];
          cz += posArr[base + 2] + posArr[base + 5] + posArr[base + 8];
        });

        const vCount = 3 * grp.tris.length;
        cx /= vCount;
        cy /= vCount;
        cz /= vCount;

        const shardGeo = new THREE.BufferGeometry();
        shardGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(gPos), 3));
        shardGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(gNorm), 3));
        const shardMesh = new THREE.Mesh(shardGeo, baseMaterial.clone());

        const dx = cx - center.x;
        const dy = cy - center.y;
        const dz = cz - center.z;
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

        symbolGroup.add(shardMesh);
        shards.push({
          mesh: shardMesh,
          explodeDir: new THREE.Vector3(
            (dx / len) * 0.6 + 0.4 * grp.nx,
            (dy / len) * 0.6 + 0.4 * grp.ny,
            (dz / len) * 0.6 + 0.4 * grp.nz
          ).normalize(),
          spinAxis: new THREE.Vector3(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5
          ).normalize(),
          spinSpeed: (Math.random() - 0.5) * 0.8,
          delay: 0.25 * Math.random(),
          shapeIdx,
        });
      });

      const edges = new THREE.EdgesGeometry(geo, 8);
      const innerWire = new THREE.LineSegments(edges, edgeMat);
      symbolGroup.add(innerWire);
      shards.push({
        mesh: innerWire,
        explodeDir: new THREE.Vector3(0, 0, 0),
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0,
        delay: 0,
        shapeIdx,
        isEdge: true,
      });

      const outerWire = new THREE.LineSegments(edges, outerEdgeMat);
      outerWire.scale.set(1.004, 1.004, 1.004);
      symbolGroup.add(outerWire);
      shards.push({
        mesh: outerWire,
        explodeDir: new THREE.Vector3(0, 0, 0),
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0,
        delay: 0,
        shapeIdx,
        isEdge: true,
      });
    });

    state.particles = shards;
    scene.add(symbolGroup);
    syncGroupTransform();

    // Electric bolts
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const upVec = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < 5; i++) {
      const pts = new Float32Array(30);
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
      bGeo.setDrawRange(0, 10);
      const bMat = new THREE.LineBasicMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const bLine = new THREE.Line(bGeo, bMat);
      bLine.renderOrder = 999;
      scene.add(bLine);

      const glowLines = BOLT_GLOW_LAYERS.map((layer) => {
        const gPts = new Float32Array(30);
        const gGeo = new THREE.BufferGeometry();
        gGeo.setAttribute("position", new THREE.BufferAttribute(gPts, 3));
        gGeo.setDrawRange(0, 10);
        const gMat = new THREE.LineBasicMaterial({
          color: layer.color,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const gLine = new THREE.Line(gGeo, gMat);
        gLine.renderOrder = 998;
        scene.add(gLine);
        return { line: gLine, pts: gPts };
      });

      const glowTubes = BOLT_TUBE_LAYERS.map((layer) => {
        const mat = new THREE.MeshBasicMaterial({
          color: layer.color,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const segGeo = new THREE.CylinderGeometry(layer.radius, layer.radius, 1, 16, 1, true);
        const grp = new THREE.Group();
        grp.renderOrder = 996;
        grp.visible = false;
        const segments: THREE.Mesh[] = [];
        for (let s = 0; s < 9; s++) {
          const seg = new THREE.Mesh(segGeo, mat);
          seg.renderOrder = 996;
          seg.visible = false;
          grp.add(seg);
          segments.push(seg);
        }
        scene.add(grp);
        return { group: grp, segments, material: mat, layer };
      });

      const travelLight = new THREE.PointLight(0xaaccff, 0, 14);
      scene.add(travelLight);

      state.bolts.push({
        line: bLine,
        pts,
        glowLines,
        glowTubes,
        travelLight,
        life: 0,
        maxLife: 0,
        active: false,
      });
    }

    audio.preloadSparkBuffer();
    audio.initHoverAudio();

    const anchor1 = new THREE.Vector3(-0.59, 0.1, 0.21);
    const anchor2 = new THREE.Vector3(0.28, -0.85, 0.21);
    const anchor3 = new THREE.Vector3(0.54, 0.48, 0.21);
    const projVec = new THREE.Vector3();

    const projectAnchor = (v: THREE.Vector3) => {
      projVec.copy(v).applyMatrix4(symbolGroup.matrixWorld);
      const worldZ = projVec.z;
      projVec.project(camera);
      return {
        x: ((projVec.x + 1) / 2) * lineCanvas.width,
        y: ((-projVec.y + 1) / 2) * lineCanvas.height,
        worldZ,
      };
    };

    const sampleLineCurve = (
      x0: number,
      y0: number,
      cx: number,
      cy: number,
      x1: number,
      y1: number,
      seed: number
    ) => {
      const mx = 2 * cx - 0.5 * x0 - 0.5 * x1;
      const my = 2 * cy - 0.5 * y0 - 0.5 * y1;
      const pts: { x: number; y: number; t: number }[] = [];
      const dist = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2) || 1;
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const u = 1 - t;
        const bx = u * u * x0 + 2 * u * t * mx + t * t * x1;
        const by = u * u * y0 + 2 * u * t * my + t * t * y1;
        const tx = 2 * u * (mx - x0) + 2 * t * (x1 - mx);
        const ty = 2 * u * (my - y0) + 2 * t * (y1 - my);
        const tl = Math.sqrt(tx * tx + ty * ty) || 1;
        const nx = -ty / tl;
        const ny = tx / tl;
        const wave =
          (0.75 * Math.sin(0.38 * state.lineTime + 2.1 * seed + t * Math.PI * 1.1) +
            0.25 * Math.sin(0.19 * state.lineTime + 0.9 * seed + t * Math.PI * 1.9)) *
          Math.sin(t * Math.PI) *
          (0.01 * dist);
        pts.push({ x: bx + nx * wave, y: by + ny * wave, t });
      }
      return pts;
    };

    const drawBaseLine = (
      ctx: CanvasRenderingContext2D,
      pts: { x: number; y: number }[],
      alpha: number,
      weight: number,
      prog: number,
      undraw: number,
      centerX: number,
      centerY: number,
      fadeR: number
    ) => {
      if (pts.length < 2) return;
      const total = pts.length;
      const mid = Math.floor(total / 2);
      const halfDraw = Math.round((total / 2) * prog);
      const halfUndraw = Math.round((total / 2) * undraw);
      const iMin = Math.max(0, mid - halfDraw + halfUndraw);
      const iMax = Math.min(total - 1, mid + halfDraw - halfUndraw);

      const strokeSeq = (seq: number[]) => {
        for (let i = 0; i < seq.length - 1; i++) {
          const pt = pts[seq[i]];
          const dx = pt.x - centerX;
          const dy = pt.y - centerY;
          const radial = 1 - 0.65 * Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / fadeR);
          ctx.globalAlpha = alpha * radial * weight;
          ctx.beginPath();
          ctx.moveTo(pts[seq[i]].x, pts[seq[i]].y);
          ctx.lineTo(pts[seq[i + 1]].x, pts[seq[i + 1]].y);
          ctx.stroke();
        }
      };

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = "rgba(58,70,88,1)";
      if (iMin < mid) {
        const seq: number[] = [];
        for (let i = mid; i >= iMin; i--) seq.push(i);
        strokeSeq(seq);
      }
      if (mid < iMax) {
        const seq: number[] = [];
        for (let i = mid; i <= iMax; i++) seq.push(i);
        strokeSeq(seq);
      }
      ctx.restore();
    };

    const drawPulseOnLine = (
      ctx: CanvasRenderingContext2D,
      pts: { x: number; y: number; t: number }[],
      phase: number,
      len: number,
      opacity: number
    ) => {
      if (pts.length < 2) return;
      const span = 1.4 * len;
      const tail: { p: { x: number; y: number; t: number }; ratio: number }[] = [];
      for (let i = 0; i < pts.length; i++) {
        const dt = phase - pts[i].t;
        if (dt >= 0 && dt < span) tail.push({ p: pts[i], ratio: dt / span });
      }
      if (tail.length < 2) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < tail.length - 1; i++) {
        const ratio = tail[i].ratio;
        const intensity = Math.pow(1 - ratio, 0.5);
        let r: number;
        let g: number;
        let b: number;
        if (ratio < 0.45) {
          r = 255;
          g = Math.round(130 * (1 - (ratio / 0.45) * 0.7));
          b = 0;
        } else {
          const f = Math.min(1, (ratio - 0.45) / 0.55);
          r = Math.round(140 * (1 - f));
          g = Math.round(150 + 50 * (1 - f));
          b = 255;
        }
        ctx.beginPath();
        ctx.moveTo(tail[i].p.x, tail[i].p.y);
        ctx.lineTo(tail[i + 1].p.x, tail[i + 1].p.y);
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = `rgb(${r},${g},${b})`;
        ctx.globalAlpha = 0.95 * intensity * opacity;
        ctx.stroke();
      }
      ctx.restore();
    };

    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    const originVec = new THREE.Vector3(0, 0, 0);
    const clock = new THREE.Clock();
    state.clock = clock;

    let envTick = 0;
    const manager = getCanvasManager();

    const triggerBolt = (from: THREE.Vector3, targets: THREE.Vector3[], withSound: boolean) => {
      if (state.weldCooldown > 0 || !targets.length) return false;
      state.bolts.forEach((bolt) => {
        const target = targets[Math.floor(Math.random() * targets.length)];
        const jitterTarget = {
          x: target.x + (Math.random() - 0.5) * 0.04,
          y: target.y + (Math.random() - 0.5) * 0.04,
          z: target.z + 0.06 + 0.08 * Math.random(),
        };
        const dx = jitterTarget.x - from.x;
        const dy = jitterTarget.y - from.y;
        const dz = jitterTarget.z - from.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;

        bolt.pts[0] = from.x;
        bolt.pts[1] = from.y;
        bolt.pts[2] = from.z;

        const nx = -dy / dist;
        const ny = dx / dist;
        const side = Math.random() > 0.5 ? 1 : -1;

        for (let s = 1; s <= 9; s++) {
          const u = s / 9;
          const jitter = Math.min(0.4 * dist, 0.12) * Math.sin(u * Math.PI);
          const bend = Math.min(0.18 * dist, 0.06) * Math.sin(u * Math.PI) * side;
          bolt.pts[3 * s] = from.x + dx * u + (Math.random() - 0.5) * jitter + nx * bend;
          bolt.pts[3 * s + 1] = from.y + dy * u + (Math.random() - 0.5) * jitter + ny * bend;
          bolt.pts[3 * s + 2] = from.z + dz * u + (Math.random() - 0.5) * jitter * 0.3;
        }
        bolt.pts[27] = jitterTarget.x;
        bolt.pts[28] = jitterTarget.y;
        bolt.pts[29] = jitterTarget.z;

        (bolt.line.geometry.attributes.position.array as Float32Array).set(bolt.pts);
        bolt.line.geometry.attributes.position.needsUpdate = true;
        (bolt.line.material as THREE.LineBasicMaterial).color.setHex(
          BOLT_COLORS[Math.floor(Math.random() * BOLT_COLORS.length)]
        );

        bolt.glowLines.forEach((gl) => {
          (gl.line.geometry.attributes.position.array as Float32Array).set(bolt.pts);
          gl.line.geometry.attributes.position.needsUpdate = true;
        });

        bolt.glowTubes.forEach((gt) => {
          gt.group.visible = true;
          gt.material.opacity = 0;
          for (let s = 0; s < 9; s++) {
            tmpA.set(bolt.pts[3 * s], bolt.pts[3 * s + 1], bolt.pts[3 * s + 2]);
            tmpB.set(bolt.pts[(s + 1) * 3], bolt.pts[(s + 1) * 3 + 1], bolt.pts[(s + 1) * 3 + 2]);
            const segLen = tmpA.distanceTo(tmpB);
            const segMesh = gt.segments[s];
            if (segLen < 0.0001) {
              segMesh.visible = false;
              continue;
            }
            tmpMid.copy(tmpA).lerp(tmpB, 0.5);
            tmpDir.copy(tmpB).sub(tmpA).normalize();
            tmpQuat.setFromUnitVectors(upVec, tmpDir);
            segMesh.position.copy(tmpMid);
            segMesh.quaternion.copy(tmpQuat);
            segMesh.scale.set(1, segLen, 1);
            segMesh.visible = true;
          }
        });

        bolt.maxLife = 0.05 + 0.09 * Math.random();
        bolt.life = bolt.maxLife;
        bolt.active = true;
      });

      audio.playSparkSound({ sound: withSound });
      state.weldCooldown = 0.04 + 0.06 * Math.random();
      return true;
    };

    const loopId = manager.register(
      () => {
        const elapsed = clock.getElapsedTime();
        const sy = scrollYRef.current ?? window.scrollY;
        state.lastScroll = sy;
        const norm = sy / vh;
        state.lastNorm = norm;

        if (norm <= 0.1) state.targetScrollProgress = 0;
        else if (norm <= 1) state.targetScrollProgress = Math.max(0, (norm - 0.1) / 0.9);
        else if (norm <= 1.2) state.targetScrollProgress = 1;
        else if (norm <= 1.8) state.targetScrollProgress = Math.max(0, (1.8 - norm) / 0.6);
        else state.targetScrollProgress = 0;

        const ty = (1 - Math.max(0, Math.min(1, (norm - 2) / 0.8))) * 100;
        if (s4WrapRef.current && state._lastTy !== ty) {
          s4WrapRef.current.style.transform = `translateY(${ty}vh)`;
          state._lastTy = ty;
        }
        state.s4ty = ty;

        state.scrollProgress += (state.targetScrollProgress - state.scrollProgress) * 0.06;
        state.s4Amt += (state.targetS4Amt - state.s4Amt) * 0.05;
        state.targetS4Amt = 0;

        if (state.introAmt > 0.001) state.introAmt *= 0.975;
        else state.introAmt = 0;

        if (scrollHintRef.current) {
          const op = norm > 0.05 ? "0" : "1";
          if (state._lastScrollHintOpacity !== op) {
            scrollHintRef.current.style.opacity = op;
            state._lastScrollHintOpacity = op;
          }
        }

        pointerVec.x = state.mouseX;
        pointerVec.y = state.mouseY;

        if (state.dragging) {
          symbolGroup.rotation.x = state.rotX;
          symbolGroup.rotation.y = state.rotY;
        } else {
          state.rotY += reducedMotion ? 0.0015 : 0.0042;
          state.rotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, state.rotX));
          symbolGroup.rotation.x += (state.rotX + 0.22 * pointerVec.y - symbolGroup.rotation.x) * 0.06;
          symbolGroup.rotation.y += (state.rotY + 0.22 * pointerVec.x - symbolGroup.rotation.y) * 0.06;
        }

        if (
          state.mouseScreenX !== -9999 &&
          state.mouseScreenY !== -9999 &&
          state.scrollProgress < 0.08 &&
          state.clickBurst < 0.05 &&
          state.introAmt < 0.08
        ) {
          raycaster.setFromCamera(pointerVec, camera);
          const hits = raycaster.intersectObjects(
            shards.filter((s) => !s.isEdge).map((s) => s.mesh),
            false
          );
          const hit = (hits.length > 0 ? hits[0].object : null) as
            | (THREE.Mesh & { _flash?: number; _flashActive?: boolean })
            | null;
          if (hit !== state.hoveredMesh) {
            if (hit) {
              hit._flash = 1;
              hit._flashActive = true;
              audio.playHoverBeep();
            }
            state.hoveredMesh = hit;
          }
        } else {
          state.hoveredMesh = null;
        }

        originVec.set(0, 0, 0).project(camera);
        state.isHovered = false;
        state.hoverAmt += (Number(state.isHovered) - state.hoverAmt) * 0.05;

        const vibEls = (vibrateElsRef.current ?? []).filter(Boolean) as HTMLElement[];
        state.vibratePhase += 1.1;

        if (state.vibrateAmt > 0.01 && state.holding && state.holdTime < 0.7) {
          const dx = Math.sin(state.vibratePhase) * state.vibrateAmt * 2.5;
          const dy = Math.cos(1.3 * state.vibratePhase) * state.vibrateAmt * 1.5;
          vibEls.forEach((el) => {
            el.style.transition = "none";
            el.style.transform = `translate(${dx}px,${dy}px)`;
          });
          state._vibrateReset = false;
        }

        if (state.clickBurst > 0.01 && state.holdTime >= 0.7) {
          const wt = 0.8 * elapsed;
          vibEls.forEach((el, idx) => {
            const ph = idx * ((2 * Math.PI) / vibEls.length);
            const rx = Math.sin(wt + ph) * state.clickBurst * 25;
            const ry = Math.cos(0.7 * wt + ph) * state.clickBurst * 20;
            const rz = Math.sin(0.5 * wt + 1.3 * ph) * state.clickBurst * 15;
            const tx = Math.sin(wt + ph) * state.clickBurst * 30;
            const ty = Math.cos(0.6 * wt + ph) * state.clickBurst * 20;
            el.style.transition = "none";
            el.style.transform = `perspective(600px) translate(${tx}px,${ty}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
          });
        } else if (!state.holding && state.clickBurst <= 0.01 && !state._vibrateReset) {
          vibEls.forEach((el) => {
            el.style.transition = "transform 0.7s cubic-bezier(0.25,0.46,0.45,0.94)";
            el.style.transform =
              "perspective(600px) translate(0px,0px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)";
          });
          state._vibrateReset = true;
        }

        if (state.holding) {
          state.holdTime += 1 / 60;
          state.vibrateAmt = 1;
          if (state.holdTime < 0.5) {
            state.clickBurst = 0;
          } else {
            if (state.clickBurst === 0) {
              audio.stopVibrateSound();
              audio.playExplodeSound();
              audio.startWooshSound();
            }
            state.vibrateAmt *= 0.88;
            state.clickBurst = Math.min(1, state.clickBurst + 0.02);
          }
        } else {
          state.vibrateAmt = Math.max(0, state.vibrateAmt - 0.08);
          state.clickBurst = Math.max(0, state.clickBurst - 0.025);
        }

        const burstEff = state.scrollProgress < 0.15 ? state.clickBurst : 0;
        const explodeTot = Math.max(
          state.scrollProgress,
          state.hoverAmt,
          burstEff,
          state.introAmt
        );

        const shapeTargets = [
          [-6, 3, 0],
          [6, 3, 0],
          [0, -6, 0],
        ];
        shards.forEach((shard) => {
          const p = Math.max(0, explodeTot - shard.delay);
          const dist = 5.5 * p;
          const ph = shard.shapeIdx * ((2 * Math.PI) / 3);
          const ox = 0.012 * Math.sin(0.4 * elapsed + ph) * (1 - explodeTot);
          const oy = 0.008 * Math.cos(0.35 * elapsed + ph) * (1 - explodeTot);
          const oz = 0.006 * Math.sin(0.3 * elapsed + 1.5 * ph) * (1 - explodeTot);
          const mx = 0.008 * pointerVec.y * Math.cos(ph);
          const my = 0.008 * pointerVec.x * Math.sin(ph);
          const tgt = shapeTargets[shard.shapeIdx] || [0, 0, 0];
          const vj = 0.018 * state.vibrateAmt * (1 - state.clickBurst);
          const vx = Math.sin(state.vibratePhase + 20 * shard.delay) * vj;
          const vy = Math.cos(1.3 * state.vibratePhase + 2 * shard.shapeIdx) * vj;

          shard.mesh.position.set(
            shard.explodeDir.x * dist * (1 - state.s4Amt) +
              ox * (1 - state.s4Amt) +
              mx +
              tgt[0] * state.s4Amt +
              vx,
            shard.explodeDir.y * dist * (1 - state.s4Amt) +
              oy * (1 - state.s4Amt) +
              my +
              tgt[1] * state.s4Amt +
              vy,
            shard.explodeDir.z * dist * (1 - state.s4Amt) +
              oz * (1 - state.s4Amt) +
              tgt[2] * state.s4Amt
          );
          shard.mesh.rotation.x = shard.spinAxis.x * shard.spinSpeed * p * Math.PI;
          shard.mesh.rotation.y = shard.spinAxis.y * shard.spinSpeed * p * Math.PI;
          shard.mesh.rotation.z = shard.spinAxis.z * shard.spinSpeed * p * Math.PI;
        });

        shards.forEach((shard) => {
          if (shard.isEdge) return;
          const m = shard.mesh as THREE.Mesh & { _flash?: number; _flashActive?: boolean };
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

        if (state.p1) {
          state.p1.position.set(
            4 * Math.sin(0.6 * elapsed),
            2 * Math.cos(0.4 * elapsed),
            3 * Math.cos(0.5 * elapsed) + 2
          );
        }
        if (state.p2) {
          state.p2.position.set(
            4 * Math.cos(0.5 * elapsed),
            2 * Math.sin(0.7 * elapsed),
            3 * Math.sin(0.3 * elapsed) - 1
          );
        }

        symbolGroup.visible = false;
        if (!state.envReady) {
          cubeCamera.update(renderer, scene);
          state.envReady = true;
        } else if (
          envTick++ % 6 === 0 &&
          (state.clickBurst > 0.01 || state.dragging || state.holding)
        ) {
          cubeCamera.update(renderer, scene);
        }
        symbolGroup.visible = true;
        renderer.render(scene, camera);

        const undrawTarget = Math.max(0, Math.min(1, (state.lastScroll / vh - 0.08) / 0.44));
        state.smoothUndrawAmt += (undrawTarget - state.smoothUndrawAmt) * 0.045;

        const lc = state.lineCanvas;
        const lctx = state.lctx;
        if (lc && lctx) {
          const hasActiveBolt = state.bolts.some((b) => b.active);
          const hasLines = state.smoothUndrawAmt < 0.995;
          if (hasActiveBolt || hasLines) {
            lctx.clearRect(0, 0, lc.width, lc.height);

            state.lineTime += 0.016;
            const normScroll = state.lastScroll / vh;
            const undraw = state.smoothUndrawAmt;
            if (undraw < 1) {
              const dotOpacity = undraw < 0.95 ? 1 : Math.max(0, 1 - (undraw - 0.95) / 0.05);
              state.lineState.forEach((ls) => {
                if (undraw >= 1) ls.prog = 0;
                else if (ls.prog < 1 && undraw < 0.1 && state.introAmt < 0.25) {
                  ls.prog = Math.min(1, ls.prog + 0.0205);
                }
              });

              const a1 = projectAnchor(anchor1);
              const a2 = projectAnchor(anchor2);
              const a3 = projectAnchor(anchor3);
              const cw = lc.width;
              const ch = lc.height;
              const center = projectAnchor(new THREE.Vector3(0, 0, 0));
              const fadeR = 0.13 * cw;

              const curve1 = sampleLineCurve(0, ch - 0.15 * ch, a1.x, a1.y, cw, 0.2 * ch, 1);
              const curve2 = sampleLineCurve(0, ch + 0.13 * ch, a3.x, a3.y, cw, 0.1 * ch, 3);
              const curve3 = sampleLineCurve(0, ch - 0.07 * ch, a2.x, a2.y, cw, -0.065 * ch, 2);

              state.weldCooldown -= 0.016;

              if (
                normScroll < 0.08 &&
                undraw < 0.02 &&
                state.lineState.every((ls) => ls.prog >= 0.995)
              ) {
                const curves = [curve1, curve2, curve3];
                let hitPt: { x: number; y: number } | null = null;
                let hitIdx = -1;
                for (let ci = 0; ci < curves.length; ci++) {
                  const curve = curves[ci];
                  for (let pi = 0; pi < curve.length - 1; pi++) {
                    const x0 = curve[pi].x;
                    const y0 = curve[pi].y;
                    const dx = curve[pi + 1].x - x0;
                    const dy = curve[pi + 1].y - y0;
                    const l2 = dx * dx + dy * dy;
                    if (l2 < 0.001) continue;
                    const proj = Math.max(
                      0,
                      Math.min(
                        1,
                        ((state.mouseScreenX - x0) * dx + (state.mouseScreenY - y0) * dy) / l2
                      )
                    );
                    const rx = x0 + proj * dx - state.mouseScreenX;
                    const ry = y0 + proj * dy - state.mouseScreenY;
                    if (rx * rx + ry * ry < 196) {
                      hitPt = { x: x0 + proj * dx, y: y0 + proj * dy };
                      hitIdx = ci;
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
                    const unprojectPt = (sx: number, sy: number) => {
                      const ndc = new THREE.Vector3(
                        (sx / cw) * 2 - 1,
                        -(sy / ch) * 2 + 1,
                        0.5
                      )
                        .unproject(camera)
                        .sub(camera.position)
                        .normalize();
                      return camera.position
                        .clone()
                        .add(ndc.multiplyScalar(-camera.position.z / ndc.z));
                    };

                    const originWorld = unprojectPt(hitPt.x, hitPt.y);
                    const others = [0, 1, 2]
                      .filter((i) => i !== hitIdx)
                      .sort(() => Math.random() - 0.5)
                      .slice(0, Math.random() > 0.5 ? 1 : 2);
                    const dests: THREE.Vector3[] = [];
                    others.forEach((oi) => {
                      const c = curves[oi];
                      let bestD2 = Infinity;
                      let bestPt: { x: number; y: number } | null = null;
                      for (const p of c) {
                        const d2 = (p.x - hitPt!.x) ** 2 + (p.y - hitPt!.y) ** 2;
                        if (d2 < bestD2) {
                          bestD2 = d2;
                          bestPt = p;
                        }
                      }
                      if (bestPt) dests.push(unprojectPt(bestPt.x, bestPt.y));
                    });

                    if (
                      dests.length > 0 &&
                      triggerBolt(originWorld, dests, !state.sparkSoundPlayed)
                    ) {
                      if (!state.sparkSoundPlayed && audio.didSparkSoundStart()) {
                        state.sparkSoundPlayed = true;
                      }
                      state.sparkBurstLeft--;
                      if (state.sparkBurstLeft <= 0) audio.stopSparkSound(0.05);
                    }
                  }
                } else {
                  if (state.sparkHoverActive) audio.stopSparkSound(0.05);
                  state.sparkHoverActive = false;
                  state.sparkWasAway = true;
                  state.sparkBurstLeft = 0;
                  state.sparkSoundPlayed = false;
                }
              } else {
                if (state.sparkHoverActive) audio.stopSparkSound(0.05);
                state.sparkHoverActive = false;
                state.sparkWasAway = true;
                state.sparkBurstLeft = 0;
                state.sparkSoundPlayed = false;
              }

              drawBaseLine(lctx, curve1, 0.4, 1, state.lineState[0].prog, undraw, center.x, center.y, fadeR);
              drawBaseLine(lctx, curve2, 0.4, 1, state.lineState[1].prog, undraw, center.x, center.y, fadeR);
              drawBaseLine(lctx, curve3, 0.4, 1, state.lineState[2].prog, undraw, center.x, center.y, fadeR);

              const allCurves = [curve1, curve2, curve3];
              state.pulses.forEach((pulse, idx) => {
                if (pulse.active) {
                  pulse.phase += pulse.dir * pulse.speed * 0.016;
                  if (pulse.dir === 1) pulse.phase = Math.min(pulse.phase, 0.5 + pulse.len);
                  else pulse.phase = Math.max(pulse.phase, 0.5 - pulse.len);

                  const finished =
                    pulse.dir === 1
                      ? pulse.phase >= 0.5 + pulse.len
                      : pulse.phase <= 0.5 - pulse.len;
                  if (finished) {
                    pulse.active = false;
                    pulse.rest =
                      1.5 + 2.5 * Math.abs(Math.sin(7.3 * state.lineTime + 3.1 * idx));
                  }
                  const curve = allCurves[pulse.line];
                  if (pulse.dir === -1) {
                    const rev = [...curve]
                      .reverse()
                      .map((p, k) => ({ ...p, t: k / (curve.length - 1) }));
                    drawPulseOnLine(lctx, rev, 1 - pulse.phase, pulse.len, 1);
                  } else {
                    drawPulseOnLine(lctx, curve, pulse.phase, pulse.len, 1);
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

              if (dotOpacity > 0.01) {
                const sec = performance.now() / 1000;
                [
                  { p: curve1[Math.floor(curve1.length / 2)], seed: 1, li: 0, ap: a1 },
                  { p: curve2[Math.floor(curve2.length / 2)], seed: 2.3, li: 1, ap: a3 },
                  { p: curve3[Math.floor(curve3.length / 2)], seed: 3.7, li: 2, ap: a2 },
                ].forEach(({ p: pt, seed, li, ap }) => {
                  const pl = state.pulses[li];
                  const hit = pl.active
                    ? Math.max(
                        0,
                        1 -
                          (pl.dir === 1
                            ? Math.max(0, 0.5 - (pl.phase - pl.len))
                            : Math.max(0, pl.phase + pl.len - 0.5)) /
                            0.18
                      )
                    : 0;
                  const wave = (Math.sin(1.8 * sec + 2.1 * seed) + 1) / 2;
                  const depthAlpha =
                    dotOpacity * Math.max(0.15, Math.min(1, 1.5 * ap.worldZ + 0.6));

                  lctx.save();
                  lctx.globalAlpha = (0.65 + 0.25 * hit) * depthAlpha;
                  lctx.fillStyle = hit > 0.3 ? "rgba(210,200,190,1)" : "rgba(170,170,170,1)";
                  lctx.beginPath();
                  lctx.arc(pt.x, pt.y, 1.8 + 0.6 * hit, 0, 2 * Math.PI);
                  lctx.fill();
                  lctx.restore();

                  const ringR = 4 + 3 * wave + 10 * hit;
                  const ringAlpha =
                    hit > 0.05 ? (0.12 + 0.25 * hit) * depthAlpha : (1 - wave) * 0.18 * depthAlpha;
                  lctx.save();
                  lctx.globalAlpha = 0.18 * ringAlpha * depthAlpha;
                  lctx.strokeStyle = "rgba(180,190,200,1)";
                  lctx.lineWidth = 1.5;
                  lctx.beginPath();
                  lctx.arc(pt.x, pt.y, ringR + 1, 0, 2 * Math.PI);
                  lctx.stroke();

                  lctx.globalAlpha = 0.6 * ringAlpha * depthAlpha;
                  lctx.strokeStyle = "rgba(170,170,170,1)";
                  lctx.lineWidth = 0.6;
                  lctx.beginPath();
                  lctx.arc(pt.x, pt.y, ringR, 0, 2 * Math.PI);
                  lctx.stroke();
                  lctx.restore();
                });
              }
            }

            lineTex.needsUpdate = true;
            renderer.autoClear = false;
            renderer.clearDepth();
            renderer.render(overlayScene, overlayCam);
            renderer.autoClear = true;
            state._canvasCleared = false;
          } else if (!state._canvasCleared) {
            lctx.clearRect(0, 0, lc.width, lc.height);
            lineTex.needsUpdate = true;
            renderer.autoClear = false;
            renderer.clearDepth();
            renderer.render(overlayScene, overlayCam);
            renderer.autoClear = true;
            state._canvasCleared = true;
          }
        }

        audio.sparkCooldownRef.current -= 0.016;
        state.bolts.forEach((b) => {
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
          b.life -= 0.016;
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
          const lifeRatio = b.life / b.maxLife;
          const flicker = 0.7 + 0.3 * Math.random();
          (b.line.material as THREE.LineBasicMaterial).opacity = lifeRatio * flicker;
          b.glowLines.forEach((gl, gi) => {
            (gl.line.material as THREE.LineBasicMaterial).opacity =
              BOLT_GLOW_LAYERS[gi].maxOpacity * lifeRatio * flicker;
          });
          b.glowTubes.forEach((gt) => {
            gt.group.visible = true;
            gt.material.opacity =
              gt.layer.maxOpacity * lifeRatio * flicker * (0.9 + 0.1 * Math.random());
          });
          const idx = 3 * Math.floor((1 - lifeRatio) * 9);
          b.travelLight.position.set(b.pts[idx], b.pts[idx + 1], b.pts[idx + 2]);
          b.travelLight.intensity = (12 + 8 * Math.random()) * lifeRatio;
        });

        if (audio.soundEnabledRef.current && audio.audioCtxRef.current) {
          const s4Fade = state.s4ty < 80 ? Math.max(0, Math.min(1, (80 - state.s4ty) / 80)) : 0;
          const gainTarget =
            s4Fade > 0
              ? 0.07 * (1 - s4Fade)
              : 0.07 + 0.93 * Math.max(state.scrollProgress, state.clickBurst);
          if (audio.wooshGainRef.current && audio.wooshNodeRef.current) {
            const cur = audio.wooshGainRef.current.gain.value;
            audio.wooshGainRef.current.gain.setValueAtTime(
              cur + (gainTarget - cur) * 0.05,
              audio.audioCtxRef.current.currentTime
            );
          } else if (gainTarget > 0.01 && audio.wooshAutoStartedRef.current) {
            audio.autoStartWoosh();
          }
        }
      },
      true,
      "trionn-hero"
    );

    taskIdRef.current = loopId;

    const io = new IntersectionObserver(
      ([entry]) => manager.setActive(loopId, entry.isIntersecting),
      { root: null, threshold: 0, rootMargin: "0px" }
    );
    io.observe(container);

    let lastTouchTime = 0;
    const onMouseMove = (e: MouseEvent) => {
      if (performance.now() - lastTouchTime < 500) return;
      state.mouseX = (e.clientX / vw) * 2 - 1;
      state.mouseY = -2 * (e.clientY / vh) + 1;
      state.mouseScreenX = e.clientX;
      state.mouseScreenY = e.clientY;
      state.isTouchPointer = false;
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
      lastTouchTime = performance.now();
      clearTimeout(touchTimeout);
      state.mouseScreenX = e.clientX;
      state.mouseScreenY = e.clientY;
      state.mouseX = (e.clientX / vw) * 2 - 1;
      state.mouseY = -2 * (e.clientY / vh) + 1;
      state.isTouchPointer = true;
      state.sparkHoverActive = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      lastTouchTime = performance.now();
      clearTimeout(touchTimeout);
      state.mouseScreenX = e.clientX;
      state.mouseScreenY = e.clientY;
      state.mouseX = (e.clientX / vw) * 2 - 1;
      state.mouseY = -2 * (e.clientY / vh) + 1;
      state.isTouchPointer = true;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      lastTouchTime = performance.now();
      clearTimeout(touchTimeout);
      touchTimeout = setTimeout(() => {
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
    const onCanvasContextMenu = (e: MouseEvent) => e.preventDefault();

    const onDocMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const inHero = Boolean(target.closest("#hero-section"));
      const inKeyFacts = Boolean(target.closest("#keyfacts-section"));
      const isSound = target.id === "sound-toggle" || Boolean(target.closest("#sound-toggle"));
      const isInteractive =
        target.tagName === "A" ||
        Boolean(target.closest("a")) ||
        target.tagName === "BUTTON" ||
        Boolean(target.closest("button"));

      if (
        inHero &&
        !inKeyFacts &&
        !isSound &&
        !isInteractive &&
        state.scrollProgress < 0.15 &&
        !s3VisibleRef.current
      ) {
        window.dispatchEvent(new Event("trionn-blast:start"));
        state.holding = true;
        state.holdTime = 0;
        state.vibrateAmt = 1;
        state.vibratePhase = 0;
        state.clickBurst = 0;
        state.joinPlayed = false;
        audio.startVibrateSound();
      }
    };

    const onDocMouseUp = () => {
      state.dragging = false;
      state.holding = false;
      state.vibrateAmt = 0;
      (vibrateElsRef.current ?? []).filter(Boolean).forEach((el) => {
        if (!el) return;
        el.style.transition = "transform 0.6s cubic-bezier(0.25,0.46,0.45,0.94)";
        el.style.transform = "translate(0px,0px) rotate(0deg)";
      });
      audio.stopVibrateSound();
      audio.stopExplodeSound();
      if (state.clickBurst >= 0.98 && !state.joinPlayed) {
        state.joinPlayed = true;
        audio.playJoinSound();
      }
    };

    const onFirstGesture = () => {
      if (audio.soundEnabledRef.current) audio.autoStartWoosh();
    };
    ["mousedown", "touchstart", "mousemove", "scroll"].forEach((ev) =>
      document.addEventListener(ev, onFirstGesture, { once: true })
    );

    let resizeRaf = 0;
    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        vw = window.innerWidth;
        vh = window.innerHeight;
        const cfg = getCameraLayout();
        camera.aspect = vw / vh;
        camera.fov = cfg.fov;
        camera.position.z = cfg.z;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(getDpr());
        renderer.setSize(vw, vh);
        lineCanvas.width = vw;
        lineCanvas.height = vh;
        lineTex.needsUpdate = true;
        syncGroupTransform();
        ScrollTrigger.refresh(true);
      });
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("mousedown", onCanvasMouseDown);
    renderer.domElement.addEventListener("contextmenu", onCanvasContextMenu);
    window.addEventListener("mousedown", onDocMouseDown);
    window.addEventListener("mouseup", onDocMouseUp);
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(touchTimeout);
      manager.unregister(loopId);
      io.disconnect();
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("mousedown", onDocMouseDown);
      window.removeEventListener("mouseup", onDocMouseUp);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(resizeRaf);

      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      overlayQuad.geometry.dispose();
      overlayMat.map?.dispose();
      overlayMat.dispose();
      lineTex.dispose();

      shards.forEach((s) => {
        s.mesh.geometry.dispose();
        if (Array.isArray(s.mesh.material)) s.mesh.material.forEach((m) => m.dispose());
        else s.mesh.material.dispose();
      });

      state.bolts.forEach((b) => {
        scene.remove(b.line);
        b.line.geometry.dispose();
        (b.line.material as THREE.Material).dispose();
        b.glowLines.forEach((gl) => {
          scene.remove(gl.line);
          gl.line.geometry.dispose();
          (gl.line.material as THREE.Material).dispose();
        });
        b.glowTubes.forEach((gt) => {
          scene.remove(gt.group);
          gt.segments[0]?.geometry.dispose();
          gt.material.dispose();
        });
        scene.remove(b.travelLight);
      });
      state.bolts.length = 0;

      audio.stopAllSounds();
      audio.audioCtxRef.current?.close().catch(() => {});
      audio.audioCtxRef.current = null;
      audio.hoverAudioCtxRef.current?.close().catch(() => {});
      audio.hoverAudioCtxRef.current = null;
    };
  }, [transitionReady, audio]);

  useEffect(() => {
    if (!soundEnabled) {
      audio.setSoundEnabled(false);
      audio.stopAllSounds();
      return;
    }
    if (!pastThresholdRef.current) {
      audio.setSoundEnabled(true);
      audio.autoStartWoosh();
    }
  }, [soundEnabled, audio]);

  useGSAP(() => {
    if (!wrapRef.current) return;
    const manager = getCanvasManager();
    const wrap = wrapRef.current;

    const st = ScrollTrigger.create({
      trigger: wrap,
      start: "top top",
      end: ScrollTrigger.isTouch ? "+=300%" : "+=400%",
      pin: wrap,
      pinSpacing: false,
      anticipatePin: 1,
      onLeave: () => {
        visibleRef.current = false;
        wrap.style.display = "none";
      },
      onEnterBack: () => {
        visibleRef.current = true;
        wrap.style.display = "block";
      },
      onUpdate: (self) => {
        const suspended = self.progress >= 0.8;
        pastThresholdRef.current = suspended;
        if (suspended) {
          manager.suspend("trionn-hero", "hero-scrolltrigger");
          audio.stopAllSounds();
          audio.setSoundEnabled(false);
        } else {
          manager.resume("trionn-hero", "hero-scrolltrigger");
          if (soundRef.current) {
            audio.setSoundEnabled(true);
            audio.autoStartWoosh();
          }
        }
      },
    });

    return () => st.kill();
  }, []);

  return (
    <div>
      <div
        ref={wrapRef}
        id="trionn-symbol-canvas-wrap"
        className="absolute inset-0 w-full h-dvh z-0 pointer-events-none"
      />
    </div>
  );
}

export default TrionnSymbolAnimation;
