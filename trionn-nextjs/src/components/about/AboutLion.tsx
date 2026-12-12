"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { getCanvasManager } from "@/lib/canvasManager";
import { useSiteSound } from "@/context/SiteSoundContext";

const GRADIENT_TRANSPARENT = "rgba(255,247,216,0)";

const LION_ASSETS = {
  desktop: {
    image: "/images/about/lion.jpg",
    depth: "/images/about/lion-depth.jpg",
  },
  mobile: {
    image: "/images/about/lion-mobile.jpg",
    depth: "/images/about/lion-mobile-depth.jpg",
  },
} as const;

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform sampler2D uImage;
uniform sampler2D uDepth;
uniform vec2 uImageScale;
uniform vec2 uMouseEase;
uniform float uTime;
uniform float uHover;

vec2 containUv(vec2 uv, vec2 viewport, vec2 image) {
  float vr = viewport.x / viewport.y;
  float ir = image.x / image.y;
  vec2 scale = vec2(1.0);
  if (vr > ir) scale.x = ir / vr; else scale.y = vr / ir;
  return (uv - 0.5) / scale + 0.5;
}

void main() {
  vec2 contained = containUv(vUv, uResolution, uImageScale);
  bool outside = contained.x < 0.0 || contained.x > 1.0 || contained.y < 0.0 || contained.y > 1.0;
  vec3 bg = vec3(1.0);
  if (outside) { gl_FragColor = vec4(bg, 1.0); return; }
  vec2 mouse = (uMouseEase - 0.5) * vec2(2.0, -2.0);
  float depth = texture2D(uDepth, contained).r;
  float breathing = sin(uTime * 0.0012) * 0.5 + 0.5;
  float amount = (0.03 + 0.012 * breathing) * uHover;
  vec2 disp = mouse * depth * amount;
  vec2 uv = contained - disp;
  float r = texture2D(uImage, uv + disp * 0.16).r;
  float g = texture2D(uImage, uv).g;
  float b = texture2D(uImage, uv - disp * 0.16).b;
  float a = texture2D(uImage, uv).a;
  vec3 color = mix(bg, vec3(r,g,b), a);
  gl_FragColor = vec4(color, 1.0);
}`;

export interface AboutLionProps {
  className?: string;
  onLoad?: () => void;
  onPreviewLoad?: () => void;
  children?: ReactNode;
}

/**
 * Interactive WebGL depth-map lion portrait paired with an interactive slatted curtain
 * canvas and spatial Web Audio curtain + growl feedback.
 */
export function AboutLion({
  className = "",
  onLoad,
  children,
}: AboutLionProps) {
  const { soundEnabled } = useSiteSound();
  const soundRef = useRef(soundEnabled);
  const [loaded, setLoaded] = useState(false);
  const onLoadRef = useRef(onLoad);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onLoadRef.current = onLoad;
  }, [onLoad]);

  const containerRef = useRef<HTMLDivElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const curtainHostRef = useRef<HTMLDivElement>(null);
  const loadedCalledRef = useRef(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = () => setStarted(true);
    if (document.documentElement.dataset.trionnLionStart === "true") {
      queueMicrotask(() => {
        if (!cancelled) setStarted(true);
      });
      return () => {
        cancelled = true;
      };
    }
    window.addEventListener("trionn:about-lion-start", start, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("trionn:about-lion-start", start);
    };
  }, []);

  useEffect(() => {
    if (!started) return;

    let disposed = false;
    const container = containerRef.current;
    const glCanvas = glCanvasRef.current;
    const curtainHost = curtainHostRef.current;
    if (!container || !glCanvas || !curtainHost) return;

    const isMobileInit = window.innerWidth <= 768;
    const gl = glCanvas.getContext("webgl", {
      antialias: !isMobileInit,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      console.warn("WebGL not supported; lion animation disabled.");
      return;
    }

    // Audio buffers & nodes
    let audioCtx: AudioContext | null = null;
    let audioRequested = false;
    let curtainBuf: AudioBuffer | null = null;
    let growlBuf: AudioBuffer | null = null;
    let curtainSrc: AudioBufferSourceNode | null = null;
    let curtainGain: GainNode | null = null;
    let growlSrc: AudioBufferSourceNode | null = null;
    let growlGain: GainNode | null = null;
    let dragDist = 0;
    let lastClientY = 0;
    let growlStartTime = 0;
    let curtainPlaying = false;
    let growlPlaying = false;
    let curtainStartTime = 0;

    const getAudioCtx = (): AudioContext => {
      if (audioCtx) return audioCtx;
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) throw new Error("Web Audio is not supported in this browser.");
      audioCtx = new Ctor();
      return audioCtx;
    };

    const ensureAudio = () => {
      if (!soundRef.current || audioRequested) return;
      audioRequested = true;
      const ctx = getAudioCtx();
      fetch("/audio/curtain.mp3")
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => {
          curtainBuf = decoded;
        })
        .catch((err) => console.warn("Failed to load curtain audio", err));
      fetch("/audio/lion-growl.mp3")
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => {
          growlBuf = decoded;
        })
        .catch((err) => console.warn("Failed to load lion growl audio", err));
    };

    // Curtain slat physics state
    let slatCanvas: HTMLCanvasElement | null = null;
    let slatCtx: CanvasRenderingContext2D | null = null;
    let slatWidth = 1;
    let slatHeight = 1;
    let slatCount = 0;
    let stepPx = 1;
    let slatOffsets: Float32Array | null = null;
    let slatVels: Float32Array | null = null;
    let slatPositions: Float32Array | null = null;
    let dragging = false;
    let activeSlat = -1;
    let activeCol = -1;
    let dirtySlats = true;
    const curveWeights = new Float32Array(33);

    const updateCurveWeights = () => {
      const center = (activeCol >= 0 ? activeCol : 16) / 32;
      for (let t = 0; t <= 32; t++) {
        const d = t / 32 - center;
        curveWeights[t] = Math.exp(-(15.4320987654321 * (d * d)));
      }
    };
    updateCurveWeights();

    const triggerAudio = () => {
      if (!slatOffsets) return;
      if (soundRef.current) ensureAudio();
      if (!curtainPlaying && dragDist > 1) {
        if (soundRef.current && curtainBuf && !curtainPlaying) {
          const ctx = getAudioCtx();
          if (ctx.state === "suspended") ctx.resume();
          curtainPlaying = true;
          curtainStartTime = ctx.currentTime;
          if (curtainSrc) {
            try {
              curtainSrc.stop();
            } catch {
              // ignore
            }
          }
          const dur = curtainBuf.duration;
          const loopStart = Math.min(0.1, 0.1 * dur);
          const loopEnd = Math.min(1.5, 0.5 * dur);
          curtainSrc = ctx.createBufferSource();
          curtainSrc.buffer = curtainBuf;
          curtainSrc.loop = true;
          curtainSrc.loopStart = loopStart;
          curtainSrc.loopEnd = loopEnd;
          curtainGain = ctx.createGain();
          curtainGain.gain.value = 0;
          curtainSrc.connect(curtainGain);
          curtainGain.connect(ctx.destination);
          curtainSrc.start(0, loopStart);
        }
      }
      if (
        !growlPlaying &&
        curtainPlaying &&
        Math.abs(slatOffsets[activeSlat]) > 15 &&
        audioCtx &&
        audioCtx.currentTime - curtainStartTime >= 0.5
      ) {
        if (soundRef.current && growlBuf && !growlPlaying) {
          const ctx = getAudioCtx();
          if (ctx.state === "suspended") ctx.resume();
          growlPlaying = true;
          growlStartTime = ctx.currentTime;
          if (growlSrc) {
            try {
              growlSrc.stop();
            } catch {
              // ignore
            }
          }
          const offset = Math.random() * Math.max(0, growlBuf.duration - 1.7);
          growlSrc = ctx.createBufferSource();
          growlSrc.buffer = growlBuf;
          growlSrc.loop = false;
          growlGain = ctx.createGain();
          growlGain.gain.value = 0;
          growlSrc.connect(growlGain);
          growlGain.connect(ctx.destination);
          growlSrc.start(0, offset);
        }
      }
    };

    const onSlatMouseDown = (e: MouseEvent) => {
      if (!slatCanvas) return;
      ensureAudio();
      const rect = slatCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const idx = Math.floor(y / 35);
      if (idx < 0 || idx >= slatCount) return;
      dragging = true;
      activeSlat = idx;
      activeCol = Math.round((x / slatWidth) * 32);
      lastClientY = y;
      dragDist = 0;
      curtainPlaying = false;
      growlPlaying = false;
      updateCurveWeights();
      dirtySlats = true;
      e.preventDefault();
    };

    const onSlatTouchStart = (e: TouchEvent) => {
      if (!slatCanvas || !e.touches.length) return;
      ensureAudio();
      const rect = slatCanvas.getBoundingClientRect();
      const touch = e.touches[0];
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;
      const idx = Math.floor(y / 35);
      if (idx < 0 || idx >= slatCount) return;
      dragging = true;
      activeSlat = idx;
      activeCol = Math.round((x / slatWidth) * 32);
      lastClientY = y;
      dragDist = 0;
      curtainPlaying = false;
      growlPlaying = false;
      updateCurveWeights();
      dirtySlats = true;
    };

    const onSlatMouseMove = (e: MouseEvent) => {
      if (!dragging || !slatCanvas || !slatOffsets) return;
      const rect = slatCanvas.getBoundingClientRect();
      const y = e.clientY - rect.top;
      dragDist += Math.abs(y - lastClientY);
      lastClientY = y;
      slatOffsets[activeSlat] = y - 35 * activeSlat - 14;
      triggerAudio();
      dirtySlats = true;
    };

    const onSlatTouchMove = (e: TouchEvent) => {
      if (!dragging || !slatCanvas || !slatOffsets || !e.touches.length) return;
      const rect = slatCanvas.getBoundingClientRect();
      const y = e.touches[0].clientY - rect.top;
      dragDist += Math.abs(y - lastClientY);
      lastClientY = y;
      slatOffsets[activeSlat] = y - 35 * activeSlat - 14;
      triggerAudio();
      dirtySlats = true;
    };

    const onSlatRelease = () => {
      if (!dragging) return;
      dragging = false;
      dirtySlats = true;
      const wasPlaying = curtainPlaying;
      curtainPlaying = false;
      growlPlaying = false;
      if (!soundRef.current) return;
      if (curtainSrc) {
        try {
          curtainSrc.stop();
        } catch {
          // ignore
        }
      }
      curtainSrc = null;
      curtainGain = null;
      if (growlSrc) {
        try {
          growlSrc.stop();
        } catch {
          // ignore
        }
      }
      growlSrc = null;
      growlGain = null;
      if (!wasPlaying || !curtainBuf) return;
      const ctx = getAudioCtx();
      if (ctx.state === "suspended") ctx.resume();
      const releaseOffset = Math.min(1.8, 0.6 * curtainBuf.duration);
      const src = ctx.createBufferSource();
      src.buffer = curtainBuf;
      const gain = ctx.createGain();
      gain.gain.value = 0.4;
      gain.gain.setTargetAtTime(0, ctx.currentTime + 0.2, 0.1);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, releaseOffset);
    };

    const traceSlatPath = (baseY: number, delta: number, height: number) => {
      if (!slatCtx) return;
      for (let i = 0; i <= 32; i++) {
        const x = i * stepPx;
        const y = baseY + delta * curveWeights[i];
        if (i === 0) slatCtx.moveTo(x, y);
        else slatCtx.lineTo(x, y);
      }
      for (let i = 32; i >= 0; i--) {
        const x = i * stepPx;
        const y = baseY + delta * curveWeights[i] + height;
        slatCtx.lineTo(x, y);
      }
      slatCtx.closePath();
    };

    const drawSlat = (idx: number, posY: number, height: number) => {
      if (!slatCtx || height < 0.5) return;
      const baseY = 35 * idx;
      const delta = posY - baseY;
      slatCtx.beginPath();
      traceSlatPath(baseY, delta, height);
      const grad = slatCtx.createLinearGradient(0, posY, 0, posY + 2 * height);
      grad.addColorStop(0, GRADIENT_TRANSPARENT);
      grad.addColorStop(1, "#FFF7D8");
      slatCtx.fillStyle = grad;
      slatCtx.fill();

      if (delta < 0) {
        const alpha = Math.min(1, Math.abs(delta) / 30);
        slatCtx.beginPath();
        traceSlatPath(baseY, delta, height);
        const topGrad = slatCtx.createLinearGradient(0, posY + height, 0, posY);
        topGrad.addColorStop(0, GRADIENT_TRANSPARENT);
        topGrad.addColorStop(1, `rgba(255,247,216,${alpha.toFixed(3)})`);
        slatCtx.fillStyle = topGrad;
        slatCtx.fill();
      }

      slatCtx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const x = i * stepPx;
        const y = baseY + delta * curveWeights[i];
        if (i === 0) slatCtx.moveTo(x, y);
        else slatCtx.lineTo(x, y);
      }
      slatCtx.strokeStyle = "rgba(255,247,216,0.5)";
      slatCtx.lineWidth = 1;
      slatCtx.stroke();
    };

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Failed to create shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(err ?? "Shader compile error");
      }
      return shader;
    };

    const createTexture = (img: HTMLImageElement) => {
      const tex = gl.createTexture();
      if (!tex) throw new Error("Failed to create texture");
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.bindTexture(gl.TEXTURE_2D, null);
      return tex;
    };

    const loadImage = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          if (img.decode) {
            img.decode().then(() => resolve(img)).catch(() => resolve(img));
          } else {
            resolve(img);
          }
        };
        img.onerror = reject;
        img.src = src;
      });

    const program = gl.createProgram();
    if (!program) throw new Error("Failed to create program");
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const err = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(err ?? "Program link error");
    }
    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      resolution: gl.getUniformLocation(program, "uResolution"),
      image: gl.getUniformLocation(program, "uImage"),
      depth: gl.getUniformLocation(program, "uDepth"),
      imageScale: gl.getUniformLocation(program, "uImageScale"),
      mouseEase: gl.getUniformLocation(program, "uMouseEase"),
      time: gl.getUniformLocation(program, "uTime"),
      hover: gl.getUniformLocation(program, "uHover"),
    };

    const state = {
      mouse: { x: 0.5, y: 0.5 },
      eased: { x: 0.5, y: 0.5 },
      hover: 1,
      width: 1,
      height: 1,
      imageWidth: 1,
      imageHeight: 1,
      mode: null as "desktop" | "mobile" | null,
    };

    let textures: WebGLTexture[] = [];

    const resize = () => {
      const vw = Math.max(window.innerWidth, 1);
      const desktop = vw > 768;
      const dpr = Math.min(window.devicePixelRatio || 1, desktop ? 2 : 1.5);
      const targetW = desktop
        ? vw <= 1024
          ? Math.round(1.8 * vw)
          : Math.max(state.imageWidth, vw)
        : Math.min(state.imageWidth, vw);
      const targetH = Math.max(
        1,
        Math.round(state.imageHeight * (targetW / state.imageWidth))
      );

      container.style.width = `${vw}px`;
      container.style.height = `${targetH}px`;
      container.style.maxHeight = "none";
      if (targetW > vw) {
        container.style.overflow = "hidden";
        glCanvas.style.marginLeft = `${Math.round((vw - targetW) / 2)}px`;
      } else {
        container.style.overflow = "";
        glCanvas.style.marginLeft = "";
      }

      glCanvas.style.width = `${targetW}px`;
      glCanvas.style.height = `${targetH}px`;
      glCanvas.width = Math.max(1, Math.round(targetW * dpr));
      glCanvas.height = Math.max(1, Math.round(targetH * dpr));
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);

      state.width = glCanvas.width;
      state.height = glCanvas.height;
      slatWidth = vw;
      slatHeight = targetH;
      stepPx = slatWidth / 32;

      if (!slatCanvas) {
        slatCanvas = document.createElement("canvas");
        slatCanvas.style.cssText =
          "position:absolute;inset:0;display:block;cursor:ns-resize;touch-action:none;z-index:2;pointer-events:auto;";
        curtainHost.appendChild(slatCanvas);
        slatCanvas.addEventListener("mousedown", onSlatMouseDown);
        slatCanvas.addEventListener("touchstart", onSlatTouchStart, {
          passive: true,
        });
      }

      slatCanvas.width = Math.round(vw);
      slatCanvas.height = Math.round(targetH);
      slatCanvas.style.width = `${vw}px`;
      slatCanvas.style.height = `${targetH}px`;
      slatCtx = slatCanvas.getContext("2d");

      slatCount = Math.ceil(targetH / 35) + 2;
      slatOffsets = new Float32Array(slatCount);
      slatVels = new Float32Array(slatCount);
      slatPositions = new Float32Array(slatCount);
      dirtySlats = true;
      updateCurveWeights();
    };

    const setPointer = (x: number, y: number) => {
      const rect = glCanvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        state.mouse.x = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
        state.mouse.y = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
        state.hover = 1;
      }
    };

    const renderFrame = (time: number) => {
      state.eased.x += (state.mouse.x - state.eased.x) * 0.07;
      state.eased.y += (state.mouse.y - state.eased.y) * 0.07;

      gl.uniform2f(uniforms.resolution, state.width, state.height);
      gl.uniform2f(uniforms.mouseEase, state.eased.x, state.eased.y);
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.hover, state.hover);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (slatCtx && dirtySlats && slatOffsets && slatPositions && slatVels) {
        slatCtx.clearRect(0, 0, slatWidth, slatHeight);
        let moved = false;

        for (let i = 0; i < slatCount; i++) {
          if (dragging && i === activeSlat) {
            moved = true;
            continue;
          }
          if (dragging && activeSlat >= 0) {
            const activeOff = slatOffsets[activeSlat];
            if ((activeOff > 0 && i < activeSlat) || (activeOff < 0 && i > activeSlat)) {
              if (slatOffsets[i] !== 0 || slatVels[i] !== 0) moved = true;
              slatOffsets[i] = 0;
              slatVels[i] = 0;
              continue;
            }
          }
          const force = -(0.12 * slatOffsets[i]);
          slatVels[i] = (slatVels[i] + force) * 0.65;
          slatOffsets[i] += slatVels[i];
          if (Math.abs(slatOffsets[i]) < 0.01 && Math.abs(slatVels[i]) < 0.01) {
            slatOffsets[i] = 0;
            slatVels[i] = 0;
          } else {
            moved = true;
          }
        }

        if (dragging && activeSlat >= 0) {
          const activeOff = slatOffsets[activeSlat];
          if (activeOff !== 0) {
            if (activeOff > 0) {
              for (let k = 1; k < slatCount; k++) {
                const idx = activeSlat + k;
                const prev = idx - 1;
                if (idx >= slatCount) break;
                const overlap = 35 * prev + slatOffsets[prev] + 28 - 35 * idx;
                if (overlap <= 0) break;
                const impulse = (overlap - slatOffsets[idx]) * 0.22;
                slatVels[idx] = Math.max(
                  -18,
                  Math.min(18, (slatVels[idx] + impulse) * 0.62)
                );
                slatOffsets[idx] += slatVels[idx];
                if (slatOffsets[idx] > slatOffsets[activeSlat]) {
                  slatOffsets[idx] = slatOffsets[activeSlat];
                  slatVels[idx] = 0;
                }
                moved = true;
              }
            } else {
              for (let k = 1; k < slatCount; k++) {
                const idx = activeSlat - k;
                const next = idx + 1;
                if (idx < 0) break;
                const overlap = 35 * idx + 28 - (35 * next + slatOffsets[next]);
                if (overlap <= 0) break;
                const impulse = (-overlap - slatOffsets[idx]) * 0.22;
                slatVels[idx] = Math.max(
                  -18,
                  Math.min(18, (slatVels[idx] + impulse) * 0.62)
                );
                slatOffsets[idx] += slatVels[idx];
                moved = true;
              }
            }
          }
        }

        for (let i = 0; i < slatCount; i++) {
          slatPositions[i] = 35 * i + slatOffsets[i];
        }

        for (let i = 0; i < slatCount; i++) {
          const nextPos = i + 1 < slatCount ? slatPositions[i + 1] : slatPositions[i] + 35;
          const nextPinch = Math.max(0, 35 - (nextPos - slatPositions[i]));
          const prevPos = i > 0 ? slatPositions[i - 1] : slatPositions[i] - 35;
          const prevPinch = Math.max(0, 35 - (slatPositions[i] - prevPos));
          const slatDrawHeight = Math.max(1, 28 - 0.9 * Math.max(nextPinch, prevPinch));
          drawSlat(i, slatPositions[i], slatDrawHeight);
        }

        dirtySlats = moved;
      }

      if (dragging) triggerAudio();
      if (dragging && soundRef.current && audioCtx) {
        let curtainGainTarget = 0;
        let growlGainTarget = 0;
        if (dragDist > 0.5) {
          curtainGainTarget = Math.min(1, 0.6 + 0.02 * dragDist);
        }
        if (growlPlaying) {
          const fadeIn = Math.min(1, 2 * (audioCtx.currentTime - growlStartTime));
          growlGainTarget = Math.min(0.6, 0.4 + 0.01 * dragDist) * fadeIn;
        }
        curtainGain?.gain.setTargetAtTime(curtainGainTarget, audioCtx.currentTime, 0.03);
        growlGain?.gain.setTargetAtTime(growlGainTarget, audioCtx.currentTime, 0.05);
        dragDist *= 0.7;
      }
    };

    const loadMode = async (mode: "desktop" | "mobile") => {
      const pair = LION_ASSETS[mode];
      const [img, depthImg] = await Promise.all([
        loadImage(pair.image),
        loadImage(pair.depth),
      ]);
      if (disposed) return;

      state.imageWidth = img.naturalWidth || img.width;
      state.imageHeight = img.naturalHeight || img.height;

      const texImg = createTexture(img);
      const texDepth = createTexture(depthImg);
      textures.push(texImg, texDepth);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texImg);
      gl.uniform1i(uniforms.image, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texDepth);
      gl.uniform1i(uniforms.depth, 1);

      gl.uniform2f(uniforms.imageScale, state.imageWidth, state.imageHeight);
      state.mode = mode;

      resize();
      renderFrame(performance.now());
      setLoaded(true);
      if (onLoadRef.current && !loadedCalledRef.current) {
        loadedCalledRef.current = true;
        onLoadRef.current();
      }
    };

    const onMouseMove = (e: MouseEvent) => setPointer(e.clientX, e.clientY);
    const onMouseLeave = () => {
      state.mouse.x = 0.5;
      state.mouse.y = 0.5;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length) setPointer(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length) setPointer(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onResize = () => {
      const mode: "desktop" | "mobile" = window.innerWidth <= 768 ? "mobile" : "desktop";
      if (mode === state.mode) resize();
      else void loadMode(mode);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("mousemove", onSlatMouseMove);
    window.addEventListener("touchmove", onSlatTouchMove, { passive: true });
    window.addEventListener("mouseup", onSlatRelease);
    window.addEventListener("touchend", onSlatRelease);
    window.addEventListener("resize", onResize);

    const manager = getCanvasManager();
    const taskId = manager.register(renderFrame, false);
    const io = new IntersectionObserver(
      ([entry]) => manager.setActive(taskId, entry.isIntersecting),
      { root: null, threshold: 0, rootMargin: "64px 0px" }
    );
    io.observe(container);

    const initMode: "desktop" | "mobile" = window.innerWidth <= 768 ? "mobile" : "desktop";
    loadMode(initMode).catch((err) => {
      console.error("AboutLion: failed to load assets", err);
    });

    return () => {
      disposed = true;
      manager.unregister(taskId);
      io.disconnect();
      if (curtainSrc) {
        try {
          curtainSrc.stop();
        } catch {
          // ignore
        }
      }
      if (growlSrc) {
        try {
          growlSrc.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("mousemove", onSlatMouseMove);
      window.removeEventListener("touchmove", onSlatTouchMove);
      window.removeEventListener("mouseup", onSlatRelease);
      window.removeEventListener("touchend", onSlatRelease);
      window.removeEventListener("resize", onResize);
      if (slatCanvas) {
        slatCanvas.removeEventListener("mousedown", onSlatMouseDown);
        slatCanvas.removeEventListener("touchstart", onSlatTouchStart);
        slatCanvas.remove();
        slatCanvas = null;
      }
      textures.forEach((tex) => gl.deleteTexture(tex));
      textures = [];
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
    };
  }, [started]);

  return (
    <div
      ref={containerRef}
      className={`relative leading-0 mx-auto w-screen aspect-[660/1434] max-h-none md:aspect-[2048/1200] md:max-h-[1200px] ${className}`}
    >
      <canvas
        ref={glCanvasRef}
        className={`relative z-[1] block mx-auto touch-none h-full aspect-[660/1434] md:aspect-[2048/1200] transition-opacity duration-100 ease-out ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
      {children}
      <div
        ref={curtainHostRef}
        className="absolute inset-0 z-2 pointer-events-none overflow-hidden w-full h-full"
        style={{
          mixBlendMode: "luminosity",
          opacity: 0.9 * Number(loaded),
          transition: "opacity 100ms ease-out",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 18%, black 100%), linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 18%, black 100%), linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
          WebkitMaskComposite: "destination-in",
          maskComposite: "intersect",
          willChange: "transform",
        }}
      />
    </div>
  );
}

export default AboutLion;
