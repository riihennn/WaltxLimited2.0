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
        s.moveTo(-0.4554,0.7067);
        s.lineTo(-0.4536,0.2408);
        s.bezierCurveTo(-0.4558,0.2223,-0.4592,0.2054,-0.4636,0.1900);
        s.bezierCurveTo(-0.4681,0.1747,-0.4748,0.1593,-0.4838,0.1440);
        s.bezierCurveTo(-0.4929,0.1286,-0.5027,0.1158,-0.5132,0.1055);
        s.bezierCurveTo(-0.5237,0.0953,-0.5350,0.0861,-0.5469,0.0779);
        s.bezierCurveTo(-0.5589,0.0697,-0.5716,0.0630,-0.5849,0.0577);
        s.bezierCurveTo(-0.5983,0.0525,-0.6152,0.0480,-0.6357,0.0442);
        s.lineTo(-0.7535,0.0430);
        s.bezierCurveTo(-0.7754,0.0450,-0.7925,0.0478,-0.8048,0.0514);
        s.bezierCurveTo(-0.8171,0.0550,-0.8285,0.0593,-0.8391,0.0643);
        s.bezierCurveTo(-0.8497,0.0693,-0.8611,0.0764,-0.8734,0.0857);
        s.bezierCurveTo(-0.8857,0.0949,-0.8971,0.1051,-0.9077,0.1163);
        s.bezierCurveTo(-0.9183,0.1275,-0.9263,0.1302,-0.9318,0.1243);
        s.bezierCurveTo(-0.9373,0.1184,-0.9455,0.1108,-0.9564,0.1015);
        s.bezierCurveTo(-0.9673,0.0922,-0.9787,0.0839,-0.9904,0.0765);
        s.bezierCurveTo(-1.0022,0.0692,-1.0116,0.0641,-1.0186,0.0612);
        s.bezierCurveTo(-1.0256,0.0582,-1.0342,0.0553,-1.0445,0.0522);
        s.bezierCurveTo(-1.0547,0.0492,-1.0701,0.0463,-1.0906,0.0436);
        s.lineTo(-1.2146,0.0435);
        s.bezierCurveTo(-1.2494,0.0521,-1.2794,0.0626,-1.3047,0.0751);
        s.lineTo(-1.3502,0.1147);
        s.lineTo(-1.3817,0.1649);
        s.bezierCurveTo(-1.3895,0.1895,-1.3950,0.2128,-1.3983,0.2346);
        s.lineTo(-1.3989,0.6977);
        s.bezierCurveTo(-1.3934,0.7141,-1.3890,0.7242,-1.3856,0.7282);
        s.bezierCurveTo(-1.3822,0.7321,-1.3785,0.7355,-1.3744,0.7384);
        s.bezierCurveTo(-1.3703,0.7413,-1.3597,0.7450,-1.3426,0.7496);
        s.lineTo(-1.0978,0.7495);
        s.bezierCurveTo(-1.0834,0.7472,-1.0732,0.7439,-1.0672,0.7398);
        s.bezierCurveTo(-1.0611,0.7356,-1.0564,0.7301,-1.0530,0.7233);
        s.bezierCurveTo(-1.0496,0.7165,-1.0474,0.7090,-1.0465,0.7008);
        s.lineTo(-1.0461,0.3791);
        s.bezierCurveTo(-1.0444,0.3722,-1.0425,0.3673,-1.0404,0.3644);
        s.bezierCurveTo(-1.0384,0.3614,-1.0358,0.3589,-1.0327,0.3570);
        s.bezierCurveTo(-1.0296,0.3550,-1.0262,0.3536,-1.0225,0.3526);
        s.bezierCurveTo(-1.0187,0.3517,-1.0145,0.3518,-1.0098,0.3529);
        s.bezierCurveTo(-1.0052,0.3539,-1.0012,0.3555,-0.9981,0.3576);
        s.bezierCurveTo(-0.9949,0.3596,-0.9922,0.3622,-0.9901,0.3653);
        s.bezierCurveTo(-0.9880,0.3683,-0.9862,0.3733,-0.9845,0.3801);
        s.lineTo(-0.9836,0.7008);
        s.bezierCurveTo(-0.9784,0.7162,-0.9729,0.7267,-0.9671,0.7323);
        s.bezierCurveTo(-0.9612,0.7379,-0.9564,0.7417,-0.9527,0.7435);
        s.bezierCurveTo(-0.9490,0.7454,-0.9443,0.7468,-0.9385,0.7479);
        s.bezierCurveTo(-0.9327,0.7489,-0.9245,0.7488,-0.9139,0.7477);
        s.bezierCurveTo(-0.9033,0.7465,-0.8947,0.7440,-0.8882,0.7403);
        s.bezierCurveTo(-0.8817,0.7365,-0.8763,0.7310,-0.8720,0.7238);
        s.bezierCurveTo(-0.8677,0.7166,-0.8648,0.7086,-0.8635,0.6997);
        s.lineTo(-0.8631,0.3791);
        s.bezierCurveTo(-0.8578,0.3668,-0.8536,0.3596,-0.8505,0.3574);
        s.bezierCurveTo(-0.8473,0.3553,-0.8437,0.3538,-0.8396,0.3528);
        s.bezierCurveTo(-0.8355,0.3519,-0.8312,0.3519,-0.8268,0.3527);
        s.bezierCurveTo(-0.8223,0.3536,-0.8186,0.3550,-0.8155,0.3569);
        s.bezierCurveTo(-0.8124,0.3588,-0.8099,0.3611,-0.8078,0.3639);
        s.bezierCurveTo(-0.8058,0.3666,-0.8036,0.3720,-0.8014,0.3801);
        s.lineTo(-0.7996,0.7483);
        s.lineTo(-0.5066,0.7495);
        s.bezierCurveTo(-0.4923,0.7458,-0.4832,0.7428,-0.4795,0.7405);
        s.bezierCurveTo(-0.4757,0.7382,-0.4721,0.7352,-0.4687,0.7315);
        s.bezierCurveTo(-0.4653,0.7278,-0.4609,0.7196,-0.4554,0.7067);
        s.closePath();
      }),
      buildShape((s) => {
        s.moveTo(0.4382,0.5553);
        s.lineTo(0.4380,0.0912);
        s.bezierCurveTo(0.4351,0.0768,0.4315,0.0670,0.4271,0.0616);
        s.bezierCurveTo(0.4227,0.0562,0.4185,0.0524,0.4144,0.0502);
        s.bezierCurveTo(0.4103,0.0480,0.4021,0.0456,0.3898,0.0431);
        s.lineTo(0.1101,0.0432);
        s.bezierCurveTo(0.0958,0.0450,0.0854,0.0480,0.0789,0.0522);
        s.bezierCurveTo(0.0724,0.0563,0.0663,0.0642,0.0606,0.0758);
        s.lineTo(0.0591,0.1926);
        s.lineTo(0.0538,0.1963);
        s.lineTo(-0.0251,0.1950);
        s.lineTo(-0.0271,0.0779);
        s.bezierCurveTo(-0.0333,0.0653,-0.0380,0.0575,-0.0412,0.0546);
        s.bezierCurveTo(-0.0444,0.0517,-0.0499,0.0483,-0.0579,0.0446);
        s.lineTo(-0.3581,0.0435);
        s.bezierCurveTo(-0.3745,0.0487,-0.3845,0.0528,-0.3881,0.0558);
        s.bezierCurveTo(-0.3918,0.0589,-0.3945,0.0621,-0.3963,0.0653);
        s.bezierCurveTo(-0.3981,0.0685,-0.3997,0.0723,-0.4011,0.0766);
        s.bezierCurveTo(-0.4025,0.0808,-0.4034,0.0874,-0.4038,0.0963);
        s.lineTo(-0.4031,0.5655);
        s.bezierCurveTo(-0.3988,0.5894,-0.3938,0.6089,-0.3881,0.6240);
        s.bezierCurveTo(-0.3824,0.6391,-0.3755,0.6526,-0.3673,0.6645);
        s.bezierCurveTo(-0.3591,0.6765,-0.3507,0.6865,-0.3422,0.6947);
        s.bezierCurveTo(-0.3337,0.7028,-0.3241,0.7104,-0.3135,0.7174);
        s.bezierCurveTo(-0.3029,0.7244,-0.2944,0.7294,-0.2879,0.7323);
        s.bezierCurveTo(-0.2814,0.7351,-0.2747,0.7377,-0.2679,0.7400);
        s.bezierCurveTo(-0.2611,0.7423,-0.2450,0.7454,-0.2198,0.7493);
        s.lineTo(0.2525,0.7497);
        s.bezierCurveTo(0.2771,0.7456,0.2963,0.7409,0.3099,0.7357);
        s.bezierCurveTo(0.3236,0.7305,0.3367,0.7237,0.3492,0.7153);
        s.bezierCurveTo(0.3617,0.7070,0.3716,0.6992,0.3789,0.6921);
        s.bezierCurveTo(0.3862,0.6849,0.3916,0.6789,0.3952,0.6741);
        s.bezierCurveTo(0.3987,0.6693,0.4030,0.6632,0.4080,0.6557);
        s.bezierCurveTo(0.4130,0.6482,0.4170,0.6412,0.4201,0.6347);
        s.bezierCurveTo(0.4231,0.6282,0.4261,0.6197,0.4290,0.6091);
        s.bezierCurveTo(0.4319,0.5985,0.4350,0.5806,0.4382,0.5553);
        s.closePath();
        const hole = new THREE.Path();
        hole.moveTo(-0.0260,0.5481);
        hole.lineTo(-0.0258,0.2920);
        hole.bezierCurveTo(-0.0240,0.2899,-0.0207,0.2887,-0.0159,0.2883);
        hole.lineTo(0.0528,0.2889);
        hole.bezierCurveTo(0.0565,0.2903,0.0586,0.2940,0.0590,0.3002);
        hole.lineTo(0.0589,0.5502);
        hole.bezierCurveTo(0.0527,0.5624,0.0476,0.5702,0.0435,0.5737);
        hole.bezierCurveTo(0.0394,0.5772,0.0353,0.5797,0.0312,0.5813);
        hole.bezierCurveTo(0.0271,0.5828,0.0222,0.5837,0.0164,0.5838);
        hole.bezierCurveTo(0.0106,0.5840,0.0058,0.5834,0.0020,0.5822);
        hole.bezierCurveTo(-0.0017,0.5810,-0.0053,0.5791,-0.0087,0.5767);
        hole.bezierCurveTo(-0.0121,0.5743,-0.0149,0.5717,-0.0169,0.5688);
        hole.bezierCurveTo(-0.0190,0.5659,-0.0220,0.5590,-0.0260,0.5481);
        hole.closePath();
        s.holes.push(hole);
      }),
      buildShape((s) => {
        s.moveTo(1.3498,0.0435);
        s.lineTo(0.7248,0.0431);
        s.lineTo(0.6531,0.0465);
        s.bezierCurveTo(0.6265,0.0551,0.6089,0.0616,0.6004,0.0659);
        s.bezierCurveTo(0.5918,0.0703,0.5816,0.0775,0.5698,0.0875);
        s.bezierCurveTo(0.5579,0.0975,0.5490,0.1057,0.5431,0.1122);
        s.bezierCurveTo(0.5372,0.1187,0.5302,0.1293,0.5220,0.1440);
        s.bezierCurveTo(0.5138,0.1587,0.5076,0.1739,0.5034,0.1896);
        s.bezierCurveTo(0.4992,0.2053,0.4963,0.2254,0.4945,0.2500);
        s.lineTo(0.4949,0.6854);
        s.bezierCurveTo(0.4972,0.6977,0.4996,0.7067,0.5022,0.7126);
        s.bezierCurveTo(0.5048,0.7184,0.5083,0.7235,0.5124,0.7279);
        s.bezierCurveTo(0.5166,0.7324,0.5217,0.7363,0.5275,0.7397);
        s.bezierCurveTo(0.5334,0.7431,0.5432,0.7462,0.5568,0.7491);
        s.lineTo(0.8836,0.7495);
        s.bezierCurveTo(0.8980,0.7474,0.9086,0.7449,0.9154,0.7419);
        s.bezierCurveTo(0.9222,0.7389,0.9287,0.7341,0.9349,0.7276);
        s.bezierCurveTo(0.9410,0.7210,0.9469,0.7079,0.9524,0.6885);
        s.lineTo(0.9529,0.3494);
        s.bezierCurveTo(0.9539,0.3364,0.9561,0.3265,0.9593,0.3196);
        s.bezierCurveTo(0.9625,0.3128,0.9665,0.3070,0.9715,0.3021);
        s.bezierCurveTo(0.9764,0.2973,0.9851,0.2926,0.9974,0.2880);
        s.lineTo(1.3098,0.2869);
        s.bezierCurveTo(1.3283,0.2838,1.3401,0.2811,1.3452,0.2789);
        s.bezierCurveTo(1.3503,0.2767,1.3555,0.2737,1.3609,0.2700);
        s.bezierCurveTo(1.3662,0.2662,1.3713,0.2617,1.3762,0.2564);
        s.bezierCurveTo(1.3812,0.2512,1.3848,0.2466,1.3870,0.2426);
        s.bezierCurveTo(1.3893,0.2386,1.3927,0.2295,1.3971,0.2151);
        s.lineTo(1.3980,0.0912);
        s.bezierCurveTo(1.3946,0.0762,1.3918,0.0671,1.3895,0.0640);
        s.bezierCurveTo(1.3873,0.0610,1.3841,0.0579,1.3800,0.0548);
        s.bezierCurveTo(1.3759,0.0517,1.3658,0.0480,1.3498,0.0435);
        s.closePath();
      }),
      buildShape((s) => {
        s.moveTo(-0.0341,-0.1906);
        s.lineTo(-0.0321,-0.2951);
        s.bezierCurveTo(-0.0374,-0.3080,-0.0425,-0.3168,-0.0474,-0.3212);
        s.bezierCurveTo(-0.0524,-0.3257,-0.0620,-0.3299,-0.0763,-0.3339);
        s.lineTo(-0.2823,-0.3342);
        s.bezierCurveTo(-0.2911,-0.3370,-0.2976,-0.3404,-0.3017,-0.3442);
        s.bezierCurveTo(-0.3058,-0.3481,-0.3088,-0.3527,-0.3107,-0.3579);
        s.bezierCurveTo(-0.3126,-0.3631,-0.3137,-0.3695,-0.3140,-0.3770);
        s.lineTo(-0.3149,-0.7069);
        s.bezierCurveTo(-0.3175,-0.7172,-0.3202,-0.7242,-0.3229,-0.7279);
        s.bezierCurveTo(-0.3255,-0.7317,-0.3292,-0.7351,-0.3337,-0.7382);
        s.bezierCurveTo(-0.3383,-0.7412,-0.3460,-0.7442,-0.3570,-0.7472);
        s.lineTo(-0.7791,-0.7474);
        s.bezierCurveTo(-0.7908,-0.7469,-0.7993,-0.7455,-0.8048,-0.7432);
        s.bezierCurveTo(-0.8102,-0.7410,-0.8153,-0.7376,-0.8201,-0.7331);
        s.bezierCurveTo(-0.8249,-0.7286,-0.8296,-0.7202,-0.8341,-0.7079);
        s.lineTo(-0.8343,-0.3688);
        s.bezierCurveTo(-0.8387,-0.3552,-0.8431,-0.3466,-0.8474,-0.3430);
        s.bezierCurveTo(-0.8518,-0.3395,-0.8594,-0.3365,-0.8703,-0.3341);
        s.lineTo(-1.0701,-0.3337);
        s.bezierCurveTo(-1.0806,-0.3298,-1.0878,-0.3261,-1.0920,-0.3227);
        s.bezierCurveTo(-1.0961,-0.3193,-1.0992,-0.3157,-1.1013,-0.3120);
        s.bezierCurveTo(-1.1034,-0.3082,-1.1054,-0.3012,-1.1073,-0.2910);
        s.lineTo(-1.1075,-0.2090);
        s.bezierCurveTo(-1.1055,-0.1926,-1.1028,-0.1783,-1.0992,-0.1660);
        s.bezierCurveTo(-1.0957,-0.1537,-1.0911,-0.1419,-1.0853,-0.1306);
        s.bezierCurveTo(-1.0796,-0.1194,-1.0727,-0.1086,-1.0647,-0.0982);
        s.bezierCurveTo(-1.0567,-0.0879,-1.0474,-0.0782,-1.0368,-0.0693);
        s.bezierCurveTo(-1.0262,-0.0604,-1.0139,-0.0523,-0.9999,-0.0451);
        s.bezierCurveTo(-0.9859,-0.0378,-0.9646,-0.0309,-0.9359,-0.0244);
        s.lineTo(-0.2515,-0.0230);
        s.lineTo(-0.1870,-0.0262);
        s.bezierCurveTo(-0.1644,-0.0337,-0.1486,-0.0398,-0.1393,-0.0444);
        s.bezierCurveTo(-0.1301,-0.0491,-0.1211,-0.0548,-0.1123,-0.0615);
        s.bezierCurveTo(-0.1035,-0.0683,-0.0955,-0.0754,-0.0882,-0.0827);
        s.bezierCurveTo(-0.0810,-0.0900,-0.0747,-0.0975,-0.0694,-0.1052);
        s.bezierCurveTo(-0.0642,-0.1129,-0.0589,-0.1221,-0.0536,-0.1327);
        s.bezierCurveTo(-0.0483,-0.1433,-0.0418,-0.1626,-0.0341,-0.1906);
        s.closePath();
      }),
      buildShape((s) => {
        s.moveTo(1.0835,-0.0820);
        s.lineTo(1.0810,-0.1588);
        s.bezierCurveTo(1.0752,-0.1786,1.0695,-0.1936,1.0638,-0.2039);
        s.bezierCurveTo(1.0582,-0.2141,1.0526,-0.2225,1.0469,-0.2289);
        s.bezierCurveTo(1.0412,-0.2354,1.0295,-0.2458,1.0117,-0.2601);
        s.lineTo(0.8139,-0.3852);
        s.lineTo(0.8841,-0.4323);
        s.lineTo(1.0096,-0.5102);
        s.bezierCurveTo(1.0318,-0.5286,1.0458,-0.5417,1.0519,-0.5493);
        s.bezierCurveTo(1.0579,-0.5570,1.0622,-0.5631,1.0649,-0.5678);
        s.bezierCurveTo(1.0676,-0.5724,1.0705,-0.5794,1.0737,-0.5886);
        s.bezierCurveTo(1.0769,-0.5978,1.0792,-0.6057,1.0807,-0.6121);
        s.bezierCurveTo(1.0822,-0.6186,1.0832,-0.6280,1.0836,-0.6403);
        s.lineTo(1.0815,-0.7110);
        s.bezierCurveTo(1.0765,-0.7219,1.0718,-0.7294,1.0674,-0.7333);
        s.bezierCurveTo(1.0631,-0.7372,1.0582,-0.7404,1.0527,-0.7428);
        s.bezierCurveTo(1.0472,-0.7451,1.0401,-0.7467,1.0312,-0.7475);
        s.lineTo(0.5927,-0.7464);
        s.lineTo(0.5902,-0.7223);
        s.lineTo(0.5900,-0.5450);
        s.bezierCurveTo(0.5877,-0.5382,0.5852,-0.5327,0.5823,-0.5286);
        s.bezierCurveTo(0.5795,-0.5246,0.5759,-0.5210,0.5716,-0.5180);
        s.bezierCurveTo(0.5672,-0.5149,0.5628,-0.5130,0.5584,-0.5121);
        s.bezierCurveTo(0.5539,-0.5112,0.5491,-0.5111,0.5440,-0.5119);
        s.bezierCurveTo(0.5389,-0.5126,0.5346,-0.5140,0.5312,-0.5162);
        s.bezierCurveTo(0.5278,-0.5183,0.5243,-0.5215,0.5208,-0.5256);
        s.bezierCurveTo(0.5173,-0.5297,0.5135,-0.5365,0.5096,-0.5461);
        s.lineTo(0.5089,-0.7438);
        s.lineTo(0.5066,-0.7473);
        s.lineTo(0.0599,-0.7474);
        s.bezierCurveTo(0.0497,-0.7448,0.0425,-0.7422,0.0384,-0.7396);
        s.bezierCurveTo(0.0343,-0.7370,0.0308,-0.7340,0.0279,-0.7306);
        s.bezierCurveTo(0.0251,-0.7271,0.0217,-0.7199,0.0179,-0.7089);
        s.lineTo(0.0166,-0.6270);
        s.bezierCurveTo(0.0186,-0.6133,0.0218,-0.6004,0.0260,-0.5881);
        s.bezierCurveTo(0.0302,-0.5758,0.0348,-0.5655,0.0400,-0.5572);
        s.bezierCurveTo(0.0451,-0.5488,0.0601,-0.5332,0.0849,-0.5102);
        s.lineTo(0.2638,-0.3988);
        s.bezierCurveTo(0.2770,-0.3884,0.2776,-0.3786,0.2659,-0.3694);
        s.lineTo(0.0935,-0.2633);
        s.bezierCurveTo(0.0698,-0.2442,0.0558,-0.2324,0.0517,-0.2280);
        s.bezierCurveTo(0.0475,-0.2235,0.0422,-0.2148,0.0356,-0.2018);
        s.bezierCurveTo(0.0290,-0.1889,0.0246,-0.1783,0.0224,-0.1701);
        s.bezierCurveTo(0.0203,-0.1619,0.0184,-0.1496,0.0169,-0.1332);
        s.lineTo(0.0174,-0.0676);
        s.bezierCurveTo(0.0232,-0.0520,0.0283,-0.0419,0.0328,-0.0375);
        s.bezierCurveTo(0.0372,-0.0331,0.0420,-0.0299,0.0471,-0.0279);
        s.bezierCurveTo(0.0523,-0.0260,0.0610,-0.0245,0.0733,-0.0237);
        s.lineTo(0.5066,-0.0236);
        s.bezierCurveTo(0.5082,-0.0256,0.5093,-0.0413,0.5099,-0.0707);
        s.lineTo(0.5099,-0.1844);
        s.bezierCurveTo(0.5135,-0.1960,0.5168,-0.2037,0.5199,-0.2075);
        s.bezierCurveTo(0.5229,-0.2112,0.5261,-0.2142,0.5294,-0.2164);
        s.bezierCurveTo(0.5326,-0.2186,0.5367,-0.2202,0.5415,-0.2214);
        s.bezierCurveTo(0.5462,-0.2225,0.5514,-0.2226,0.5570,-0.2217);
        s.bezierCurveTo(0.5625,-0.2207,0.5670,-0.2193,0.5703,-0.2173);
        s.bezierCurveTo(0.5736,-0.2153,0.5769,-0.2122,0.5802,-0.2081);
        s.bezierCurveTo(0.5835,-0.2039,0.5868,-0.1967,0.5900,-0.1865);
        s.lineTo(0.5903,-0.0420);
        s.lineTo(0.5927,-0.0239);
        s.lineTo(1.0179,-0.0233);
        s.bezierCurveTo(1.0322,-0.0240,1.0418,-0.0251,1.0465,-0.0267);
        s.bezierCurveTo(1.0513,-0.0283,1.0559,-0.0306,1.0602,-0.0335);
        s.bezierCurveTo(1.0645,-0.0364,1.0682,-0.0398,1.0713,-0.0435);
        s.bezierCurveTo(1.0745,-0.0473,1.0771,-0.0523,1.0793,-0.0584);
        s.bezierCurveTo(1.0815,-0.0645,1.0829,-0.0724,1.0835,-0.0820);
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
          [0, 5, 0],
          [6, 3, 0],
          [-4, -5, 0],
          [4, -5, 0],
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
