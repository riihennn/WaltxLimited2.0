"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import WordShiftButton from "@/components/common/WordShiftButton";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
gsap.ticker.lagSmoothing(0);
gsap.ticker.fps(60);

const ORBIT_IMAGES = [
  "/images/orbit/orbit-09.jpg",
  "/images/orbit/orbit-08.jpg",
  "/images/orbit/orbit-07.jpg",
  "/images/orbit/orbit-06.jpg",
  "/images/orbit/orbit-05.jpg",
  "/images/orbit/orbit-04.jpg",
  "/images/orbit/orbit-03.jpg",
  "/images/orbit/orbit-02.jpg",
  "/images/orbit/orbit-01.jpg",
];

const GRID_IMAGES = [
  "/images/orbit/orbit-01.jpg",
  "/images/orbit/orbit-02.jpg",
  "/images/orbit/orbit-05.jpg",
  "/images/orbit/orbit-03.jpg",
  "/images/orbit/orbit-08.jpg",
  "/images/orbit/orbit-07.jpg",
];

export function DribbleSection() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const stripeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const transitionReady = useTransitionReady();

  const isMob = typeof window !== "undefined" ? window.innerWidth < 768 : false;
  const scrollDist =
    typeof window !== "undefined" ? window.innerHeight * ((isMob ? 1.5 : 5) + 1) : 4000;
  const pitch = 28 / (2 * Math.PI * 2);
  const helixRadius = Math.sqrt(144 + pitch * pitch);
  const helixArcLen = 2 * Math.PI * 2 * helixRadius;
  const spiralSpan = (ORBIT_IMAGES.length - 1) * 6.2 + 5.8;
  const titleSpeedScale =
    ((0.5 * helixArcLen + spiralSpan + 10) / (helixArcLen + spiralSpan)) * (400 / 600);

  useGSAP(
    () => {
      if (!transitionReady || !stageRef.current) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current,
          start: "top center",
          end: `+=${scrollDist * titleSpeedScale + window.innerHeight / 2}`,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      tl.to(".top-word", { x: "100vw", ease: "none" }, 0).to(
        ".bottom-word",
        { x: "-100vw", ease: "none" },
        0
      );

      const refresh = () => tl.scrollTrigger?.refresh();
      const raf1 = requestAnimationFrame(refresh);
      let raf2 = 0;
      let ro: ResizeObserver | null = new ResizeObserver(() => {
        const st = tl.scrollTrigger;
        if (st && st.progress > 0) {
          ro?.disconnect();
          ro = null;
          return;
        }
        cancelAnimationFrame(raf2);
        raf2 = requestAnimationFrame(refresh);
      });
      ro.observe(document.body);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        ro?.disconnect();
        tl.kill();
      };
    },
    { scope: stageRef, dependencies: [transitionReady] }
  );

  useGSAP(
    () => {
      if (!transitionReady) return;
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const titleEl = titleWrapRef.current;
      if (!canvas || !stage || !titleEl) return;

      const isTablet = () => window.innerWidth >= 768 && window.innerWidth < 1200;
      const getCols = () => (window.innerWidth < 768 ? 2 : 3);
      const getCamZ = () => (window.innerWidth < 768 ? 28 : isTablet() ? 24 : 22);
      const getFov = () => (window.innerWidth < 768 ? 58 : isTablet() ? 54 : 52);
      const cardAspect = 568 / 812;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(2);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(0x040508, 0);

      const scene = new THREE.Scene();

      const calcCardWidth = () => {
        const halfH = Math.tan((getFov() * Math.PI) / 180 / 2) * getCamZ();
        const halfW = halfH * (window.innerWidth / window.innerHeight);
        const cols = getCols();
        const rows = window.innerWidth < 768 ? 3 : 2;
        const desktop = window.innerWidth >= 1440;
        const gapX =
          window.innerWidth < 768 ? 0.18 : isTablet() ? 0.28 : desktop ? 0.5 : 0.38;
        const gapY =
          window.innerWidth < 768 ? 0.22 : isTablet() ? 0.36 : desktop ? 0.7 : 0.55;
        const fillW =
          window.innerWidth < 768 ? 0.88 : isTablet() ? 0.84 : desktop ? 0.78 : 0.8;
        const fillH =
          window.innerWidth < 768 || isTablet() ? 0.82 : desktop ? 0.78 : 0.8;

        return Math.min(
          (2 * halfW * fillW - (cols - 1) * gapX) / cols,
          (2 * halfH * fillH - (rows - 1) * gapY) / rows / cardAspect,
          window.innerWidth < 768 ? 99 : isTablet() ? 8.5 : 9.2
        );
      };

      const camera = new THREE.PerspectiveCamera(
        getFov(),
        window.innerWidth / window.innerHeight,
        0.1,
        500
      );
      camera.position.set(0, 0, getCamZ());
      camera.lookAt(0, 0, 0);

      const loader = new THREE.TextureLoader();
      const totalTex = ORBIT_IMAGES.length + GRID_IMAGES.length;
      let loadedCount = 0;
      let compiled = false;

      const onTexLoad = () => {
        loadedCount++;
        if (loadedCount === totalTex && !compiled) warmupRender();
      };
      const loadTex = (url: string) =>
        Object.assign(loader.load(url, onTexLoad), {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          generateMipmaps: false,
        });

      const spiralTextures = ORBIT_IMAGES.map(loadTex);
      const gridTextures = GRID_IMAGES.map(loadTex);
      let gridMeshes: THREE.Mesh[] = [];

      const buildGridMeshes = () => {
        gridMeshes.forEach((m) => scene.remove(m));
        gridMeshes = [];
        const cw = calcCardWidth();
        const ch = cw * cardAspect;
        const fovRad = (getFov() * Math.PI) / 180;
        const pxPerUnit = window.innerHeight / (2 * Math.tan(fovRad / 2) * getCamZ());
        const pxW = cw * pxPerUnit;
        const pxH = ch * pxPerUnit;

        const frag = `
          uniform sampler2D map;
          uniform vec2 uSize;
          uniform float uRadius;
          varying vec2 vUv;
          void main(){
            vec2 pxPos = (vUv - 0.5) * uSize;
            vec2 halfSize = uSize * 0.5;
            vec2 q = abs(pxPos) - halfSize + uRadius;
            float dist = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - uRadius;
            float alpha = 1.0 - smoothstep(-0.5, 0.5, dist);
            if (alpha <= 0.0) discard;
            vec4 col = texture2D(map, vUv);
            gl_FragColor = vec4(col.rgb, col.a * alpha);
          }`;

        gridTextures.forEach((tex) => {
          const geo = new THREE.PlaneGeometry(cw, ch, 20, 12);
          const mat = new THREE.ShaderMaterial({
            uniforms: {
              map: { value: tex },
              uSize: { value: new THREE.Vector2(pxW, pxH) },
              uRadius: { value: 8 },
            },
            vertexShader:
              "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
            fragmentShader: frag,
            side: THREE.DoubleSide,
            transparent: true,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.visible = false;
          mesh.renderOrder = 3;
          mesh.frustumCulled = false;
          const arr = geo.attributes.position.array;
          const cnt = arr.length / 3;
          const restX = new Float32Array(cnt);
          const restY = new Float32Array(cnt);
          for (let i = 0; i < cnt; i++) {
            restX[i] = arr[3 * i];
            restY[i] = arr[3 * i + 1];
          }
          mesh.userData = { restX, restY, wave: 1, waveT: 0 };
          scene.add(mesh);
          gridMeshes.push(mesh);
        });
      };

      const deformGridCard = (
        mesh: THREE.Mesh,
        amp: number,
        phase: number,
        idx: number
      ) => {
        const pos = mesh.geometry.attributes.position;
        const { restX, restY } = mesh.userData as {
          restX: Float32Array;
          restY: Float32Array;
        };
        const col = idx % gridCols;
        const row = Math.floor(idx / gridCols);
        const middle = col > 0 && col < gridCols - 1;
        for (let i = 0; i < pos.count; i++) {
          const x = restX[i];
          const y = restY[i];
          let d: number;
          if (middle) {
            d = 1 - (y / gridCardH + 0.5);
          } else {
            const nx = x / gridCardW + 0.5;
            const ny = 1 - (y / gridCardH + 0.5);
            d =
              col === 0
                ? (row === 0 ? nx + ny : nx + 1 - ny) * 0.5
                : (row === 0 ? 1 - nx + ny : 1 - nx + 1 - ny) * 0.5;
          }
          pos.setXYZ(i, x, y, amp * d * Math.sin(d * Math.PI * 0.9 - 2 * phase) * gridCardW * 0.12);
        }
        pos.needsUpdate = true;
      };

      let gridCardW = 0;
      let gridCardH = 0;
      let gridCols = 3;
      const updateGridDims = () => {
        gridCardW = calcCardWidth();
        gridCardH = gridCardW * cardAspect;
        gridCols = getCols();
      };
      updateGridDims();

      let hLinesBuilt = false;
      let resizeRaf = 0;
      const onResize = () => {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          camera.fov = getFov();
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.position.set(0, 0, getCamZ());
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
          updateGridDims();
          buildGridMeshes();
          hLinesBuilt = false;
          ScrollTrigger.refresh();
        });
      };

      const bandHeight = 5.8 * cardAspect;
      const dipAngle = 2 * Math.PI;
      const helixPoint = (a: number) => {
        const d = a - dipAngle;
        return new THREE.Vector3(
          12 * Math.cos(a),
          -16 + a * pitch - 2.5 * Math.exp(-(d / 2) * (d / 2)),
          12 * Math.sin(a)
        );
      };
      const helixTangent = (a: number) => {
        const d = (a - dipAngle) / 2;
        const dip = -d * 2.5 * Math.exp(-d * d);
        return new THREE.Vector3(-12 * Math.sin(a), pitch - dip, 12 * Math.cos(a)).normalize();
      };

      {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 400; i++) pts.push(helixPoint((i / 400) * Math.PI * 4));
        const guide = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({
            color: 0x666666,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        guide.renderOrder = -1;
        scene.add(guide);
      }

      const railUpperRaw: THREE.Vector3[] = [];
      const railLowerRaw: THREE.Vector3[] = [];
      {
        const fovRad = (getFov() * Math.PI) / 180;
        const offset =
          0.5 * bandHeight +
          (4 / window.innerHeight) * 2 * Math.tan(fovRad / 2) * getCamZ() +
          0.12 * bandHeight;
        for (let i = 0; i <= 600; i++) {
          const a = (i / 600) * Math.PI * 4;
          const pt = helixPoint(a);
          const up = new THREE.Vector3()
            .crossVectors(helixTangent(a), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)))
            .normalize();
          up.y += 0.6;
          up.normalize();
          railUpperRaw.push(
            new THREE.Vector3(pt.x + up.x * offset, pt.y + up.y * offset, pt.z + up.z * offset)
          );
          railLowerRaw.push(
            new THREE.Vector3(pt.x - up.x * offset, pt.y - up.y * offset, pt.z - up.z * offset)
          );
        }
      }

      const railUpper = [...railUpperRaw].reverse();
      const railLower = [...railLowerRaw].reverse();
      {
        const halfH = Math.tan(((getFov() * Math.PI) / 180) / 2) * getCamZ();
        const p0 = railLower[0];
        const p1 = railLower[1];
        const dx = p0.x - p1.x;
        const dy = p0.y - p1.y;
        const dz = p0.z - p1.z;
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const span = (halfH - p0.y) / (dy / len);
        const lead: THREE.Vector3[] = [];
        for (let i = 20; i >= 1; i--) {
          const s = (i / 20) * span;
          lead.push(new THREE.Vector3(p0.x + (dx / len) * s, p0.y + (dy / len) * s, p0.z + (dz / len) * s));
        }
        railLower.unshift(...lead);
      }

      const tailPts = Math.floor(86.8);
      const railMat = new THREE.LineBasicMaterial({ color: "#9E9E9E" });
      const upperGeo = new THREE.BufferGeometry().setFromPoints(railUpper);
      const lowerGeo = new THREE.BufferGeometry().setFromPoints(railLower);
      upperGeo.setDrawRange(0, 0);
      lowerGeo.setDrawRange(0, 0);
      const upperLine = new THREE.Line(upperGeo, railMat);
      const lowerLine = new THREE.Line(lowerGeo, railMat.clone());
      upperLine.renderOrder = 5;
      upperLine.frustumCulled = false;
      lowerLine.renderOrder = 5;
      lowerLine.frustumCulled = false;
      scene.add(upperLine, lowerLine);

      const makeHLinePts = (yPos: number, reverse = false) => {
        const halfW =
          Math.tan(((getFov() * Math.PI) / 180) / 2) *
          getCamZ() *
          (window.innerWidth / window.innerHeight);
        const pad = window.innerWidth < 768 ? 0 : halfW * (80 / window.innerWidth);
        const x0 = -halfW + pad;
        const x1 = halfW - pad;
        const out: THREE.Vector3[] = [];
        for (let i = 0; i <= 600; i++) {
          const t = i / 600;
          out.push(new THREE.Vector3(reverse ? x1 - t * (x1 - x0) : x0 + t * (x1 - x0), yPos, 0));
        }
        return out;
      };

      const hGeo1 = new THREE.BufferGeometry().setFromPoints(makeHLinePts(0));
      const hGeo2 = new THREE.BufferGeometry().setFromPoints(makeHLinePts(0));
      hGeo1.setDrawRange(0, 0);
      hGeo2.setDrawRange(0, 0);
      const hMat1 = new THREE.LineBasicMaterial({
        color: "#9E9E9E",
        transparent: true,
        opacity: 1,
      });
      const hMat2 = hMat1.clone();
      const hLine1 = new THREE.Line(hGeo1, hMat1);
      const hLine2 = new THREE.Line(hGeo2, hMat2);
      hLine1.renderOrder = 5;
      hLine1.frustumCulled = false;
      hLine2.renderOrder = 5;
      hLine2.frustumCulled = false;
      scene.add(hLine1, hLine2);

      const spiralMeshes = spiralTextures.map((tex) => {
        const geo = new THREE.PlaneGeometry(1, 1, 116, 1);
        const mat = new THREE.ShaderMaterial({
          uniforms: { map: { value: tex } },
          vertexShader:
            "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
          fragmentShader:
            "uniform sampler2D map; varying vec2 vUv; void main(){ vec2 uv=vUv; if(gl_FrontFacing) uv.x=1.0-uv.x; gl_FragColor=texture2D(map,uv); }",
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        mesh.renderOrder = 1;
        mesh.frustumCulled = false;
        mesh.geometry.boundingBox = new THREE.Box3(
          new THREE.Vector3(-1000, -1000, -1000),
          new THREE.Vector3(1000, 1000, 1000)
        );
        mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1000);
        scene.add(mesh);
        return mesh;
      });

      buildGridMeshes();

      const warmupRender = () => {
        const sv = spiralMeshes.map((m) => m.visible);
        const gv = gridMeshes.map((m) => m.visible);
        spiralMeshes.forEach((m) => (m.visible = true));
        gridMeshes.forEach((m) => (m.visible = true));
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
        spiralMeshes.forEach((m, i) => (m.visible = sv[i]));
        gridMeshes.forEach((m, i) => (m.visible = gv[i]));
        renderer.clear();
      };
      warmupRender();

      const mm = gsap.matchMedia();
      const spiralCount = ORBIT_IMAGES.length;
      const totalSpan = (spiralCount - 1) * 6.2 + 5.8;
      const spiralCutoff =
        ((0.5 * helixArcLen + totalSpan + 10) / (helixArcLen + totalSpan)) * (400 / 600);
      const orbitVH = window.innerWidth < 768 ? 3 : 5;
      const totalVH = orbitVH + 1.5;
      const pinEndPx = window.innerHeight * totalVH;
      const stripeStartRatio = orbitVH / totalVH;

      let tickerRunning = false;
      let renderFrame: (() => void) | null = null;
      const syncActiveState = () => {
        const start = st.start;
        const vh = window.innerHeight;
        const active =
          window.scrollY + vh + vh > start && window.scrollY - vh < start + pinEndPx;
        if (active && !tickerRunning) {
          gsap.ticker.add(tick);
          tickerRunning = true;
        } else if (!active && tickerRunning) {
          gsap.ticker.remove(tick);
          tickerRunning = false;
        }
      };
      const tick = () => renderFrame?.();

      const st = ScrollTrigger.create({
        trigger: stage,
        start: "top top",
        end: `+=${pinEndPx}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: () => {
          tick();
          syncActiveState();
        },
        onRefresh: tick,
      });

      const footer = document.getElementById("site-footer");
      if (footer) gsap.set(footer, { marginTop: "-100dvh", ease: "none" });

      const refresh = () => st.refresh();
      const raf1 = requestAnimationFrame(refresh);
      let raf2 = 0;
      let ro: ResizeObserver | null = new ResizeObserver(() => {
        if (st.progress > 0) {
          ro?.disconnect();
          ro = null;
          return;
        }
        cancelAnimationFrame(raf2);
        raf2 = requestAnimationFrame(refresh);
      });
      ro.observe(document.body);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerInside = false;
      const onPointerMove = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -2 * ((e.clientY - rect.top) / rect.height) + 1;
        pointerInside = true;
      };
      const onPointerLeave = () => {
        pointerInside = false;
      };
      stage.addEventListener("pointermove", onPointerMove);
      stage.addEventListener("pointerleave", onPointerLeave);

      let lastTime = 0;
      let upperDraw = 0;
      let lowerDraw = 0;
      let smoothScrollY = window.scrollY;
      let stripeTl: gsap.core.Timeline | null = null;
      let wasInRange = false;
      let settled = false;

      const isNearViewport = () => {
        const vh = window.innerHeight;
        return window.scrollY + 2 * vh > st.start && window.scrollY - vh < st.start + pinEndPx;
      };

      const bendSpiralCard = (mesh: THREE.Mesh, startDist: number, hoverScale = 1) => {
        const pos = mesh.geometry.attributes.position;
        const uv = mesh.geometry.attributes.uv;
        const arcLen = 5.8 * hoverScale;
        const base = startDist + 2.9 - 0.5 * arcLen;
        const height = bandHeight * hoverScale;
        const uvDone = Boolean(mesh.userData.uvWritten);

        for (let i = 0; i < 117; i++) {
          const u = i / 116;
          const a = (base + u * arcLen) / helixRadius;
          const c = Math.cos(a);
          const s = Math.sin(a);
          const d = (a - dipAngle) / 2;
          const dip = 2.5 * Math.exp(-d * d);
          const px = 12 * c;
          const py = -16 + a * pitch - dip;
          const pz = 12 * s;

          let tx = -12 * s;
          let ty = pitch - -d * dip;
          let tz = 12 * c;
          const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
          tx /= tl;
          ty /= tl;
          tz /= tl;

          let nx = ty * s;
          let ny = tz * c - tx * s;
          let nz = -ty * c;
          let nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          nx /= nl;
          ny /= nl;
          nz /= nl;
          ny += 0.6;
          nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          nx /= nl;
          ny /= nl;
          nz /= nl;

          for (let row = 0; row < 2; row++) {
            const half = (row === 0 ? -0.5 : 0.5) * height;
            const vIdx = 117 * row + i;
            pos.setXYZ(vIdx, px + nx * half, py + ny * half, pz + nz * half);
            if (!uvDone) uv.setXY(vIdx, u, row);
          }
        }
        pos.needsUpdate = true;
        if (!uvDone) {
          uv.needsUpdate = true;
          mesh.userData.uvWritten = true;
        }
        mesh.position.set(0, 0, 0);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.set(1, 1, 1);
      };

      renderFrame = () => {
        const now = gsap.ticker.time;
        if (!isNearViewport()) {
          wasInRange = false;
          lastTime = 0;
          return;
        }
        const snappedIn = !wasInRange;
        if (snappedIn) {
          smoothScrollY = window.scrollY;
          wasInRange = true;
        }

        const totalProg =
          pinEndPx > 0 ? Math.max(0, Math.min(1, (window.scrollY - st.start) / pinEndPx)) : 0;
        const rawStripeP = (totalProg - stripeStartRatio) / (1 - stripeStartRatio);
        if (rawStripeP >= 1) {
          if (settled) return;
          settled = true;
        } else {
          settled = false;
        }

        const ms = 1000 * now;
        const dt = lastTime ? Math.min((ms - lastTime) / 1000, 0.05) : 1 / 60;
        lastTime = ms;

        const snap = snappedIn || rawStripeP >= 1;
        if (snap) {
          smoothScrollY = window.scrollY;
        } else {
          smoothScrollY += (window.scrollY - smoothScrollY) * (1 - Math.pow(0.001, dt));
        }

        const normScroll =
          pinEndPx > 0 ? Math.max(0, Math.min(1, (smoothScrollY - st.start) / pinEndPx)) : 0;
        const orbitP = Math.min(normScroll / stripeStartRatio, 1);
        const stripeP = Math.max(0, Math.min(1, rawStripeP));

        if (!stripeTl) {
          const stripes = stripeRefs.current.filter(Boolean) as HTMLDivElement[];
          if (stripes.length > 0) {
            const stl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
            stl.addLabel("stripes_start");
            for (let i = 0; i < stripes.length; i++) {
              const at = (0.3 * (stripes.length - 1 - i)) / (stripes.length - 1 || 1);
              stl.to(
                stripes[i],
                { scaleY: 1, duration: 0.3, ease: "none" },
                `stripes_start+=${at}`
              );
            }
            stl.to({}, { duration: 0.1 });
            stripeTl = stl;
          }
        }
        stripeTl?.progress(stripeP);

        const spiralT = Math.min(1, orbitP / (400 / 600));
        const uTarget = spiralT * (601 + tailPts);
        const lTarget = spiralT * (621 + tailPts);
        if (snap) {
          upperDraw = uTarget;
          lowerDraw = lTarget;
        } else {
          const ease = 1 - Math.pow(0.01, dt);
          upperDraw += (uTarget - upperDraw) * ease;
          lowerDraw += (lTarget - lowerDraw) * ease;
        }
        const uEnd = Math.floor(upperDraw);
        const uStart = Math.max(0, uEnd - tailPts);
        upperGeo.setDrawRange(uStart, Math.max(0, Math.min(uEnd, 601) - uStart + 1));

        const lEnd = Math.floor(lowerDraw);
        const lStart = Math.max(0, lEnd - tailPts);
        lowerGeo.setDrawRange(lStart, Math.max(0, Math.min(lEnd, 621) - lStart + 1));

        const headPos = spiralT * (helixArcLen + totalSpan) - totalSpan + 25;
        for (let i = 0; i < spiralCount; i++) {
          const dist = headPos + 6.2 * i;
          const visible = spiralT < 1 && dist > 0 && dist < helixArcLen;
          spiralMeshes[i].visible = visible;
          if (visible) {
            const hScale = (spiralMeshes[i].userData.hoverScale as number | undefined) ?? 1;
            bendSpiralCard(spiralMeshes[i], Math.min(dist, helixArcLen - 0.001), hScale);
          }
        }

        let hoveredMesh: THREE.Object3D | null = null;
        if (pointerInside) {
          raycaster.setFromCamera(pointer, camera);
          const vis = spiralMeshes.filter((m) => m.visible);
          if (vis.length > 0) {
            const hits = raycaster.intersectObjects(vis, false);
            if (hits.length > 0) hoveredMesh = hits[0].object;
          }
        }
        const hoverRate = 1 - Math.pow(0.001, dt);
        for (let i = 0; i < spiralCount; i++) {
          const mesh = spiralMeshes[i];
          const cur = (mesh.userData.hoverScale as number | undefined) ?? 1;
          const target = mesh === hoveredMesh && mesh.visible ? 1.12 : 1;
          mesh.userData.hoverScale = cur + (target - cur) * hoverRate;
        }

        const gridT = Math.max(0, Math.min(1, (orbitP - spiralCutoff) / (1 - spiralCutoff)));
        const subtitle = titleEl.querySelector(".title");
        if (subtitle instanceof HTMLElement) {
          subtitle.style.opacity = String(Math.max(0, 1 - 4 * gridT));
        }

        if (gridT > 0 && !hLinesBuilt) {
          const rows = window.innerWidth < 768 ? 3 : 2;
          const gapY = window.innerWidth < 768 ? 0.22 : isTablet() ? 0.36 : 0.55;
          const ch = calcCardWidth() * cardAspect;
          const spanH = rows * ch + (rows - 1) * gapY;
          if (window.innerWidth < 768) {
            hGeo1.setFromPoints(makeHLinePts(0.5 * spanH - ch - 0.5 * gapY, false));
            hGeo2.setFromPoints(makeHLinePts(0.5 * spanH - 2 * ch - 1.5 * gapY, true));
          } else {
            hGeo1.setFromPoints(makeHLinePts(0, false));
            hGeo2.setFromPoints(makeHLinePts(0, false));
          }
          hGeo1.setDrawRange(0, 0);
          hGeo2.setDrawRange(0, 0);
          hLinesBuilt = true;
        }

        if (hLinesBuilt) {
          const e1 = 1 - Math.pow(1 - Math.max(0, Math.min(1, (gridT - 0.2) / 0.8)), 2.5);
          hGeo1.setDrawRange(0, Math.round(600 * e1));
          if (window.innerWidth < 768) {
            const p2 = Math.max(0, Math.min(1, (gridT - 0.28) / 0.72));
            hGeo2.setDrawRange(0, Math.round((1 - Math.pow(1 - p2, 2.5)) * 600));
          } else {
            hGeo2.setDrawRange(0, 0);
          }
        }

        const halfH = Math.tan(((getFov() * Math.PI) / 180) / 2) * camera.position.z;
        const halfW = halfH * camera.aspect;
        for (let i = 0; i < 6; i++) {
          const mesh = gridMeshes[i];
          if (!mesh) continue;
          const cardT = Math.max(0, Math.min(1, (gridT - 0.08 * i) / 0.4));
          if (cardT <= 0 && !mesh.userData.wave) {
            mesh.visible = false;
            continue;
          }
          mesh.visible = true;
          const easeT = 1 - Math.pow(1 - cardT, 3);
          const rows = window.innerWidth < 768 ? 3 : 2;
          const gx = window.innerWidth < 768 ? 0.18 : isTablet() ? 0.28 : 0.38;
          const gy = window.innerWidth < 768 ? 0.22 : isTablet() ? 0.36 : 0.55;
          const col = i % gridCols;
          const row = Math.floor(i / gridCols);
          const destX =
            -(0.5 * (gridCols * gridCardW + (gridCols - 1) * gx)) +
            0.5 * gridCardW +
            col * (gridCardW + gx);
          const destY =
            0.5 * (rows * gridCardH + (rows - 1) * gy) -
            0.5 * gridCardH -
            row * (gridCardH + gy);

          const startY = i < gridCols ? halfH + 2 * gridCardH : -halfH - 2 * gridCardH;
          const startX =
            col === 0 ? -halfW - 2 * gridCardW : col === gridCols - 1 ? halfW + 2 * gridCardW : destX;

          mesh.position.set(
            startX + (destX - startX) * easeT,
            startY + (destY - startY) * easeT,
            0
          );
          mesh.userData.waveT += 1.08 * dt;
          mesh.userData.wave =
            cardT < 1
              ? Math.min(1, (mesh.userData.wave as number) + 1.8 * dt)
              : Math.max(0, (mesh.userData.wave as number) - 0.72 * dt);

          if ((mesh.userData.wave as number) > 0) {
            deformGridCard(mesh, mesh.userData.wave as number, mesh.userData.waveT as number, i);
            mesh.userData.waveFlat = false;
          } else if (!mesh.userData.waveFlat) {
            deformGridCard(mesh, 0, mesh.userData.waveT as number, i);
            mesh.userData.waveFlat = true;
          }
        }

        compiled = true;
        renderer.render(scene, camera);
      };

      syncActiveState();
      tick();
      window.addEventListener("resize", onResize);

      return () => {
        if (tickerRunning) gsap.ticker.remove(tick);
        mm.revert();
        window.removeEventListener("resize", onResize);
        stage.removeEventListener("pointermove", onPointerMove);
        stage.removeEventListener("pointerleave", onPointerLeave);
        cancelAnimationFrame(resizeRaf);
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        ro?.disconnect();
        stripeTl?.kill();
        st.kill();
        renderer.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (obj.material instanceof THREE.Material) obj.material.dispose();
          }
        });
      };
    },
    { scope: stageRef, dependencies: [transitionReady] }
  );

  return (
    <div
      ref={stageRef}
      className="relative z-10 h-dvh bg-[#C3C3C3] pt-25 pb-20 lg:py-20 overflow-hidden -top-0.5!"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-1"
      />
      <div className="tr__container w-full h-full flex items-center flex-col justify-between text-dark-font">
        <div
          ref={titleWrapRef}
          className="pointer-events-none select-none dribble-title absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full overflow-visible whitespace-nowrap"
        >
          <div className="flex flex-col w-full overflow-visible">
            <BlurTextReveal
              as="h2"
              text="UAE"
              animationType="chars"
              stagger={0.05}
              className="text-dark-font relative mrquee-text leading-[0.8]! uppercase top-word will-change-transform self-start -translate-x-full"
            />
            <BlurTextReveal
              as="span"
              html="Yachts, dining, nightlife, <br/> travel, and VIP bookings."
              animationType="words"
              stagger={0.05}
              className="text-dark-font relative title my-3 mx-auto text-center"
            />
            <BlurTextReveal
              as="h2"
              text="leisure"
              animationType="chars"
              stagger={0.05}
              className="text-dark-font relative mrquee-text leading-[0.8]! uppercase bottom-word will-change-transform self-end translate-x-full"
            />
          </div>
        </div>

        <div className="hidden md:block flex-1" />

        <div className="w-full flex flex-col md:flex-row items-center md:items-end justify-between gap-10 max-md:h-full">
          <FadeInOnScroll className="w-full block relative z-5" start="top 100%">
            <p className="small text-center md:text-left">
              Six dedicated platforms built and <br />
              operated by WaltX Limited for <br />
              discovery across the UAE.
            </p>
          </FadeInOnScroll>
          <WordShiftButton
            text="Explore Platforms"
            href="/work"
            customClass="relative z-5"
          />
        </div>
      </div>

      <div className="absolute inset-0 pointer-events-none flex flex-col w-full h-full z-30">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              if (el) stripeRefs.current[i] = el;
            }}
            style={{
              flex: 1,
              width: "100%",
              marginTop: i > 0 ? "-1px" : undefined,
              paddingBottom: "-1px",
              backgroundColor: "#040508",
              transform: "scaleY(0)",
              transformOrigin: "bottom",
              willChange: "transform",
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default DribbleSection;
