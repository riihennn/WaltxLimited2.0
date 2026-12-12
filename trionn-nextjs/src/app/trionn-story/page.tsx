"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE_NS from "three";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import ScrollDownIndicator from "@/components/common/ScrollDownIndicator";
import { useSiteSound } from "@/context/SiteSoundContext";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

const SPARK_AUDIO_URL = "/audio/name-story-spark.mp3";

const NOISE_GLSL = `
float hash(float n){return fract(sin(n)*43758.5453);}
float noise(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);float n=p.x+p.y*157.+113.*p.z;return mix(mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+157.),hash(n+158.),f.x),f.y),mix(mix(hash(n+113.),hash(n+114.),f.x),mix(hash(n+270.),hash(n+271.),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.02+vec3(.4,.3,.1);a*=.5;}return v;}`;

function startGalaxyBackground(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const getPR = () => (window.innerWidth < 768 ? 1 : 1.5);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, getPR()));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    600
  );
  camera.position.set(0, 45, 75);
  camera.lookAt(0, 0, 0);

  let prevW = window.innerWidth;
  const onResize = () => {
    if (window.innerWidth !== prevW) {
      prevW = window.innerWidth;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, getPR()));
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    }
  };
  window.addEventListener("resize", onResize);

  const sunMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader:
      "varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `precision highp float;varying vec3 vN;varying vec3 vP;uniform float uTime;${NOISE_GLSL}void main(){float f=fbm(vP*1.8+vec3(uTime*.12,uTime*.09,uTime*.07));vec3 col=mix(mix(vec3(.72,.18,.02),vec3(1.,.48,.06),f),vec3(1.,.96,.72),smoothstep(.45,.82,f));col=mix(col,vec3(.28,.06,.01),smoothstep(.62,.78,fbm(vP*3.5+vec3(uTime*.06)))*.55);col+=vec3(1.,.55,.12)*pow(1.-max(0.,dot(vN,vec3(0.,0.,1.))),2.)*1.5;gl_FragColor=vec4(col,1.);}`,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 64, 64), sunMat);
  scene.add(sun);

  const coronaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader:
      "varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `precision highp float;varying vec3 vN;uniform float uTime;${NOISE_GLSL}void main(){float rim=1.-abs(dot(vN,vec3(0.,0.,1.)));gl_FragColor=vec4(1.,.6,.15,pow(rim,1.8)*.55*(.8+.2*noise(vN*5.+vec3(uTime*.3))));}`,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const corona = new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 32), coronaMat);
  scene.add(corona);

  scene.add(new THREE.PointLight(0xfff5e0, 3.5, 200));
  scene.add(new THREE.AmbientLight(0x111133, 0.4));

  const orbitColors = ["#4488ff", "#ff8844", "#ff4422", "#44ccdd", "#aa44ff", "#ffcc22"];
  const planetMats: THREE.ShaderMaterial[] = [];
  const atmoMats: THREE.ShaderMaterial[] = [];
  const orbitMats: THREE.ShaderMaterial[] = [];
  const planets: {
    pivot: THREE.Group;
    planet: THREE.Mesh;
    def: { orb: number; spd: number; tilt: number; rad: number; type: string; atmo: string; rings: boolean; phase: number };
  }[] = [];
  let earthMesh: THREE.Mesh | null = null;

  const planetDefs = [
    { orb: 8, spd: 0.35, tilt: 0.1, rad: 1, type: "ice", atmo: "#66bbff", rings: false, phase: 0 },
    { orb: 13, spd: 0.22, tilt: 0.3, rad: 3, type: "earth", atmo: "#2255cc", rings: false, phase: 1.1 },
    { orb: 18, spd: 0.15, tilt: -0.2, rad: 0.9, type: "lava", atmo: "#aa3311", rings: false, phase: 2.3 },
    { orb: 24, spd: 0.1, tilt: 0.5, rad: 1.5, type: "ice", atmo: "#2299bb", rings: true, phase: 3.7 },
    { orb: 30, spd: 0.07, tilt: -0.1, rad: 1.3, type: "purple", atmo: "#7722bb", rings: false, phase: 5 },
    { orb: 37, spd: 0.045, tilt: 0.35, rad: 1.1, type: "gold", atmo: "#cc8811", rings: true, phase: 0.5 },
  ];

  planetDefs.forEach((def, idx) => {
    const g = new THREE.Group();
    const tiltG = new THREE.Group();
    tiltG.rotation.x = def.tilt;
    g.add(tiltG);
    scene.add(g);

    const pts: THREE.Vector3[] = [];
    const prog: number[] = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * def.orb, 0, Math.sin(a) * def.orb));
      prog.push(i / 256);
    }
    const orbGeo = new THREE.BufferGeometry().setFromPoints(pts);
    orbGeo.setAttribute("aP", new THREE.Float32BufferAttribute(prog, 1));
    const orbMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(orbitColors[idx]) } },
      vertexShader:
        "attribute float aP;varying float vP;void main(){vP=aP;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "precision highp float;varying float vP;uniform vec3 uColor;uniform float uTime;void main(){gl_FragColor=vec4(uColor,.13+.06*sin(vP*6.283+uTime*1.5));}",
      transparent: true,
      depthWrite: false,
    });
    orbitMats.push(orbMat);
    tiltG.add(new THREE.Line(orbGeo, orbMat));

    const pivot = new THREE.Group();
    pivot.rotation.y = def.phase;
    tiltG.add(pivot);

    let snippet = "";
    if (def.type === "earth") {
      snippet =
        "float land=fbm(vN*2.5+vec3(1.3,2.1,.7));float cloud=fbm(vN*3.+vec3(uTime*.04,0.,uTime*.03));vec3 ocean=vec3(.04,.14,.48);col=mix(ocean,mix(vec3(.18,.34,.10),vec3(.42,.32,.14),smoothstep(.5,.7,land)),smoothstep(.4,.54,land));col=mix(col,vec3(.88,.92,1.),smoothstep(.75,.92,abs(vN.y)));col=mix(col,vec3(.92,.94,.97),smoothstep(.52,.68,cloud)*.75);";
    } else if (def.type === "lava") {
      snippet =
        "float lava=fbm(vN*3.+vec3(uTime*.025));float crack=fbm(vN*6.);col=mix(vec3(.48,.12,.06),vec3(.22,.06,.03),crack);col=mix(col,vec3(.95,.28,.02),smoothstep(.62,.82,lava));col=mix(col,vec3(1.,.6,.0),smoothstep(.82,.96,lava));";
    } else if (def.type === "ice") {
      snippet =
        "float crack=fbm(vN*5.+vec3(1.));col=mix(vec3(.05,.18,.42),vec3(.38,.72,.82),smoothstep(.3,.65,crack));col=mix(col,vec3(.82,.92,.97),smoothstep(.72,.9,crack));col+=vec3(0.,.15,.25)*exp(-fbm(vN*2.)*4.)*.4;";
    } else if (def.type === "purple") {
      snippet =
        "float plasma=fbm(vN*2.+vec3(uTime*.06));float p2=fbm(vN*4.-vec3(uTime*.04));col=mix(vec3(.28,.04,.55),vec3(.72,.14,.82),plasma);col=mix(col,vec3(.1,.35,.65),p2*.5);col+=vec3(.5,.1,.8)*exp(-plasma*plasma*2.)*.3;";
    } else {
      snippet =
        "float melt=fbm(vN*3.+vec3(uTime*.018));float hot=fbm(vN*6.);col=mix(vec3(.55,.35,.04),vec3(.85,.65,.08),melt);col=mix(col,vec3(1.,.42,.0),smoothstep(.72,.92,hot));";
    }

    const pMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uLight: { value: new THREE.Vector3(0, 0, 0) },
        uCam: { value: new THREE.Vector3() },
      },
      vertexShader:
        "varying vec3 vN;varying vec3 vWP;void main(){vN=normalize(normalMatrix*normal);vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `precision highp float;varying vec3 vN;varying vec3 vWP;uniform float uTime;uniform vec3 uLight,uCam;${NOISE_GLSL}void main(){vec3 col=vec3(0.);${snippet}vec3 ld=normalize(uLight-vWP);vec3 vd=normalize(uCam-vWP);float diff=max(0.,dot(vN,ld));float spec=pow(max(0.,dot(reflect(-ld,vN),vd)),28.);float term=smoothstep(-.06,.18,dot(vN,ld));col=mix(col*.06,col*(diff*.9+.07)+vec3(.8,.9,1.)*spec*.2,term);col+=col*pow(1.-max(0.,dot(vN,vd)),2.2)*.3;gl_FragColor=vec4(col,1.);}`,
    });
    planetMats.push(pMat);

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.rad, 64, 64), pMat);
    mesh.position.x = def.orb;
    pivot.add(mesh);

    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uCam: { value: new THREE.Vector3() },
        uColor: { value: new THREE.Color(def.atmo) },
      },
      vertexShader:
        "varying vec3 vN;varying vec3 vWP;void main(){vN=normalize(normalMatrix*normal);vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "precision highp float;varying vec3 vN;varying vec3 vWP;uniform vec3 uCam,uColor;void main(){float rim=1.-max(0.,dot(normalize(vN),normalize(uCam-vWP)));gl_FragColor=vec4(uColor,pow(rim,3.)*.72);}",
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    atmoMats.push(atmoMat);
    mesh.add(new THREE.Mesh(new THREE.SphereGeometry(1.12 * def.rad, 32, 32), atmoMat));

    if (def.rings) {
      const rPts: THREE.Vector3[] = [];
      const rr = 1.42 * def.rad;
      for (let i = 0; i < 160; i++) {
        const a = (i / 160) * Math.PI * 2;
        rPts.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, 0));
      }
      const rGeo = new THREE.BufferGeometry().setFromPoints(rPts);
      const rMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(def.atmo),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const rLoop = new THREE.LineLoop(rGeo, rMat);
      rLoop.renderOrder = 3;
      mesh.add(rLoop);
    }

    if (idx === 1) earthMesh = mesh;
    planets.push({ pivot, planet: mesh, def });
  });

  const sPos = new Float32Array(12000);
  const sSize = new Float32Array(4000);
  const sCol = new Float32Array(12000);
  for (let i = 0; i < 4000; i++) {
    const r = 150 + 200 * Math.random();
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    sPos[3 * i] = r * Math.sin(ph) * Math.cos(th);
    sPos[3 * i + 1] = r * Math.sin(ph) * Math.sin(th);
    sPos[3 * i + 2] = r * Math.cos(ph);
    sSize[i] = 0.5 + 2.5 * Math.random();
    const warm = Math.random() > 0.7;
    sCol[3 * i] = warm ? 1 : 0.8 + 0.2 * Math.random();
    sCol[3 * i + 1] = warm ? 0.9 : 0.85 + 0.15 * Math.random();
    sCol[3 * i + 2] = warm ? 0.6 : 1;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
  starGeo.setAttribute("aColor", new THREE.BufferAttribute(sCol, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader:
          "attribute float aSize;attribute vec3 aColor;varying vec3 vC;uniform float uTime;float hash(float n){return fract(sin(n)*43758.5453);}void main(){vC=aColor;float tw=.7+.3*sin(uTime*(1.+hash(aSize*137.))+aSize*20.);gl_PointSize=aSize*tw*(300./length((modelViewMatrix*vec4(position,1.)).xyz));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "precision highp float;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.3,1.,d);if(a<.01)discard;gl_FragColor=vec4(vC,a);}",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );

  const nebulaMats: THREE.ShaderMaterial[] = [];
  (
    [
      [-25, 6, -18, 50, "#1a0845", 0.2],
      [22, -4, 28, 42, "#2d0535", 0.16],
      [8, 14, -38, 55, "#050d30", 0.22],
      [-18, -8, 32, 46, "#1a0535", 0.18],
      [35, 5, -8, 38, "#300825", 0.14],
      [-12, 18, 22, 44, "#080530", 0.16],
      [0, -20, -28, 50, "#250840", 0.17],
    ] as [number, number, number, number, string, number][]
  ).forEach(([x, y, z, sz, col, op], idx) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(col) },
        uOp: { value: op },
        uOff: { value: idx },
      },
      vertexShader:
        "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `precision highp float;varying vec2 vUv;uniform vec3 uColor;uniform float uTime,uOp,uOff;${NOISE_GLSL}void main(){vec2 c=vUv-.5;float r=length(c);vec3 np=vec3(c*1.8+(uTime*.015+uOff)*.1,uTime*.012);float f=fbm(np);float mask=smoothstep(.5,.0,r)*smoothstep(.1,.5,f);float alpha=mask*uOp*(1.+.15*sin(uTime*.3+uOff));if(alpha<.002)discard;gl_FragColor=vec4(mix(uColor,uColor*2.2+vec3(.2,.05,.5)*smoothstep(.6,.9,f)*.3,f*.5),alpha);}`,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    nebulaMats.push(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    scene.add(mesh);
  });

  const keyframes = [
    { pos: new THREE.Vector3(0, 45, 75), look: new THREE.Vector3(0, 0, 0) },
    { pos: new THREE.Vector3(25, 20, 55), look: new THREE.Vector3(0, 0, 0) },
    { pos: new THREE.Vector3(-35, 12, 35), look: new THREE.Vector3(0, 0, 0) },
    { pos: new THREE.Vector3(15, 8, 20), look: new THREE.Vector3(0, 0, 0) },
    { pos: new THREE.Vector3(10, 12, 22), look: new THREE.Vector3(0, 2, 0) },
    { pos: new THREE.Vector3(0, 10, 18), look: new THREE.Vector3(0, 0, 0) },
  ];

  let targetScroll = 0;
  let smoothScroll = 0;
  let mx = 0.5;
  let my = 0.5;
  const onScroll = () => {
    targetScroll = window.scrollY;
  };
  const onMove = (e: MouseEvent) => {
    mx = e.clientX / window.innerWidth;
    my = 1 - e.clientY / window.innerHeight;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("mousemove", onMove, { passive: true });

  const camPos = new THREE.Vector3(0, 45, 75);
  const camLook = new THREE.Vector3();
  const smoothstep = (t: number) => t * t * (3 - 2 * t);
  const t0 = Date.now();
  let rafId = 0;
  let stopped = false;

  const render = () => {
    if (stopped) return;
    rafId = requestAnimationFrame(render);
    const t = (Date.now() - t0) / 1000;
    smoothScroll += (targetScroll - smoothScroll) * 0.055;
    const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(smoothScroll / maxS, 1);
    const seg = p * (keyframes.length - 1);
    const idx = Math.min(Math.floor(seg), keyframes.length - 2);
    const f = smoothstep(seg - idx);

    const pos = new THREE.Vector3().lerpVectors(
      keyframes[idx].pos,
      keyframes[idx + 1].pos,
      f
    );
    const look = new THREE.Vector3().lerpVectors(
      keyframes[idx].look,
      keyframes[idx + 1].look,
      f
    );
    pos.x += (mx - 0.5) * 5;
    pos.y += (my - 0.5) * 2.5;
    camPos.lerp(pos, 0.045);
    camLook.lerp(look, 0.045);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    scene.rotation.y = 0.012 * t + 0.35 * p;
    planets.forEach(({ pivot, planet, def }) => {
      pivot.rotation.y += 0.012 * def.spd;
      planet.rotation.y += 0.055 * def.spd;
    });

    const isMobile = window.innerWidth < 600;
    const endZoom = smoothstep(
      Math.max(0, Math.min(1, (p - (isMobile ? 0.68 : 0.78)) / (isMobile ? 0.18 : 0.16)))
    );
    sun.visible = endZoom < 0.98;
    corona.visible = endZoom < 0.98;
    if (earthMesh) {
      earthMesh.position.x = 13 * (1 - endZoom);
      earthMesh.scale.setScalar(1 + 0.08 * endZoom);
      earthMesh.rotation.y += 0.006;
    }

    [sunMat, coronaMat, ...planetMats, ...atmoMats, ...orbitMats, ...nebulaMats].forEach(
      (m) => {
        if (m.uniforms?.uTime) m.uniforms.uTime.value = t;
      }
    );
    planetMats.forEach((m) => m.uniforms?.uCam?.value.copy(camera.position));
    atmoMats.forEach((m) => m.uniforms?.uCam?.value.copy(camera.position));

    scene.children.forEach((c) => {
      const m = c as THREE_NS.Mesh;
      if (m.isMesh && m.geometry?.type === "PlaneGeometry") {
        m.lookAt(camera.position);
      }
      if ((c as THREE_NS.Points).isPoints) {
        const mat = (c as THREE_NS.Points).material as THREE_NS.ShaderMaterial;
        if (mat?.uniforms?.uTime) mat.uniforms.uTime.value = t;
      }
    });

    renderer.render(scene, camera);
  };
  render();

  return () => {
    stopped = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("mousemove", onMove);
    renderer.dispose();
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material?.dispose();
    });
  };
}

