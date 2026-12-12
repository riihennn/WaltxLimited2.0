import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main(){
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT_SHADER = `
  uniform sampler2D map;
  uniform float alpha;
  uniform vec2 uSize;
  uniform float uRadius;
  varying vec2 vUv;
  void main(){
    vec2 pxPos = (vUv - 0.5) * uSize;
    vec2 halfSize = uSize * 0.5;
    vec2 q = abs(pxPos) - halfSize + uRadius;
    float dist = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - uRadius;
    float edge = 1.0 - smoothstep(-0.5, 0.5, dist);
    if (edge <= 0.0) discard;
    vec4 c = texture2D(map, vUv);
    gl_FragColor = vec4(c.rgb, c.a * alpha * edge);
  }`;

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getAbsTop(el: HTMLElement | null) {
  let top = 0;
  let cur: HTMLElement | null = el;
  while (cur) {
    top += cur.offsetTop;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return top;
}

function getAbsLeft(el: HTMLElement | null) {
  let left = 0;
  let cur: HTMLElement | null = el;
  while (cur) {
    left += cur.offsetLeft;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return left;
}

interface FlagStage {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  w: number;
  h: number;
  resize: () => void;
}

class CardFlagWave {
  cardEl: HTMLElement;
  stage: FlagStage;
  thumb: HTMLElement | null;
  img: HTMLImageElement | null;
  mesh: THREE.Mesh | null = null;
  restX: Float32Array | null = null;
  restY: Float32Array | null = null;
  running = false;
  hover = false;
  pointerInside = false;
  hoverQueued = false;
  startTime = 0;
  settleFrom = 0;
  settleT = 0;
  settleStart = 0;
  settling = false;
  curWAmt = 0;
  curWaveT = 0;
  texReady = false;
  pendingIntro = false;
  visible = false;
  lastW = 0;
  lastH = 0;
  absTop = 0;
  absLeft = 0;
  private _onEnter: () => void;
  private _onLeave: () => void;
  private markActive: () => void;
  private loader: THREE.TextureLoader;

  constructor(
    cardEl: HTMLElement,
    stage: FlagStage,
    loader: THREE.TextureLoader,
    markActive: () => void
  ) {
    this.cardEl = cardEl;
    this.stage = stage;
    this.loader = loader;
    this.markActive = markActive;
    this.thumb = cardEl.querySelector(".card-thumb");
    this.img = this.thumb ? this.thumb.querySelector("img") : null;
    if (this.img) this.img.style.visibility = "hidden";
    this._onEnter = () => this.startHover();
    this._onLeave = () => this.stopHover();
    this.build();
    this.bindHover();
  }

  build() {
    if (!this.thumb || !this.img) return;
    const rect = this.thumb.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w < 2 || h < 2) return;

    this.lastW = w;
    this.lastH = h;
    this.absTop = getAbsTop(this.thumb);
    this.absLeft = getAbsLeft(this.thumb);

    if (this.mesh) {
      this.stage.scene.remove(this.mesh);
      const mat = this.mesh.material as THREE.ShaderMaterial;
      mat.uniforms?.map?.value?.dispose?.();
      this.mesh.geometry.dispose();
      mat.dispose();
      this.mesh = null;
    }

    const geo = new THREE.PlaneGeometry(w, h, 32, 24);
    const pos = geo.attributes.position;
    this.restX = new Float32Array(pos.count);
    this.restY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.restX[i] = pos.getX(i);
      this.restY[i] = pos.getY(i);
    }

    const tex = this.loader.load(this.img.currentSrc || this.img.src, () => {
      this.texReady = true;
      this.applyWave(0, 0);
      this.updatePosition();
      this.render();
      if (this.pendingIntro) {
        this.pendingIntro = false;
        this.runIntro();
      }
    });
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: tex },
        alpha: { value: 0 },
        uSize: { value: new THREE.Vector2(w, h) },
        uRadius: { value: 8 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.stage.scene.add(this.mesh);
    this.updatePosition();
  }

  bindHover() {
    this.cardEl.addEventListener("mouseenter", this._onEnter);
    this.cardEl.addEventListener("mouseleave", this._onLeave);
  }

  unbindHover() {
    this.cardEl.removeEventListener("mouseenter", this._onEnter);
    this.cardEl.removeEventListener("mouseleave", this._onLeave);
  }

  updatePosition() {
    if (!this.mesh || !this.thumb) return false;
    const rect = this.thumb.getBoundingClientRect();
    this.mesh.position.x = rect.left + 0.5 * rect.width - 0.5 * this.stage.w;
    this.mesh.position.y = 0.5 * this.stage.h - (rect.top + 0.5 * rect.height);
    this.mesh.visible = rect.bottom > -160 && rect.top < this.stage.h + 160;
    const op = parseFloat(
      this.cardEl.style.opacity || getComputedStyle(this.cardEl).opacity || "0"
    );
    (this.mesh.material as THREE.ShaderMaterial).uniforms.alpha.value = Math.max(
      0,
      Math.min(1, op)
    );
    return this.mesh.visible;
  }

  recachePosition() {
    if (!this.thumb) return;
    this.absTop = getAbsTop(this.thumb);
    this.absLeft = getAbsLeft(this.thumb);
  }

  applyWave(amp: number, phase: number) {
    if (!this.mesh || !this.restX || !this.restY) return;
    const pos = this.mesh.geometry.attributes.position;
    const h = this.lastH;
    const w = this.lastW;
    for (let i = 0; i < pos.count; i++) {
      const rx = this.restX[i];
      const ry = this.restY[i];
      const ny = 1 - (ry / h + 0.5);
      pos.setXYZ(i, rx, ry, amp * ny * Math.sin(ny * Math.PI * 1.2 - 1.8 * phase) * w * 0.04);
    }
    pos.needsUpdate = true;
  }

  runIntro() {
    if (!this.texReady) {
      this.pendingIntro = true;
      return;
    }
    this.hover = false;
    this.settling = false;
    this.running = true;
    this.startTime = performance.now();
    this.markActive();
  }

  startHover() {
    this.pointerInside = true;
    if (!this.texReady) return;
    if (this.running && !this.hover) {
      this.hoverQueued = true;
      this.markActive();
      return;
    }
    this.hoverQueued = false;
    this.hover = true;
    this.settling = false;
    this.running = true;
    this.startTime = performance.now();
    this.markActive();
  }

  stopHover() {
    this.pointerInside = false;
    this.hoverQueued = false;
    if (!this.mesh || !this.texReady) return;
    if (this.running && !this.hover) {
      this.markActive();
      return;
    }
    this.hover = false;
    this.running = false;
    this.settling = true;
    this.settleFrom = this.curWAmt;
    this.settleT = this.curWaveT;
    this.settleStart = performance.now();
    this.markActive();
  }

  tick(now: number) {
    this.updatePosition();
    if (!this.mesh || !this.texReady) return false;
    if (this.running) {
      const elapsed = now - this.startTime;
      let amp: number;
      let phase: number;
      if (this.hover) {
        const cycle = (elapsed % 3000) / 3000;
        amp = 0.18 * Math.sin(Math.PI * cycle);
        phase = cycle * Math.PI * 2;
      } else {
        const t = Math.min(elapsed / 3000, 1);
        amp = easeInOutCubic(Math.sin(Math.PI * t));
        phase = t * Math.PI * 2.2;
        if (elapsed >= 3000) {
          this.applyWave(0, 0);
          this.curWAmt = 0;
          this.curWaveT = 0;
          if (this.hoverQueued && this.pointerInside) {
            this.hoverQueued = false;
            this.hover = true;
            this.running = true;
            this.settling = false;
            this.startTime = now;
          } else {
            this.hoverQueued = false;
            this.running = false;
            this.settling = true;
            this.settleFrom = 0;
            this.settleT = 0;
            this.settleStart = now;
          }
          return true;
        }
      }
      this.curWAmt = amp;
      this.curWaveT = phase;
      this.applyWave(amp, phase);
      return true;
    }

    if (this.settling) {
      const dur = this.hover ? 500 : 300;
      const t = Math.min((now - this.settleStart) / dur, 1);
      const amp = this.settleFrom * (1 - easeInOutCubic(t));
      this.curWAmt = amp;
      this.applyWave(amp, this.settleT);
      if (t >= 1) {
        this.settling = false;
        this.curWAmt = 0;
        this.applyWave(0, 0);
      }
      return this.settling;
    }
    return false;
  }

  render() {
    this.stage.renderer.render(this.stage.scene, this.stage.camera);
  }
}

export function initFlagwave(root: ParentNode = document) {
  const cardEls = Array.from(root.querySelectorAll<HTMLElement>(".project-card"));
  if (!cardEls.length) return { dispose: () => {} };

  const canvas = document.createElement("canvas");
  canvas.id = "shared-card-wave-canvas";
  document.body.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0, 0);
  renderer.info.autoReset = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20000);
  const stage: FlagStage = {
    canvas,
    renderer,
    scene,
    camera,
    w: window.innerWidth,
    h: window.innerHeight,
    resize: () => {},
  };
  stage.resize = () => {
    stage.w = window.innerWidth;
    stage.h = window.innerHeight;
    const rad = THREE.MathUtils.degToRad(camera.fov);
    camera.aspect = stage.w / stage.h;
    camera.position.set(0, 0, (0.5 * stage.h) / Math.tan(0.5 * rad));
    camera.updateProjectionMatrix();
    renderer.setSize(stage.w, stage.h, false);
  };
  stage.resize();

  const loader = new THREE.TextureLoader();
  let animRaf: number | null = null;
  let posQueued = false;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let revealedCount = 0;
  let hidden = document.hidden;
  let resizeRaf: number | null = null;
  let resizeDebounce: ReturnType<typeof setTimeout> | null = null;
  let lastVw = window.innerWidth;

  const requestAnimFrame = () => {
    if (!hidden && !animRaf) animRaf = requestAnimationFrame(runLoop);
  };

  const runLoop = (now: number) => {
    animRaf = null;
    if (hidden) return;
    let keepGoing = false;
    let anyVisible = false;
    cards.forEach((c) => {
      if (c.tick(now)) keepGoing = true;
      if (c.mesh && c.mesh.visible) anyVisible = true;
    });
    if (anyVisible) renderer.render(scene, camera);
    if (keepGoing) animRaf = requestAnimationFrame(runLoop);
  };

  const renderPositions = () => {
    if (hidden) return;
    let anyVisible = false;
    cards.forEach((c) => {
      if (c.updatePosition()) anyVisible = true;
    });
    if (anyVisible) renderer.render(scene, camera);
  };

  const schedulePositionSync = () => {
    if (!posQueued) {
      posQueued = true;
      requestAnimationFrame(() => {
        posQueued = false;
        renderPositions();
      });
    }
  };

  const cards = cardEls.map((el) => new CardFlagWave(el, stage, loader, requestAnimFrame));

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const card = cards.find((c) => c.cardEl === entry.target);
        if (card && entry.isIntersecting) {
          entry.target.classList.add("card-revealed");
          card.updatePosition();
          schedulePositionSync();
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -5% 0px" }
  );
  cardEls.forEach((el) => io.observe(el));

  const onResize = () => {
    if (window.innerWidth === lastVw) return;
    lastVw = window.innerWidth;
    if (resizeDebounce) clearTimeout(resizeDebounce);
    resizeDebounce = setTimeout(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        stage.resize();
        cards.forEach((c) => {
          c.recachePosition();
          const rect = c.thumb?.getBoundingClientRect();
          if (rect) {
            if (Math.abs(rect.width - c.lastW) > 2 || Math.abs(rect.height - c.lastH) > 2) {
              c.build();
            } else {
              c.updatePosition();
            }
          }
        });
        ScrollTrigger.refresh();
        schedulePositionSync();
      });
    }, 180);
  };

  const onScroll = () => schedulePositionSync();
  const onWheel = () => schedulePositionSync();
  const onVis = () => {
    hidden = document.hidden;
    if (hidden && animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = null;
    } else {
      schedulePositionSync();
    }
  };
  const onTicker = () => {
    if (!hidden) renderPositions();
  };
  const onStEvent = () => schedulePositionSync();

  gsap.ticker.add(onTicker);
  ScrollTrigger.addEventListener("scrollEnd", onStEvent);
  ScrollTrigger.addEventListener("refresh", onStEvent);
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onWheel, { passive: true });
  document.addEventListener("visibilitychange", onVis);

  pollTimer = setInterval(() => {
    let pending = 0;
    cards.forEach((c) => {
      if (!c.visible) {
        pending++;
        const op = parseFloat(
          c.cardEl.style.opacity || getComputedStyle(c.cardEl).opacity || "0"
        );
        if (op > 0.01) {
          c.visible = true;
          revealedCount++;
          c.runIntro();
        }
      }
    });
    if (pending === 0 || revealedCount >= cards.length) {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    }
  }, 80);

  schedulePositionSync();

  return {
    dispose() {
      gsap.ticker.remove(onTicker);
      ScrollTrigger.removeEventListener("scrollEnd", onStEvent);
      ScrollTrigger.removeEventListener("refresh", onStEvent);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
      if (pollTimer) clearInterval(pollTimer);
      if (animRaf) cancelAnimationFrame(animRaf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      if (resizeDebounce) clearTimeout(resizeDebounce);

      cards.forEach((c) => {
        c.unbindHover();
        if (!c.mesh) return;
        const mat = c.mesh.material as THREE.ShaderMaterial;
        mat.uniforms?.map?.value?.dispose?.();
        scene.remove(c.mesh);
        c.mesh.geometry.dispose();
        mat.dispose();
        c.mesh = null;
      });
      renderer.dispose();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    },
  };
}