interface Pt {
  x: number;
  y: number;
  nx: number;
  ny: number;
  t: number;
}

interface NodeDot {
  el: Element | null;
  dotX: number;
  dotY: number;
  baseDotY?: number;
  lineT: number;
  opacity: number;
  phase: number;
  _touched: boolean;
  lockOpacity: boolean;
  role: string;
  noSpark?: boolean;
  noDot?: boolean;
}

interface SparkItem {
  pts: { x: number; y: number }[];
  branch: { x: number; y: number }[] | null;
  life: number;
  max: number;
  on: boolean;
  col: number;
}

function initSplineCanvas(canvas: HTMLCanvasElement) {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const ctx = canvas.getContext("2d")!;
  let w = 0;
  let h = 0;
  let time = 0;
  let audioCooldown = 0;

  let path1: Pt[] = [];
  let path2: Pt[] = [];
  let path3: Pt[] = [];
  let dots: NodeDot[] = [];
  let topY = 0;
  let maxStartY = 0;
  let botY = 0;
  let scrollStartY: number | null = null;
  let targetProg = 0;
  let smoothProg = 0;
  const sparkedRoles = new Set<string>();
  let flashes: { x: number; y: number; life: number; maxLife: number }[] = [];

  let audioCtx: AudioContext | null = null;
  let sparkBuf: AudioBuffer | null = null;
  let gainNode: GainNode | null = null;
  let bufReady = false;
  let muted = false;
  let audioInit = false;
  let fallbackAudios: HTMLAudioElement[] | null = null;
  let fallbackIdx = 0;
  let fallbackPrimed = false;

  const ensureFallback = () => {
    if (!fallbackAudios) {
      fallbackAudios = Array.from({ length: 5 }, () => {
        const a = new Audio(SPARK_AUDIO_URL);
        a.preload = "auto";
        a.volume = 0.9;
        return a;
      });
    }
  };

  const initAudio = () => {
    ensureFallback();
    if (!audioCtx && !audioInit) {
      audioInit = true;
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtx = new AC();
        gainNode = audioCtx.createGain();
        gainNode.gain.value = 0.9;
        gainNode.connect(audioCtx.destination);
        fetch(SPARK_AUDIO_URL)
          .then((r) => {
            if (!r.ok) throw new Error("fetch failed");
            return r.arrayBuffer();
          })
          .then((b) => audioCtx!.decodeAudioData(b))
          .then((buf) => {
            sparkBuf = buf;
            bufReady = true;
          })
          .catch(() => {});
      } catch {}
    }
  };

  const playFallback = () => {
    try {
      ensureFallback();
      const a = fallbackAudios![fallbackIdx++ % fallbackAudios!.length];
      a.pause();
      a.currentTime = 0;
      a.volume = 0.9;
      a.playbackRate = 0.7 + 0.6 * Math.random();
      a.play().catch(() => {});
      audioCooldown = 0.05;
    } catch {}
  };

  const unlockAudio = () => {
    initAudio();
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    ["pointerdown", "mousedown", "click", "wheel", "keydown", "touchstart"].forEach(
      (ev) => document.removeEventListener(ev, unlockAudio)
    );
  };
  ["pointerdown", "mousedown", "click", "wheel", "keydown", "touchstart"].forEach(
    (ev) => document.addEventListener(ev, unlockAudio, { passive: true })
  );

  const crLerp = (x0: number, y0: number, x1: number, y1: number, t0: number, t1: number, t: number) => {
    if (Math.abs(t1 - t0) < 1e-10) return [x0, y0];
    const u = (t - t0) / (t1 - t0);
    return [x0 + u * (x1 - x0), y0 + u * (y1 - y0)];
  };

  const buildSpline = (pts: { x: number; y: number }[]): Pt[] => {
    const out: Pt[] = [];
    const segs = pts.length - 1;
    const knots = [0];
    for (let i = 0; i < segs; i++) {
      knots.push(knots[i] + Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y));
    }
    for (let i = 0; i < segs; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(segs, i + 2)];
      const k0 = knots[Math.max(0, i - 1)];
      const k1 = knots[i];
      const k2 = knots[i + 1];
      const k3 = knots[Math.min(segs, i + 2)];
      for (let s = 0; s <= 200; s++) {
        if (s === 0 && out.length) continue;
        const t = k1 + (s / 200) * (k2 - k1);
        const [a1x, a1y] = crLerp(p0.x, p0.y, p1.x, p1.y, k0, k1, t);
        const [a2x, a2y] = crLerp(p1.x, p1.y, p2.x, p2.y, k1, k2, t);
        const [a3x, a3y] = crLerp(p2.x, p2.y, p3.x, p3.y, k2, k3, t);
        const [b1x, b1y] = crLerp(a1x, a1y, a2x, a2y, k0, k2, t);
        const [b2x, b2y] = crLerp(a2x, a2y, a3x, a3y, k1, k3, t);
        const [cx, cy] = crLerp(b1x, b1y, b2x, b2y, k1, k2, t);
        out.push({ x: cx, y: cy, nx: 0, ny: 1, t: 0 });
      }
    }
    let total = 0;
    const acc = [0];
    for (let i = 1; i < out.length; i++) {
      total += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y);
      acc.push(total);
    }
    const norm = total || 1;
    for (let i = 0; i < out.length; i++) out[i].t = acc[i] / norm;
    for (let i = 0; i < out.length; i++) {
      const a = out[Math.max(0, i - 1)];
      const b = out[Math.min(out.length - 1, i + 1)];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      out[i].nx = -dy / len;
      out[i].ny = dx / len;
    }
    return out;
  };

  const applyWave = (pts: Pt[], seed: number) => {
    const amp = 0.022 * w;
    const phase = 0.5 * time + 2.1 * seed;
    return pts.map((p) => {
      const env = 1;
      const a = p.t * Math.PI * 32 + phase;
      const d1 = Math.cos(a) * amp * env;
      const d2 = Math.sin(a) * amp * 0.35 * env;
      return {
        ...p,
        x: p.x + p.nx * d1 - p.ny * d2,
        y: p.y + p.ny * d1 + p.nx * d2,
      };
    });
  };

  let mascotEnd: { x: number; y: number } | null = null;

  const rebuild = () => {
    const imgs = [...document.querySelectorAll<HTMLImageElement>(".trimurti-images img")];
    if (imgs.length < 3) return;
    const sy = window.scrollY;
    const cx = w / 2;
    scrollStartY = null;
    mascotEnd = null;

    const finalTarget =
      document.querySelector(".story-final-section h2") ||
      document.getElementById("line-end-target");
    const finalRect = finalTarget?.getBoundingClientRect() ?? null;
    const endX = finalRect ? finalRect.left + finalRect.width / 2 : cx;
    botY = finalRect ? finalRect.top + sy + finalRect.height / 2 : sy + 2.2 * h;

    const startPts = imgs.slice(0, 3).map((el) => {
      const prevT = el.style.transform;
      const prevW = el.style.willChange;
      el.style.transform = "none";
      el.style.willChange = "auto";
      const r = el.getBoundingClientRect();
      el.style.transform = prevT;
      el.style.willChange = prevW;
      return { x: r.left + r.width / 2, y: r.bottom + sy + 2 };
    });

    topY = Math.min(startPts[0].y, startPts[1].y, startPts[2].y);
    maxStartY = Math.max(startPts[0].y, startPts[1].y, startPts[2].y);

    const touchedMap: Record<string, boolean> = {};
    dots.forEach((d) => {
      if (d.role) touchedMap[d.role] = d._touched;
    });

    dots = startPts.map((pt, idx) => ({
      el: imgs[idx],
      dotX: pt.x,
      dotY: pt.y,
      lineT: 0,
      opacity: 1,
      phase: Math.random() * Math.PI * 2,
      _touched: false,
      lockOpacity: true,
      role: `start-${idx}`,
      noSpark: true,
    }));

    const spread = Math.max(18, Math.min(34, 0.018 * w));
    const c1 = [{ x: startPts[0].x, y: startPts[0].y }];
    const c2 = [{ x: startPts[1].x, y: startPts[1].y }];
    const c3 = [{ x: startPts[2].x, y: startPts[2].y }];

    const sampleEl = (sel: string, px: number, py: number, fb: { x: number; y: number }) => {
      const el = document.querySelector(sel);
      if (!el) return fb;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * px, y: r.top + sy + r.height * py };
    };
    const pushFan = (pt: { x: number; y: number }, s?: number) => {
      const d = s || spread;
      c1.push({ x: pt.x - d, y: pt.y });
      c2.push({ x: pt.x, y: pt.y });
      c3.push({ x: pt.x + d, y: pt.y });
    };
    const pushPinch = (pt: { x: number; y: number }) => {
      c1.push({ x: pt.x, y: pt.y });
      c2.push({ x: pt.x, y: pt.y });
      c3.push({ x: pt.x, y: pt.y });
    };

    const onnPt = sampleEl(".onn-title", 0.5, 0.52, { x: cx, y: maxStartY + 0.75 * h });
    let mStart = { x: cx, y: onnPt.y + h };
    let mEnd = { x: cx, y: mStart.y + 2.6 * h };
    const mSec = document.querySelector<HTMLElement>(".mascot-scroll-section");
    if (mSec) {
      mStart = { x: cx, y: mSec.getBoundingClientRect().top + sy + 0.5 * h };
      mEnd = { x: cx, y: mStart.y + mSec.offsetHeight - h };
    }
    mascotEnd = mEnd;

    const narPt = sampleEl(".section-five-wrap img", 0.5, 0.12, { x: cx, y: mEnd.y + h });
    const endPt = { x: endX, y: botY };

    [onnPt, mStart, narPt, endPt].forEach((pt, idx) => {
      let el: Element | null = finalTarget;
      let role = "final";
      if (idx === 0) {
        el = document.querySelector(".onn-title");
        role = "onn";
      } else if (idx === 1) {
        el = document.querySelector(".mascot-pin");
        role = "mascot-title";
      } else if (idx === 2) {
        el = document.querySelector(".section-five-wrap img");
        role = "narasimha";
      }
      dots.push({
        el,
        dotX: pt.x,
        dotY: pt.y,
        baseDotY: pt.y,
        lineT: 0,
        opacity: 1,
        phase: Math.random() * Math.PI * 2,
        _touched: touchedMap[role] || false,
        lockOpacity: true,
        role,
        noSpark: role === "mascot-title",
        noDot: role === "mascot-title",
      });
    });

    pushFan({ x: cx - 0.22 * w, y: Math.max(maxStartY + 0.26 * h, onnPt.y - 0.36 * h) }, 2 * spread);
    pushPinch(onnPt);
    pushFan({ x: cx + 0.18 * w, y: onnPt.y + 0.2 * h }, 2 * spread);
    pushPinch(mStart);
    pushFan({ x: cx, y: mStart.y + (mEnd.y - mStart.y) * 0.25 }, 3 * spread);
    pushFan({ x: cx, y: mStart.y + (mEnd.y - mStart.y) * 0.5 }, 3 * spread);
    pushFan({ x: cx, y: mStart.y + (mEnd.y - mStart.y) * 0.75 }, 3 * spread);
    pushPinch(mEnd);
    pushFan({ x: cx - 0.16 * w, y: mEnd.y + 0.28 * h }, 2 * spread);
    pushPinch(narPt);
    pushFan({ x: endX, y: Math.max(narPt.y + 0.24 * h, botY - 0.28 * h) }, 2 * spread);
    pushPinch(endPt);

    path1 = buildSpline(c1);
    path2 = buildSpline(c2);
    path3 = buildSpline(c3);

    const triSec = document.querySelector<HTMLElement>(".trimurti-section");
    if (triSec) {
      scrollStartY = Math.max(
        0,
        triSec.getBoundingClientRect().top + sy + 0.45 * triSec.offsetHeight
      );
    }
    const milestones = [maxStartY, onnPt.y, mStart.y, mEnd.y, narPt.y, botY];
    const span = Math.max(1, botY - topY);
    const table = [{ y: topY, t: 0 }];
    milestones.forEach((my) => table.push({ y: my, t: clamp01((my - topY) / span) }));
    table.push({ y: botY + 1, t: 1 });

    const remapT = (arr: Pt[]) => {
      let ti = 0;
      for (let i = 0; i < arr.length; i++) {
        const y = arr[i].y;
        while (ti < table.length - 2 && y > table[ti + 1].y) ti++;
        const a = table[ti];
        const b = table[ti + 1];
        const dy = b.y - a.y;
        const u = dy < 1 ? 0 : Math.max(0, Math.min(1, (y - a.y) / dy));
        arr[i].t = a.t + u * (b.t - a.t);
      }
    };
    remapT(path1);
    remapT(path2);
    remapT(path3);
  };

  const sparkPool: SparkItem[] = Array.from({ length: 14 }, () => ({
    pts: [],
    branch: null,
    life: 0,
    max: 0,
    on: false,
    col: 0x88ddff,
  }));
  const sparkCols = [0xffffff, 0x88ddff, 0x44aaff, 0x0066ff, 0x00ccff, 0xaaddff, 0x0044cc];

  const drawCurve = (pts: Pt[], prog: number, sy: number) => {
    if (!pts.length || prog <= 0) return;
    ctx.save();
    ctx.strokeStyle = "rgba(48,54,64,1)";
    ctx.lineWidth = 1;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = 1;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < pts.length && pts[i].t <= prog; i++) {
      const px = pts[i].x;
      const py = pts[i].y - sy;
      if (px < -10 || px > w + 10) {
        started = false;
        continue;
      }
      if (started) ctx.lineTo(px, py);
      else {
        ctx.moveTo(px, py);
        started = true;
      }
    }
    if (started) ctx.stroke();
    ctx.restore();
  };

  let lastTs = 0;
  let rafId = 0;
  let destroyed = false;

  const frame = (now: number) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    time += dt;

    const sy = window.scrollY;
    if (!path1.length) {
      targetProg = 0;
      smoothProg = 0;
    } else {
      const s0 = scrollStartY !== null ? scrollStartY : Math.max(0, topY - 0.5 * h);
      const s1 = Math.max(s0 + 1, botY - 0.6 * h);
      const raw = clamp01((sy - s0) / (s1 - s0));
      smoothProg += (raw - smoothProg) * 0.14;
      if (raw === 1 && smoothProg > 0.99) smoothProg = 1;
      if (raw === 0) smoothProg = 0;
      targetProg = smoothProg;
    }

    if (mascotEnd) {
      dots.forEach((d) => {
        if (d.role === "mascot-title") {
          d.dotY = Math.max(d.baseDotY ?? d.dotY, Math.min(mascotEnd!.y, sy + 0.5 * h));
        }
      });
    }

    const w1 = applyWave(path1, 1);
    const w2 = applyWave(path2, 2.3);
    const w3 = applyWave(path3, 3.7);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    drawCurve(w1, targetProg, sy);
    drawCurve(w2, targetProg, sy);
    drawCurve(w3, targetProg, sy);

    if (targetProg > 0.005) {
      dots.forEach((d) => {
        if (d.noDot) return;
        const dy = d.dotY - sy;
        if (dy < -20 || dy > h + 20) return;
        ctx.save();
        ctx.fillStyle = "rgba(215,215,205,1)";
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(d.dotX, dy, 1.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      });

      [w1, w2, w3].forEach((pts) => {
        if (!pts.length) return;
        let tip = pts[0];
        for (let i = pts.length - 1; i >= 0; i--) {
          if (pts[i].t <= targetProg) {
            tip = pts[i];
            break;
          }
        }
        const ty = tip.y - sy;
        if (ty >= -10 && ty <= h + 10 && tip.x >= 0 && tip.x <= w) {
          ctx.save();
          ctx.fillStyle = "rgba(200,200,200,1)";
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(tip.x, ty, 1.5, 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        }
      });
    }
    ctx.restore();

    let maxReachedY = topY;
    [w1, w2, w3].forEach((pts) => {
      for (let i = pts.length - 1; i >= 0; i--) {
        if (pts[i].t <= targetProg) {
          if (pts[i].y > maxReachedY) maxReachedY = pts[i].y;
          break;
        }
      }
    });

    dots.forEach((d) => {
      const refY = d.baseDotY !== undefined ? d.baseDotY : d.dotY;
      const reached = maxReachedY >= refY - 1;
      if (!d._touched && reached) {
        d._touched = true;
        const key = d.role || `${Math.round(d.dotX)}-${Math.round(refY)}`;
        if (!d.noSpark && !sparkedRoles.has(key)) {
          sparkedRoles.add(key);
          for (let k = 0; k < 6; k++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 14 + 20 * Math.random();
            const ex = d.dotX + Math.cos(ang) * dist;
            const ey = d.dotY + Math.sin(ang) * dist;
            const sp = sparkPool.find((s) => !s.on) || sparkPool[k % 14];
            const dx = ex - d.dotX;
            const dy = ey - d.dotY;
            const len = Math.hypot(dx, dy) || 0.001;
            const nx = -dy / len;
            const ny = dx / len;
            const sign = Math.random() > 0.5 ? 1 : -1;
            const pts: { x: number; y: number }[] = [{ x: d.dotX, y: d.dotY }];
            let bx = d.dotX;
            let by = d.dotY;
            for (let s = 1; s <= 9; s++) {
              const u = s / 9;
              const j1 = Math.min(0.3 * len, 13) * (0.5 + 0.8 * Math.random()) * Math.sin(u * Math.PI);
              const j2 = Math.min(0.12 * len, 6) * Math.sin(u * Math.PI) * sign;
              const px = d.dotX + dx * u + (Math.random() - 0.5) * j1 * 1.4 + nx * j2;
              const py = d.dotY + dy * u + (Math.random() - 0.5) * j1 + ny * j2 * (0.6 + 0.8 * Math.random());
              pts.push({ x: px, y: py });
              if (s === 4) {
                bx = px;
                by = py;
              }
            }
            pts.push({ x: ex, y: ey });
            sp.pts = pts;
            sp.branch = null;
            if (Math.random() < 0.55) {
              const ba = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.2;
              const bl = 0.28 * len;
              const bex = bx + Math.cos(ba) * bl;
              const bey = by + Math.sin(ba) * bl;
              const br = [{ x: bx, y: by }];
              for (let s = 1; s <= 4; s++) {
                const u = s / 4;
                br.push({
                  x: bx + (bex - bx) * u + (Math.random() - 0.5) * 4,
                  y: by + (bey - by) * u + (Math.random() - 0.5) * 4,
                });
              }
              br.push({ x: bex, y: bey });
              sp.branch = br;
            }
            sp.max = 0.04 + 0.09 * Math.random();
            sp.life = sp.max;
            sp.on = true;
            sp.col = sparkCols[Math.floor(Math.random() * sparkCols.length)];
          }
          flashes.push({ x: d.dotX, y: d.dotY, life: 0.1, maxLife: 0.1 });

          if (!muted && audioCooldown <= 0) {
            initAudio();
            const go = () => {
              if (bufReady && audioCtx && sparkBuf && gainNode) {
                try {
                  const src = audioCtx.createBufferSource();
                  src.buffer = sparkBuf;
                  src.playbackRate.value = 0.7 + 0.6 * Math.random();
                  src.connect(gainNode);
                  src.start(0);
                  audioCooldown = 0.05;
                  return;
                } catch {}
              }
              playFallback();
            };
            if (audioCtx && audioCtx.state === "suspended") {
              audioCtx.resume().then(go).catch(playFallback);
            } else {
              go();
            }
          }
        }
        if (d.role === "onn") window.dispatchEvent(new CustomEvent("trionn:onn-dot-touch"));
        if (d.role === "final") window.dispatchEvent(new CustomEvent("trionn:final-dot-touch"));
        if (d.role === "narasimha") {
          document
            .querySelectorAll(".narasimha-title, .narasimha-copy, .narasimha-image-frame")
            .forEach((el) => el.classList.add("revealed"));
        }
      }
      if (!reached) {
        if (d.role === "onn") window.dispatchEvent(new CustomEvent("trionn:onn-dot-reset"));
        if (d.role === "final") window.dispatchEvent(new CustomEvent("trionn:final-dot-reset"));
        if (d.role === "narasimha") {
          document
            .querySelectorAll(".narasimha-title, .narasimha-copy, .narasimha-image-frame")
            .forEach((el) => el.classList.remove("revealed"));
        }
        const key = d.role || `${Math.round(d.dotX)}-${Math.round(refY)}`;
        sparkedRoles.delete(key);
        d._touched = false;
      }
    });

    audioCooldown = Math.max(0, audioCooldown - dt);

    flashes = flashes.filter((f) => {
      f.life -= dt;
      if (f.life <= 0) return false;
      const ratio = f.life / f.maxLife;
      const r = 13 * (1 - ratio);
      const op = 0.75 * ratio;
      ctx.save();
      const grad = ctx.createRadialGradient(
        f.x,
        f.y - sy,
        0,
        f.x,
        f.y - sy,
        Math.max(0.1, r)
      );
      grad.addColorStop(0, `rgba(255,255,255,${op})`);
      grad.addColorStop(0.5, `rgba(53,135,242,${0.5 * op})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y - sy, Math.max(0.1, r), 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      return true;
    });

    sparkPool.forEach((sp) => {
      if (!sp.on) return;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.on = false;
        return;
      }
      const pts = sp.pts.map((p) => ({ x: p.x, y: p.y - sy }));
      const a = sp.life / sp.max;
      const len = Math.hypot(
        pts[pts.length - 1].x - pts[0].x,
        pts[pts.length - 1].y - pts[0].y
      );
      const s = Math.min(1, (len || 1) / 80);

      [
        { blur: `blur(${(2 + 2 * s).toFixed(1)}px)`, col: `rgba(80,125,181,${a})`, lw: 1.5 + 1.5 * s },
        { blur: `blur(${(0.8 + 0.5 * s).toFixed(1)}px)`, col: `rgba(53,135,242,${0.75 * a})`, lw: 0.8 + 0.8 * s },
        { blur: "blur(0px)", col: `rgba(255,255,255,${a})`, lw: 0.7 },
      ].forEach(({ blur, col, lw }) => {
        ctx.save();
        ctx.filter = blur;
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.restore();
      });
    });
  };

  let prevW = -1;
  const onResize = () => {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    const first = prevW < 0;
    const wChanged = Math.abs(nw - prevW) > 1;
    prevW = nw;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    if (first || wChanged) rebuild();
  };

  onResize();
  let resizeTimer: ReturnType<typeof setTimeout> | null = null;
  const debouncedResize = () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResize, 200);
  };
  window.addEventListener("resize", debouncedResize);

  rafId = requestAnimationFrame((t) => {
    lastTs = t;
    rafId = requestAnimationFrame(frame);
  });

  return {
    rebuild,
    setMuted(val: boolean) {
      muted = val;
      if (!val) {
        initAudio();
        if (!fallbackPrimed) {
          ensureFallback();
          fallbackPrimed = true;
          fallbackAudios?.forEach((a) => {
            const v = a.volume;
            a.volume = 0;
            a.play()
              .then(() => {
                a.pause();
                a.currentTime = 0;
                a.volume = v;
              })
              .catch(() => {
                a.volume = v;
              });
          });
        }
        if (audioCtx && audioCtx.state === "suspended") {
          audioCtx.resume().catch(() => {});
        }
      }
    },
    cleanup() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", debouncedResize);
      ["pointerdown", "mousedown", "click", "wheel", "keydown", "touchstart"].forEach(
        (ev) => document.removeEventListener(ev, unlockAudio)
      );
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
    },
  };
}

export default function TrionnStoryPage() {
  const { soundEnabled } = useSiteSound();
  const ready = useTransitionReady();
  const rootRef = useRef<HTMLDivElement>(null);
  const galaxyRef = useRef<HTMLCanvasElement>(null);
  const lineCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const splineCtrlRef = useRef<ReturnType<typeof initSplineCanvas> | null>(null);

  useEffect(() => {
    if (!galaxyRef.current) return;
    try {
      return startGalaxyBackground(galaxyRef.current);
    } catch (err) {
      console.warn("NameStory: galaxy background failed to start", err);
    }
  }, []);

  useEffect(() => {
    if (!ready || !rootRef.current || !lineCanvasRef.current) return;
    const root = rootRef.current;
    const ctrl = initSplineCanvas(lineCanvasRef.current);
    splineCtrlRef.current = ctrl;
    ctrl.setMuted(!soundEnabled);

    const triggers: ScrollTrigger[] = [];
    const listeners: { event: string; handler: () => void }[] = [];
    let mm: gsap.MatchMedia | null = null;
    let rebuildTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;

    const scheduleRebuild = () => {
      if (rebuildTimer) clearTimeout(rebuildTimer);
      rebuildTimer = setTimeout(() => {
        rebuildTimer = null;
        ctrl.rebuild();
      }, 160);
    };

    const setupTube = (secSel: string, titleSel: string, key: string) => {
      const sec = root.querySelector(secSel);
      const title = root.querySelector<HTMLElement>(titleSel);
      if (!sec || !title || title.dataset.tubeReady === "true") return;

      const spans = [...title.querySelectorAll(":scope > span")];
      if (spans.length > 0) {
        spans.forEach((sp) => {
          const text = sp.textContent || "";
          sp.textContent = "";
          [...text].forEach((ch) => {
            const c = document.createElement("span");
            c.className = "onn-tube-char";
            c.textContent = ch;
            sp.appendChild(c);
          });
        });
      } else {
        const text = title.textContent || "";
        title.textContent = "";
        [...text].forEach((ch) => {
          const c = document.createElement("span");
          c.className = "onn-tube-char";
          c.textContent = ch;
          title.appendChild(c);
        });
      }
      title.dataset.tubeReady = "true";

      const chars = [...title.querySelectorAll<HTMLElement>(".onn-tube-char")];
      const isMob = window.matchMedia("(max-width: 1024px)").matches;
      chars.forEach((c) => {
        c.style.willChange = isMob ? "opacity" : "opacity, filter";
        c.style.transform = "translateZ(0)";
      });
      gsap.set(
        chars,
        isMob
          ? { opacity: 0.08, filter: "none", textShadow: "none" }
          : { opacity: 0.08, filter: "brightness(0.55) blur(1px)", textShadow: "none" }
      );

      let lit = false;
      const onTouch = () => {
        if (lit) return;
        lit = true;
        gsap.killTweensOf(chars);
        const tl = gsap.timeline({ defaults: { ease: "none" } });
        chars.forEach((ch, idx) => {
          const d = (isMob ? 0.022 : 0.028) * idx;
          if (isMob) {
            tl.to(
              ch,
              {
                opacity: 1,
                textShadow:
                  "0 0 10px rgba(255,255,255,0.9), 0 0 22px rgba(255,255,255,0.5)",
                duration: 0.04,
              },
              d
            )
              .to(ch, { opacity: 0.25, textShadow: "none", duration: 0.04 }, d + 0.05)
              .to(
                ch,
                {
                  opacity: 1,
                  textShadow:
                    "0 0 8px rgba(255,255,255,0.85), 0 0 20px rgba(255,255,255,0.4)",
                  duration: 0.04,
                },
                d + 0.1
              )
              .to(
                ch,
                {
                  opacity: 0.7,
                  textShadow: "0 0 4px rgba(255,255,255,0.3)",
                  duration: 0.04,
                },
                d + 0.15
              )
              .to(
                ch,
                {
                  opacity: 1,
                  textShadow: "0 0 2px rgba(255,255,255,0.2)",
                  duration: 0.14,
                },
                d + 0.2
              );
          } else {
            tl.to(
              ch,
              {
                opacity: 1,
                filter: "brightness(2.8) blur(0px)",
                textShadow:
                  "0 0 8px rgba(255,255,255,0.85), 0 0 18px rgba(255,255,255,0.38)",
                duration: 0.035,
              },
              d
            )
              .to(
                ch,
                {
                  opacity: 0.22,
                  filter: "brightness(0.75) blur(0.6px)",
                  textShadow: "none",
                  duration: 0.045,
                },
                d + 0.04
              )
              .to(
                ch,
                {
                  opacity: 1,
                  filter: "brightness(2.2) blur(0px)",
                  textShadow:
                    "0 0 10px rgba(255,255,255,0.9), 0 0 22px rgba(255,255,255,0.42)",
                  duration: 0.04,
                },
                d + 0.1
              )
              .to(
                ch,
                {
                  opacity: 0.62,
                  filter: "brightness(1.05) blur(0px)",
                  textShadow: "0 0 4px rgba(255,255,255,0.35)",
                  duration: 0.045,
                },
                d + 0.15
              )
              .to(
                ch,
                {
                  opacity: 1,
                  filter: "brightness(1) blur(0px)",
                  textShadow: "0 0 2px rgba(255,255,255,0.22)",
                  duration: 0.16,
                },
                d + 0.22
              );
          }
        });
      };

      const onReset = () => {
        lit = false;
        gsap.killTweensOf(chars);
        gsap.set(
          chars,
          isMob
            ? { opacity: 0.08, filter: "none", textShadow: "none" }
            : { opacity: 0.08, filter: "brightness(0.55) blur(1px)", textShadow: "none" }
        );
      };

      const evTouch = `trionn:${key}-dot-touch`;
      const evReset = `trionn:${key}-dot-reset`;
      window.addEventListener(evTouch, onTouch);
      window.addEventListener(evReset, onReset);
      listeners.push({ event: evTouch, handler: onTouch });
      listeners.push({ event: evReset, handler: onReset });
    };

    const raf1 = requestAnimationFrame(() => {
      const tTitle = root.querySelector(".trimurti-title");
      const tImgsWrap = root.querySelector(".trimurti-images");
      const tImgs = [...root.querySelectorAll(".trimurti-images img")];
      const tCopy = root.querySelector(".trimurti-copy");
      const tSec = root.querySelector(".trimurti-section");

      if (tTitle && tImgsWrap && tImgs.length >= 3 && tCopy && tSec) {
        mm = gsap.matchMedia();
        const buildTrimurti = (isMob: boolean) => {
          gsap.set(tTitle, {
            opacity: 1,
            xPercent: -50,
            yPercent: -50,
            x: 0,
            y: 0,
            scale: 1,
            filter: "none",
          });
          gsap.set(tImgsWrap, { opacity: 0 });
          gsap.set(tCopy, { opacity: 0, xPercent: -50, x: 0, y: 24 });
          gsap.set(tImgs, {
            transformOrigin: "50% 50%",
            willChange: "transform, opacity",
          });

          const tl = gsap.timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: {
              trigger: tSec,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              invalidateOnRefresh: true,
              onRefresh: () => ctrl.rebuild(),
              onLeave: () => ctrl.rebuild(),
              onUpdate: (self) => {
                if (self.progress > 0.62) scheduleRebuild();
              },
            },
          });
          if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
          tl.to(
            tTitle,
            { opacity: 0, y: -22, filter: "blur(8px)", duration: 0.26, ease: "power2.out" },
            0.1
          ).set(tImgsWrap, { opacity: 1 }, 0.36);

          if (isMob) {
            tl.fromTo(
              tImgs[0],
              { x: -96, y: 10, rotation: -5, opacity: 0.2 },
              { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.58 },
              0.4
            )
              .fromTo(
                tImgs[1],
                { x: 0, y: -82, rotation: 2, opacity: 0.2 },
                { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.58 },
                0.4
              )
              .fromTo(
                tImgs[2],
                { x: 96, y: 10, rotation: 5, opacity: 0.2 },
                { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.58 },
                0.4
              );
          } else {
            tl.fromTo(
              tImgs[0],
              { x: () => -0.34 * window.innerWidth, y: 18, rotation: -7, opacity: 0.18 },
              { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.58 },
              0.4
            )
              .fromTo(
                tImgs[1],
                { x: 0, y: -112, rotation: 3, opacity: 0.18 },
                { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.58 },
                0.4
              )
              .fromTo(
                tImgs[2],
                { x: () => 0.34 * window.innerWidth, y: 24, rotation: 8, opacity: 0.18 },
                { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.58 },
                0.4
              );
          }
          tl.to(tCopy, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, 0.92);
          return () => {
            gsap.set([tTitle, tImgsWrap, tCopy, ...tImgs], { clearProps: "all" });
          };
        };

        mm.add("(min-width: 1025px)", () => buildTrimurti(false));
        mm.add("(max-width: 1024px)", () => buildTrimurti(true));
      }

      setupTube("#onn-section", ".onn-title", "onn");
      setupTube("#final-trionn-section", ".story-final-section h2", "final");

      const mSec = root.querySelector<HTMLElement>("#mascot-section");
      const mTitle = root.querySelector(".mascot-intro-title");
      const mLion = root.querySelector(".mascot-lion-frame");
      const mCopy = root.querySelector(".mascot-copy-frame");
      if (mSec && mTitle && mLion && mCopy && mSec.dataset.mascotReady !== "true") {
        mSec.dataset.mascotReady = "true";
        gsap.set([mTitle, mLion, mCopy], { xPercent: -50, yPercent: -50, x: 0 });
        gsap.set(mTitle, { opacity: 0, y: 30, scale: 0.98, filter: "blur(8px)" });
        gsap.set(mLion, { opacity: 0, y: 40, scale: 0.95, filter: "blur(8px)" });
        gsap.set(mCopy, { opacity: 0, y: 180, filter: "blur(8px)" });
        const tl = gsap.timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: {
            trigger: mSec,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: () => ctrl.rebuild(),
            onUpdate: (self) => {
              if (self.progress > 0.56) scheduleRebuild();
            },
          },
        });
        if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
        tl.to(mTitle, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.15 }, 0)
          .to(mTitle, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.2 }, 0.15)
          .to(
            mTitle,
            { opacity: 0, y: -30, scale: 0.98, filter: "blur(8px)", duration: 0.15, ease: "power2.inOut" },
            0.35
          )
          .to(mLion, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.2 }, 0.5)
          .to(mLion, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.15 }, 0.7)
          .to(mLion, { y: -140, scale: 0.75, duration: 0.25, ease: "power2.inOut" }, 0.85)
          .to(mCopy, { opacity: 1, y: 160, filter: "blur(0px)", duration: 0.25, ease: "power2.out" }, 0.88);
      }

      ScrollTrigger.refresh();
    });

    const refresh = () => {
      if (!disposed) ScrollTrigger.refresh();
    };
    const raf2 = requestAnimationFrame(refresh);
    const t300 = setTimeout(refresh, 300);
    document.fonts?.ready?.then(refresh).catch(() => {});
    root.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(t300);
      if (rebuildTimer) clearTimeout(rebuildTimer);
      triggers.forEach((st) => st.kill());
      listeners.forEach(({ event, handler }) =>
        window.removeEventListener(event, handler)
      );
      mm?.revert();
      ctrl.cleanup();
      splineCtrlRef.current = null;
    };
  }, [ready, soundEnabled]);

  useEffect(() => {
    splineCtrlRef.current?.setMuted(!soundEnabled);
    const el = audioRef.current;
    if (!el) return;
    if (soundEnabled) {
      el.muted = false;
      el.volume = 0.4;
      el.play().catch(() => {});
    } else {
      el.muted = true;
      el.pause();
    }
  }, [soundEnabled]);

  return (
    <div ref={rootRef} className="name-story-page relative bg-black text-white">
      <canvas
        id="galaxy-bg"
        ref={galaxyRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-100"
      />
      <audio ref={audioRef} src="/audio/name-story.mp3" loop preload="auto" />
      <canvas
        id="line-canvas"
        ref={lineCanvasRef}
        className="pointer-events-none fixed top-0 left-0 z-1 transform-[translate3d(0,0,0)] backface-hidden"
      />

      <div id="page-header" className="relative z-2 h-screen">
        <div
          id="page-header-pin"
          className="relative top-0 flex h-screen w-full transform-[translate3d(0,0,0)] flex-col items-center justify-center gap-0 px-6 text-center text-light-font backface-hidden will-change-transform py-20 lg:py-37.5 tr__container"
        >
          <div className="relative z-100 m-0 mb-10 max-w-275 text-center mx-auto" id="page-h1">
            <BlurTextReveal
              as="h2"
              html="The story behind WaltX <br/>and our platforms for <br/>UAE leisure."
              animationType="chars"
              stagger={0.02}
            />
          </div>
          <div
            id="line-origin"
            className="pointer-events-none invisible absolute top-1/2 left-1/2 h-0 w-0"
          />
          <FadeInOnScroll delay={0.3}>
            <p id="page-sub" className="relative z-100 m-0 text-center">
              WaltX Limited builds and operates digital platforms
              <br />
              for AI-native discovery and booking across the UAE.
            </p>
          </FadeInOnScroll>
          <div
            id="scroll-cue"
            className="absolute bottom-14 left-1/2 z-100 inline-flex -translate-x-1/2 items-center banner-scroll"
          >
            <ScrollDownIndicator />
          </div>
        </div>
      </div>

      <div id="brand-story-sections" className="relative z-2 bg-transparent">
        <section className="brand-story-section trimurti-section flex min-h-[190vh] items-start justify-center px-6 py-0 max-lg:min-h-[210vh] tr__container">
          <div className="trimurti-inner sticky top-0 mx-auto min-h-screen text-center w-full">
            <div className="trimurti-title absolute top-1/2 left-1/2 w-full -translate-1/2 max-w-90 lg:max-w-210">
              <BlurTextReveal
                as="h2"
                html="Product-focused technology built in Masdar City, Abu Dhabi."
                animationType="words"
                stagger={0.05}
              />
            </div>
            <div
              className="trimurti-images absolute top-1/2 left-1/2 m-0 grid w-[min(98vw,calc(100%-48px))] max-w-[min(1100px,90vw)] -translate-1/2 grid-cols-3 items-end gap-6 opacity-0 max-lg:top-[48%] max-lg:w-full max-lg:max-w-full max-lg:gap-0"
              aria-label="Three core pillars of WaltX"
            >
              <Image
                src="/images/name-story/trimurti-brahma.png"
                alt="WaltX Discovery"
                width={360}
                height={480}
                className="relative z-12 block h-auto w-full rounded-md object-contain max-lg:min-h-40"
              />
              <Image
                src="/images/name-story/trimurti-vishnu.png"
                alt="WaltX Booking"
                width={360}
                height={480}
                className="relative z-12 block h-auto w-full rounded-md object-contain max-lg:min-h-40"
              />
              <Image
                src="/images/name-story/trimurti-shiva.png"
                alt="UAE Leisure"
                width={360}
                height={480}
                className="relative z-12 block h-auto w-full rounded-md object-contain max-lg:min-h-40"
              />
            </div>
            <div className="trimurti-copy absolute top-[82%] left-1/2 m-0 transform-[translate(-50%,24px)] text-light-font opacity-0 tr__container w-full max-w-260">
              <span className="h3 block">
                WaltX Limited is registered in Masdar City Free Zone, Abu Dhabi,
                United Arab Emirates under Licence No. MC 14979, operating across
                IT services, e-commerce, and digital communication.
              </span>
            </div>
          </div>
        </section>

        <section
          className="brand-story-section onn-section relative z-2 min-h-[120vh] transform-[translate3d(0,0,0)] bg-transparent px-6 pt-[clamp(320px,38vh,460px)] pb-35 backface-hidden isolate max-lg:min-h-[118vh] max-lg:px-5 max-lg:pt-[clamp(240px,30vh,340px)] max-lg:pb-25"
          id="onn-section"
        >
          <div className="onn-inner relative z-30 mx-auto w-[min(1180px,100%)] transform-[translate3d(0,0,0)] text-center backface-hidden tr__container">
            <h2 className="onn-title mx-auto mb-20 flex transform-[translate3d(0,0,0)] flex-col items-center uppercase text-light-font backface-hidden max-lg:mb-14 [&>span]:block mrquee-text">
              <span>UAE</span>
              <span>AI-NATIVE</span>
              <span>LEISURE</span>
            </h2>
            <FadeInOnScroll delay={0.3}>
              <span className="onn-copy mx-auto max-w-240 h3 block">
                Across Yacht Guide UAE, Dubai Brunches, Rave Dubai, Habibi Guide,
                Abu Dhabi Nightlife, and Dubai VIP Booking, our goal is simple:
                AI-native discovery and booking for UAE leisure.
              </span>
            </FadeInOnScroll>
          </div>
        </section>

        <section
          className="mascot-scroll-section relative z-2 m-0 h-[360vh] overflow-visible bg-transparent p-0"
          id="mascot-section"
        >
          <div className="mascot-pin sticky top-0 flex h-screen min-h-screen w-full items-center justify-center overflow-hidden bg-transparent isolate tr__container">
            <div className="mascot-intro-title absolute top-1/2 left-1/2 z-3 m-0 w-[min(92vw,980px)] transform-[translate3d(-50%,-50%,0)] text-center opacity-0 will-change-[transform,opacity,filter] max-lg:w-[92vw]">
              <BlurTextReveal
                as="h2"
                html="Built for discovery <br/>across the UAE."
                animationType="words"
                stagger={0.05}
              />
            </div>
            <div className="mascot-lion-frame absolute top-1/2 left-1/2 z-30 w-[min(62vw,780px)] max-w-200 transform-[translate3d(-50%,-50%,0)] overflow-hidden rounded-[300px] opacity-0 will-change-[transform,opacity,filter] max-lg:w-[min(82vw,520px)] max-lg:max-w-130">
              <video
                className="lion-video pointer-events-none block h-auto max-h-[58vh] w-full overflow-hidden rounded-[300px] object-cover select-none max-lg:max-h-[52vh]"
                autoPlay
                muted
                loop
                playsInline
              >
                <source src="/video/hanging-lion.mp4" type="video/mp4" />
              </video>
            </div>
            <div className="mascot-copy-frame absolute top-1/2 left-1/2 z-5 m-0 w-full tr__container transform-[translate3d(-50%,-50%,0)] text-center opacity-0 will-change-[transform,opacity,filter] max-w-190">
              <FadeInOnScroll>
                <span className="h3 block">
                  Every WaltX platform is engineered around focused
                  verticals—connecting people with marine charters, dining,
                  nightlife, travel guides, and events. (Detailed brand story copy
                  pending final review.)
                </span>
              </FadeInOnScroll>
            </div>
          </div>
        </section>

        <section
          className="story-image-section story-narasimha-section relative z-2 flex min-h-[150vh] items-center justify-center overflow-visible bg-transparent pt-20 pb-32 max-lg:min-h-[125vh] max-lg:pt-16 max-lg:pb-25"
          id="narasimha-section"
        >
          <div className="narasimha-content section-five-wrap relative z-30 mx-auto flex w-full tr__container flex-col items-center text-center">
            <div className="narasimha-image-frame relative z-32 mx-auto mb-20 w-[min(38vw,520px)] max-lg:mb-9 max-lg:w-[min(64vw,280px)]">
              <Image
                src="/images/name-story/narasimha-only.png"
                alt="WaltX Visual"
                width={520}
                height={520}
                className="pointer-events-none block h-auto w-full object-contain select-none"
              />
            </div>
            <div className="narasimha-title relative z-33 mx-auto mb-10 w-full max-w-7xl">
              <BlurTextReveal
                as="h2"
                html="AI-native discovery and curated booking journeys across Dubai and Abu Dhabi."
                animationType="words"
                stagger={0.05}
              />
            </div>
            <div className="narasimha-copy relative z-33 mx-auto w-full max-w-230">
              <FadeInOnScroll>
                <span className="h3 block">
                  Operating from FD - First Floor, Incubator Building, Masdar
                  City, Abu Dhabi, WaltX Limited continues to expand its digital
                  leisure platforms across the UAE.
                </span>
              </FadeInOnScroll>
            </div>
          </div>
        </section>

        <section
          className="story-final-section relative z-2 flex min-h-screen items-center justify-center overflow-hidden bg-transparent max-lg:flex-col max-lg:p-0"
          id="final-trionn-section"
        >
          <h2 className="relative z-30 transform-[translate3d(0,0,0)] text-center backface-hidden max-lg:m-0 max-lg:p-0 mrquee-text">
            WALTX
          </h2>
          <span
            id="line-end-target"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-px w-px opacity-0"
          />
        </section>
      </div>
    </div>
  );
}
