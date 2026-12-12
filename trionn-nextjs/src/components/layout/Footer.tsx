"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import ContactCTA from "@/components/common/ContactCTA";
import WordShiftButton from "@/components/common/WordShiftButton";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import HoverBlur from "@/components/common/HoverBlur";
import { useSiteSound } from "@/context/SiteSoundContext";
import { getCanvasManager } from "@/lib/canvasManager";
import { useTransitionReady } from "@/lib/transitionEvents";
import { bookACallUrl, enquiry, social } from "@/data/siteData";

gsap.registerPlugin(useGSAP);

interface FooterAtmosphereValue {
  pulseSmoke: (amount: number) => void;
  setAudioContext: (ctx: AudioContext) => void;
  getSmokeAnalyser: (ctx: AudioContext) => AnalyserNode | null;
  audioContextRef: React.MutableRefObject<AudioContext | null>;
  smokePulseRef: React.MutableRefObject<number>;
}

const FooterAtmosphereContext = createContext<FooterAtmosphereValue | null>(null);

function useFooterAtmosphere() {
  const ctx = useContext(FooterAtmosphereContext);
  if (!ctx) {
    throw new Error(
      "useFooterAtmosphere must be used within FooterAtmosphereProvider"
    );
  }
  return ctx;
}

function FooterAtmosphereProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const smokePulseRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const pulseSmoke = useCallback((amount: number) => {
    smokePulseRef.current = Math.min(1, smokePulseRef.current + amount);
  }, []);

  const setAudioContext = useCallback((ctx: AudioContext) => {
    audioContextRef.current = ctx;
  }, []);

  const getSmokeAnalyser = useCallback((ctx: AudioContext) => {
    if (analyserRef.current) return analyserRef.current;
    try {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
      return analyser;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({
      pulseSmoke,
      setAudioContext,
      getSmokeAnalyser,
      audioContextRef,
      smokePulseRef,
    }),
    [pulseSmoke, setAudioContext, getSmokeAnalyser]
  );

  return (
    <FooterAtmosphereContext.Provider value={value}>
      {children}
    </FooterAtmosphereContext.Provider>
  );
}

const FOG_FRAGMENT = `
  precision highp float;
  uniform float T;
  uniform float M;
  uniform float H;
  uniform vec2  R;

  float hash(vec2 p){
    if (R.x < 768.0) {
      p = fract(p * vec2(0.3183099, 0.3678794));
      return fract(sin(p.x * 12.9898 + p.y * 78.233) * 43.75854);
    } else {
      p = fract(p * vec2(127.34, 311.7));
      p += dot(p, p + 19.19);
      return fract(p.x * p.y);
    }
  }
  float vnoise(vec2 p){
    vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
    if (R.x < 768.0) {
      i = mod(i, 100.0);
    }
    return mix(
      mix(hash(i),           hash(i+vec2(1,0)), u.x),
      mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p){
    float v=0., a=.5;
    for(int i=0;i<3;i++){
      v += a * vnoise(p);
      p  = p * 2.1 + vec2(3.7, 8.3);
      a *= 0.5;
    }
    return v;
  }

  void main(){
    vec2 uv = gl_FragCoord.xy / R;
    float y = uv.y;
    float aspect = R.x / R.y;

    float vMask = 1.0 - smoothstep(0.0, 1.0, y);
    vMask = pow(vMask, 0.22);
    vMask *= 1.0 - smoothstep(0.95, 1.0, y);
    if(vMask < 0.002){ gl_FragColor = vec4(0.); return; }

    float rise  = T * 0.07;

    float LOOP  = 32.0;
    float mA    = mod(M, LOOP);
    float mB    = mod(M + LOOP * 0.5, LOOP);
    float blend = abs(mod(M, LOOP) / LOOP - 0.5) * 2.0;

    vec2 q, q2;
    if (R.x < 768.0) {
      float qY = (R.y - gl_FragCoord.y) / 88.88;
      q   = vec2(gl_FragCoord.x / 133.33, qY + rise);
      q2  = vec2(gl_FragCoord.x / 153.84, qY * 0.8444 + rise * 0.6);
    } else {
      q   = vec2(uv.x * aspect * 3.0, (1.0 - y) * 4.5 + rise);
      q2  = vec2(uv.x * aspect * 2.6, (1.0 - y) * 3.8 + rise * 0.6);
    }

    vec2 w1a = vec2(fbm(q2 + vec2(0.0, mA*0.15)), fbm(q2 + vec2(4.3, 2.7+mA*0.10)));
    float fA = fbm(q + 1.4*w1a + vec2(0.0, mA*0.06));

    vec2 w1b = vec2(fbm(q2 + vec2(7.3, mB*0.15)), fbm(q2 + vec2(1.8, 5.4+mB*0.10)));
    float fB = fbm(q + 1.4*w1b + vec2(3.7, mB*0.06));

    float f = mix(fA, fB, blend);

    f = max(0.0, f - 0.36);
    f = smoothstep(0.0, 0.36, f);
    f = pow(f, 0.85);

    float hoverGlow = H * 0.42;
    f = clamp(f + H * 0.14, 0.0, 1.0);

    float baseFog = smoothstep(0.35, 0.0, y) * 0.14
                  + smoothstep(0.18, 0.0, y) * 0.11;

    float alpha = (f + baseFog + hoverGlow * vMask) * vMask * 0.94;
    alpha = clamp(alpha, 0.0, 0.82);

    vec3 charcoal = vec3(0.02, 0.03, 0.05);
    vec3 ashGrey  = vec3(0.12, 0.14, 0.18);
    vec3 lightGrey= vec3(0.28, 0.31, 0.36);
    vec3 hoverTint = vec3(0.35, 0.38, 0.44);
    vec3 col = mix(charcoal, ashGrey,   pow(f, 1.0));
        col  = mix(col,      lightGrey, pow(f, 2.2));
        col  = mix(col,      hoverTint, H * 0.55 * f);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

function FooterFog({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { smokePulseRef, getSmokeAnalyser, audioContextRef } =
    useFooterAtmosphere();
  const glRef = useRef<WebGLRenderingContext | null>(null);

  useGSAP(
    () => {
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!canvas || !wrap) return;

      const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
      });
      if (!gl) return;
      glRef.current = gl;

      const compileShader = (type: number, src: string) => {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        return shader;
      };

      const program = gl.createProgram()!;
      const vs = compileShader(
        gl.VERTEX_SHADER,
        "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"
      );
      const fs = compileShader(gl.FRAGMENT_SHADER, FOG_FRAGMENT);
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const posLoc = gl.getAttribLocation(program, "p");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uT = gl.getUniformLocation(program, "T");
      const uR = gl.getUniformLocation(program, "R");
      const uM = gl.getUniformLocation(program, "M");
      const uH = gl.getUniformLocation(program, "H");

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.useProgram(program);

      let audioSmooth = 0;
      let motionAccum = 0;
      let hoverSmooth = 0;
      let lastTime = performance.now();
      let analyser: AnalyserNode | null = null;
      let freqData: Uint8Array<ArrayBuffer> | null = null;
      const startTime = performance.now();

      const resize = () => {
        if (!wrapRef.current || !canvasRef.current) return;
        const w = Math.max(1, wrapRef.current.clientWidth);
        const h = Math.max(1, wrapRef.current.clientHeight);
        canvasRef.current.width = w;
        canvasRef.current.height = h;
        glRef.current?.viewport(0, 0, w, h);
      };

      const ro = new ResizeObserver(resize);
      ro.observe(wrap);
      resize();

      const manager = getCanvasManager();
      const entryId = manager.register(() => {
        const ctxGl = glRef.current;
        const c = canvasRef.current;
        if (!ctxGl || !c) return;

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const audioCtx = audioContextRef.current;
        if (audioCtx && !analyser) {
          analyser = getSmokeAnalyser(audioCtx);
          if (analyser) {
            freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          }
        }
        if (analyser && freqData) {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          const bins = Math.floor(0.5 * freqData.length);
          for (let i = 2; i < bins; i++) sum += freqData[i];
          const level = sum / (255 * Math.max(1, bins));
          const k = level > audioSmooth ? 0.3 : 0.03;
          audioSmooth += (level - audioSmooth) * (1 - Math.pow(1 - k, 60 * dt));
        }

        const pulse = smokePulseRef.current;
        const clamped = Math.min(pulse, 1);
        if (pulse > 0) smokePulseRef.current = pulse * Math.pow(0.9, 60 * dt);
        const hk = clamped > hoverSmooth ? 0.25 : 0.04;
        hoverSmooth += (clamped - hoverSmooth) * (1 - Math.pow(1 - hk, 60 * dt));

        motionAccum += (4 + 16 * audioSmooth + 2.8 * clamped) * dt;
        ctxGl.clear(ctxGl.COLOR_BUFFER_BIT);
        ctxGl.uniform1f(uT, (now - startTime) * 0.001);
        ctxGl.uniform2f(uR, c.width, c.height);
        ctxGl.uniform1f(uM, motionAccum);
        ctxGl.uniform1f(uH, Math.min(hoverSmooth, 1));
        ctxGl.drawArrays(ctxGl.TRIANGLES, 0, 6);
      }, false);

      const io = new IntersectionObserver(
        ([entry]) => manager.setActive(entryId, entry.isIntersecting),
        { root: null, threshold: 0, rootMargin: "160px 0px" }
      );
      io.observe(wrap);

      return () => {
        manager.unregister(entryId);
        io.disconnect();
        ro.disconnect();
        gl.detachShader(program, vs);
        gl.detachShader(program, fs);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        gl.deleteProgram(program);
        gl.deleteBuffer(buf);
        glRef.current = null;
      };
    },
    [getSmokeAnalyser, smokePulseRef, audioContextRef]
  );

  return (
    <div
      ref={wrapRef}
      className={`pointer-events-none absolute inset-0 z-5 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}

const HARP_SVG = `<svg viewBox="0 0 1728 441" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax meet">
<path d="M104.000 38.000H42.000" stroke="#D8D8D8"/>
<path d="M422.000 38.000H360.000" stroke="#D8D8D8"/>
<path d="M640.000 38.000H556.000" stroke="#D8D8D8"/>
<path d="M842.000 38.000H774.000" stroke="#D8D8D8"/>
<path d="M1318.000 38.000H1038.000" stroke="#D8D8D8"/>
<path d="M1418.000 38.000H1350.000" stroke="#D8D8D8"/>
<path d="M1686.000 38.000H1618.000" stroke="#D8D8D8"/>
<path d="M106.895 57.368H44.895" stroke="#D8D8D8"/>
<path d="M419.105 57.368H357.105" stroke="#D8D8D8"/>
<path d="M645.368 57.368H550.632" stroke="#D8D8D8"/>
<path d="M842.000 57.368H774.000" stroke="#D8D8D8"/>
<path d="M1318.000 57.368H1038.000" stroke="#D8D8D8"/>
<path d="M1428.526 57.368H1360.526" stroke="#D8D8D8"/>
<path d="M1675.474 57.368H1607.474" stroke="#D8D8D8"/>
<path d="M109.789 76.737H47.789" stroke="#D8D8D8"/>
<path d="M416.211 76.737H354.211" stroke="#D8D8D8"/>
<path d="M650.737 76.737H545.263" stroke="#D8D8D8"/>
<path d="M842.000 76.737H774.000" stroke="#D8D8D8"/>
<path d="M1318.000 76.737H1038.000" stroke="#D8D8D8"/>
<path d="M1439.053 76.737H1371.053" stroke="#D8D8D8"/>
<path d="M1664.947 76.737H1596.947" stroke="#D8D8D8"/>
<path d="M112.684 96.106H50.684" stroke="#D8D8D8"/>
<path d="M413.316 96.106H351.316" stroke="#D8D8D8"/>
<path d="M656.105 96.106H539.895" stroke="#D8D8D8"/>
<path d="M842.000 96.106H774.000" stroke="#D8D8D8"/>
<path d="M1318.000 96.106H1038.000" stroke="#D8D8D8"/>
<path d="M1449.579 96.106H1381.579" stroke="#D8D8D8"/>
<path d="M1654.421 96.106H1586.421" stroke="#D8D8D8"/>
<path d="M115.579 115.474H53.579" stroke="#D8D8D8"/>
<path d="M410.421 115.474H348.421" stroke="#D8D8D8"/>
<path d="M661.474 115.474H534.526" stroke="#D8D8D8"/>
<path d="M842.000 115.474H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 115.474H1142.000" stroke="#D8D8D8"/>
<path d="M1460.105 115.474H1392.105" stroke="#D8D8D8"/>
<path d="M1643.895 115.474H1575.895" stroke="#D8D8D8"/>
<path d="M118.474 134.842H56.474" stroke="#D8D8D8"/>
<path d="M407.526 134.842H345.526" stroke="#D8D8D8"/>
<path d="M593.158 134.842H529.158" stroke="#D8D8D8"/>
<path d="M666.842 134.842H602.842" stroke="#D8D8D8"/>
<path d="M842.000 134.842H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 134.842H1142.000" stroke="#D8D8D8"/>
<path d="M1470.632 134.842H1402.632" stroke="#D8D8D8"/>
<path d="M1633.368 134.842H1565.368" stroke="#D8D8D8"/>
<path d="M121.368 154.211H59.368" stroke="#D8D8D8"/>
<path d="M404.632 154.211H342.632" stroke="#D8D8D8"/>
<path d="M587.789 154.211H523.789" stroke="#D8D8D8"/>
<path d="M672.211 154.211H608.211" stroke="#D8D8D8"/>
<path d="M842.000 154.211H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 154.211H1142.000" stroke="#D8D8D8"/>
<path d="M1481.158 154.211H1413.158" stroke="#D8D8D8"/>
<path d="M1622.842 154.211H1554.842" stroke="#D8D8D8"/>
<path d="M124.263 173.579H62.263" stroke="#D8D8D8"/>
<path d="M225.779 173.579H171.779" stroke="#D8D8D8"/>
<path d="M292.221 173.579H238.221" stroke="#D8D8D8"/>
<path d="M401.737 173.579H339.737" stroke="#D8D8D8"/>
<path d="M582.421 173.579H518.421" stroke="#D8D8D8"/>
<path d="M677.579 173.579H613.579" stroke="#D8D8D8"/>
<path d="M842.000 173.579H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 173.579H1142.000" stroke="#D8D8D8"/>
<path d="M1491.684 173.579H1423.684" stroke="#D8D8D8"/>
<path d="M1612.316 173.579H1544.316" stroke="#D8D8D8"/>
<path d="M127.158 192.947H65.158" stroke="#D8D8D8"/>
<path d="M224.886 192.947H170.886" stroke="#D8D8D8"/>
<path d="M293.114 192.947H239.114" stroke="#D8D8D8"/>
<path d="M398.842 192.947H336.842" stroke="#D8D8D8"/>
<path d="M577.053 192.947H513.053" stroke="#D8D8D8"/>
<path d="M682.947 192.947H618.947" stroke="#D8D8D8"/>
<path d="M842.000 192.947H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 192.947H1142.000" stroke="#D8D8D8"/>
<path d="M1604.211 192.947H1431.789" stroke="#D8D8D8"/>
<path d="M130.053 212.315H68.053" stroke="#D8D8D8"/>
<path d="M223.994 212.315H169.994" stroke="#D8D8D8"/>
<path d="M294.006 212.315H240.006" stroke="#D8D8D8"/>
<path d="M395.947 212.315H333.947" stroke="#D8D8D8"/>
<path d="M571.684 212.315H507.684" stroke="#D8D8D8"/>
<path d="M688.316 212.315H624.316" stroke="#D8D8D8"/>
<path d="M842.000 212.315H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 212.315H1142.000" stroke="#D8D8D8"/>
<path d="M1594.737 212.315H1441.263" stroke="#D8D8D8"/>
<path d="M132.947 231.685H70.947" stroke="#D8D8D8"/>
<path d="M223.102 231.685H169.102" stroke="#D8D8D8"/>
<path d="M294.898 231.685H240.898" stroke="#D8D8D8"/>
<path d="M393.053 231.685H331.053" stroke="#D8D8D8"/>
<path d="M566.316 231.685H502.316" stroke="#D8D8D8"/>
<path d="M693.684 231.685H629.684" stroke="#D8D8D8"/>
<path d="M842.000 231.685H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 231.685H1142.000" stroke="#D8D8D8"/>
<path d="M1594.737 231.685H1441.263" stroke="#D8D8D8"/>
<path d="M135.842 251.053H73.842" stroke="#D8D8D8"/>
<path d="M222.209 251.053H168.209" stroke="#D8D8D8"/>
<path d="M295.791 251.053H241.791" stroke="#D8D8D8"/>
<path d="M390.158 251.053H328.158" stroke="#D8D8D8"/>
<path d="M699.053 251.053H496.947" stroke="#D8D8D8"/>
<path d="M842.000 251.053H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 251.053H1142.000" stroke="#D8D8D8"/>
<path d="M1604.211 251.053H1431.789" stroke="#D8D8D8"/>
<path d="M138.737 270.421H76.737" stroke="#D8D8D8"/>
<path d="M221.317 270.421H167.317" stroke="#D8D8D8"/>
<path d="M296.683 270.421H242.683" stroke="#D8D8D8"/>
<path d="M387.263 270.421H325.263" stroke="#D8D8D8"/>
<path d="M704.421 270.421H491.579" stroke="#D8D8D8"/>
<path d="M842.000 270.421H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 270.421H1142.000" stroke="#D8D8D8"/>
<path d="M1491.684 270.421H1423.684" stroke="#D8D8D8"/>
<path d="M1612.316 270.421H1544.316" stroke="#D8D8D8"/>
<path d="M220.424 289.789H89.632" stroke="#D8D8D8"/>
<path d="M374.368 289.789H243.576" stroke="#D8D8D8"/>
<path d="M709.789 289.789H486.211" stroke="#D8D8D8"/>
<path d="M842.000 289.789H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 289.789H1142.000" stroke="#D8D8D8"/>
<path d="M1481.158 289.789H1413.158" stroke="#D8D8D8"/>
<path d="M1622.842 289.789H1554.842" stroke="#D8D8D8"/>
<path d="M219.532 309.158H92.526" stroke="#D8D8D8"/>
<path d="M371.474 309.158H244.468" stroke="#D8D8D8"/>
<path d="M715.158 309.158H480.842" stroke="#D8D8D8"/>
<path d="M842.000 309.158H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 309.158H1142.000" stroke="#D8D8D8"/>
<path d="M1470.632 309.158H1402.632" stroke="#D8D8D8"/>
<path d="M1633.368 309.158H1565.368" stroke="#D8D8D8"/>
<path d="M230.421 328.526H100.421" stroke="#D8D8D8"/>
<path d="M363.579 328.526H233.579" stroke="#D8D8D8"/>
<path d="M539.474 328.526H475.474" stroke="#D8D8D8"/>
<path d="M720.526 328.526H656.526" stroke="#D8D8D8"/>
<path d="M1014.000 328.526H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 328.526H1142.000" stroke="#D8D8D8"/>
<path d="M1460.105 328.526H1392.105" stroke="#D8D8D8"/>
<path d="M1643.895 328.526H1575.895" stroke="#D8D8D8"/>
<path d="M233.316 347.895H103.316" stroke="#D8D8D8"/>
<path d="M360.684 347.895H230.684" stroke="#D8D8D8"/>
<path d="M534.105 347.895H470.105" stroke="#D8D8D8"/>
<path d="M725.895 347.895H661.895" stroke="#D8D8D8"/>
<path d="M1014.000 347.895H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 347.895H1142.000" stroke="#D8D8D8"/>
<path d="M1449.579 347.895H1381.579" stroke="#D8D8D8"/>
<path d="M1654.421 347.895H1586.421" stroke="#D8D8D8"/>
<path d="M236.211 367.263H106.211" stroke="#D8D8D8"/>
<path d="M357.789 367.263H227.789" stroke="#D8D8D8"/>
<path d="M528.737 367.263H464.737" stroke="#D8D8D8"/>
<path d="M731.263 367.263H667.263" stroke="#D8D8D8"/>
<path d="M1014.000 367.263H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 367.263H1142.000" stroke="#D8D8D8"/>
<path d="M1439.053 367.263H1371.053" stroke="#D8D8D8"/>
<path d="M1664.947 367.263H1596.947" stroke="#D8D8D8"/>
<path d="M239.105 386.632H109.105" stroke="#D8D8D8"/>
<path d="M354.895 386.632H224.895" stroke="#D8D8D8"/>
<path d="M523.368 386.632H459.368" stroke="#D8D8D8"/>
<path d="M736.632 386.632H672.632" stroke="#D8D8D8"/>
<path d="M1014.000 386.632H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 386.632H1142.000" stroke="#D8D8D8"/>
<path d="M1428.526 386.632H1360.526" stroke="#D8D8D8"/>
<path d="M1675.474 386.632H1607.474" stroke="#D8D8D8"/>
<path d="M242.000 406.000H112.000" stroke="#D8D8D8"/>
<path d="M352.000 406.000H222.000" stroke="#D8D8D8"/>
<path d="M518.000 406.000H454.000" stroke="#D8D8D8"/>
<path d="M742.000 406.000H678.000" stroke="#D8D8D8"/>
<path d="M1014.000 406.000H774.000" stroke="#D8D8D8"/>
<path d="M1214.000 406.000H1142.000" stroke="#D8D8D8"/>
<path d="M1418.000 406.000H1350.000" stroke="#D8D8D8"/>
<path d="M1686.000 406.000H1618.000" stroke="#D8D8D8"/>
</svg>`;

const NOTES = [196, 220, 247, 294, 330, 392, 440, 494];
let noiseBuffer: AudioBuffer | null = null;

function FooterHarp({
  strokeWidth = 0.6,
  hoverAmp = 7,
  clickAmp = 11,
  className = "",
}: {
  strokeWidth?: number;
  hoverAmp?: number;
  clickAmp?: number;
  className?: string;
}) {
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const { pulseSmoke, setAudioContext, getSmokeAnalyser } = useFooterAtmosphere();
  const { soundEnabled } = useSiteSound();

  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (ctx) {
      if (soundEnabled) ctx.resume().catch(() => {});
      else ctx.suspend().catch(() => {});
    }
  }, [soundEnabled]);

  useEffect(() => {
    const container = svgContainerRef.current;
    if (!container) return;
    container.innerHTML = HARP_SVG;
    const svg = container.querySelector("svg");
    if (!svg) return;

    svg.setAttribute("width", "100%");
    svg.removeAttribute("height");
    svg.style.display = "block";
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.style.flexShrink = "0";

    const playNote = (freq: number, intensity: number) => {
      const ctx = (() => {
        if (!audioCtxRef.current) {
          const AC =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          if (!AC) return null;
          audioCtxRef.current = new AC();
          setAudioContext(audioCtxRef.current);
        }
        return audioCtxRef.current;
      })();
      if (!ctx || !soundEnabled || ctx.state !== "running") return;

      const norm = Math.max(0, Math.min(1, intensity));
      const vol = 0.015 + 0.07 * norm;
      const atk = 0.1 + 0.05 * norm;
      const rel = 1.6 + 0.7 * norm;
      const now = ctx.currentTime;

      const env = ctx.createGain();
      env.gain.setValueAtTime(1e-4, now);
      env.gain.exponentialRampToValueAtTime(vol, now + atk);
      env.gain.exponentialRampToValueAtTime(0.82 * vol, now + atk + 0.22);
      env.gain.exponentialRampToValueAtTime(1e-4, now + rel + 1.2);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(4.9, now);
      lfoGain.gain.setValueAtTime(0.18 + 0.25 * norm, now);
      lfo.connect(lfoGain);

      const o1 = ctx.createOscillator();
      o1.type = "sine";
      o1.frequency.setValueAtTime(freq, now);
      lfoGain.connect(o1.frequency);

      const o2 = ctx.createOscillator();
      o2.type = "sine";
      o2.frequency.setValueAtTime(2 * freq, now);

      const o3 = ctx.createOscillator();
      o3.type = "sine";
      o3.frequency.setValueAtTime(3 * freq, now);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(1, now);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.1, now);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.03, now);

      o1.connect(g1);
      o2.connect(g2);
      o3.connect(g3);
      g1.connect(env);
      g2.connect(env);
      g3.connect(env);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1800 + 800 * norm, now);

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(120, now);

      const peak = ctx.createBiquadFilter();
      peak.type = "peaking";
      peak.frequency.setValueAtTime(700, now);
      peak.Q.setValueAtTime(0.8, now);
      peak.gain.setValueAtTime(1.2, now);

      const delay = ctx.createDelay(1);
      delay.delayTime.setValueAtTime(0.14, now);
      const fb = ctx.createGain();
      fb.gain.setValueAtTime(0, now);
      fb.gain.linearRampToValueAtTime(0.32 + 0.12 * norm, now + 0.05);
      const dlp = ctx.createBiquadFilter();
      dlp.type = "lowpass";
      dlp.frequency.setValueAtTime(1600, now);
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(0.1 + 0.1 * norm, now);

      env.connect(hp);
      hp.connect(lp);
      lp.connect(peak);
      peak.connect(ctx.destination);
      peak.connect(delay);
      delay.connect(dlp);
      dlp.connect(fb);
      fb.connect(delay);
      dlp.connect(wet);
      wet.connect(ctx.destination);

      const analyser = getSmokeAnalyser(ctx);
      if (analyser) {
        try {
          env.connect(analyser);
        } catch {}
      }

      if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
        const len = Math.max(1, Math.floor(0.1 * ctx.sampleRate));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (2 * Math.random() - 1) * 0.04 * (1 - i / len);
        }
        noiseBuffer = buf;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const nlp = ctx.createBiquadFilter();
      nlp.type = "lowpass";
      nlp.frequency.setValueAtTime(2200, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(1e-4, now);
      nGain.gain.exponentialRampToValueAtTime(0.018 + 0.02 * norm, now + 0.03);
      nGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.14);
      noise.connect(nlp);
      nlp.connect(nGain);
      nGain.connect(env);

      o1.start(now);
      o2.start(now);
      o3.start(now);
      lfo.start(now);
      noise.start(now);
      const stopAt = now + rel + 1.2 + 0.06;
      o1.stop(stopAt);
      o2.stop(stopAt);
      o3.stop(stopAt);
      lfo.stop(stopAt);
      noise.stop(now + 0.1);
    };

    const wavePath = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      amp: number,
      phase: number,
      cycles: number
    ) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -(dy / len);
      const ny = dx / len;
      let d = `M ${x1.toFixed(3)} ${y1.toFixed(3)}`;
      for (let i = 1; i <= 26; i++) {
        const t = i / 26;
        const env = Math.sin(Math.PI * t);
        const osc = Math.sin(2 * Math.PI * (cycles * t) + phase);
        const px = x1 + dx * t + nx * osc * amp * env;
        const py = y1 + dy * t + ny * osc * amp * env;
        d += ` L ${px.toFixed(3)} ${py.toFixed(3)}`;
      }
      return d;
    };

    const getEndpoints = (el: SVGPathElement) => {
      try {
        const len = el.getTotalLength();
        if (Number.isFinite(len) && len > 0) {
          const p0 = el.getPointAtLength(0);
          const p1 = el.getPointAtLength(len);
          return { x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y };
        }
      } catch {}
      const d = (el.getAttribute("d") || "").replace(/,/g, " ").trim();
      const mh = d.match(/^M\s*([-\d.]+)\s*([-\d.]+)\s*H\s*([-\d.]+)\s*$/i);
      if (mh) return { x1: +mh[1], y1: +mh[2], x2: +mh[3], y2: +mh[2] };
      const mv = d.match(/^M\s*([-\d.]+)\s*([-\d.]+)\s*V\s*([-\d.]+)\s*$/i);
      if (mv) return { x1: +mv[1], y1: +mv[2], x2: +mv[1], y2: +mv[3] };
      const ml = d.match(
        /^M\s*([-\d.]+)\s*([-\d.]+)\s*L\s*([-\d.]+)\s*([-\d.]+)\s*$/i
      );
      if (ml) return { x1: +ml[1], y1: +ml[2], x2: +ml[3], y2: +ml[4] };
      return null;
    };

    const paths = Array.from(svg.querySelectorAll("path"));
    const items: {
      el: SVGPathElement;
      state: {
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        amp: number;
        phase: number;
        speed: number;
        cycles: number;
        note: number;
        intensity: number;
        lastPlayed: number;
      };
    }[] = [];

    for (const p of paths) {
      const attr = p.getAttribute("stroke");
      const comp = getComputedStyle(p).stroke;
      if ((!attr || attr === "none") && (!comp || comp === "none")) continue;
      const pts = getEndpoints(p);
      if (!pts) continue;

      p.style.fill = "none";
      p.style.strokeLinecap = p.getAttribute("strokeLinecap") || "round";
      p.style.vectorEffect = p.getAttribute("vector-effect") || "non-scaling-stroke";
      p.style.strokeWidth = `${strokeWidth}`;
      p.classList.add("cursor-pointer");

      const idx = items.length;
      const intensity =
        idx === 0 ? 0 : Math.pow(idx / Math.max(1, paths.length - 1), 1.25);
      const state = {
        x1: pts.x1,
        y1: pts.y1,
        x2: pts.x2,
        y2: pts.y2,
        amp: 0,
        phase: 0,
        speed: 0,
        cycles: 2.2,
        note: NOTES[idx % NOTES.length] * (idx % 2 ? 1 : 0.5),
        intensity,
        lastPlayed: 0,
      };
      p.setAttribute("d", wavePath(state.x1, state.y1, state.x2, state.y2, 0, 0, state.cycles));

      const onEnter = () => {
        const now = performance.now();
        const canPlay = now - state.lastPlayed > 100;
        state.amp = hoverAmp;
        state.speed = 18;
        gsap.killTweensOf(state);
        gsap.to(state, { amp: 0, duration: 0.9, ease: "expo.out" });
        gsap.to(state, { speed: 0, duration: 0.9, ease: "expo.out" });
        if (canPlay) {
          state.lastPlayed = now;
          playNote(state.note, state.intensity);
          pulseSmoke(0.4);
        }
      };

      const onClick = () => {
        const now = performance.now();
        const canPlay = now - state.lastPlayed > 100;
        state.amp = clickAmp;
        state.speed = 26;
        gsap.killTweensOf(state);
        gsap.to(state, { amp: 0, duration: 1.1, ease: "expo.out" });
        gsap.to(state, { speed: 0, duration: 1.1, ease: "expo.out" });
        if (canPlay) {
          state.lastPlayed = now;
          playNote(1.01 * state.note, Math.min(1, state.intensity + 0.12));
          pulseSmoke(0.9);
        }
      };

      p.addEventListener("mouseenter", onEnter);
      p.addEventListener("click", onClick);

      const hit = p.cloneNode(true) as SVGPathElement;
      hit.setAttribute("stroke", "transparent");
      hit.style.strokeWidth = `${Math.max(12, 18 * strokeWidth)}`;
      hit.setAttribute("pointer-events", "stroke");
      const syncHit = () => hit.setAttribute("d", p.getAttribute("d") || "");
      syncHit();
      new MutationObserver(syncHit).observe(p, {
        attributes: true,
        attributeFilter: ["d"],
      });
      hit.addEventListener("mouseenter", () =>
        p.dispatchEvent(new Event("mouseenter", { bubbles: true }))
      );
      hit.addEventListener("click", () =>
        p.dispatchEvent(new Event("click", { bubbles: true }))
      );
      p.parentNode?.insertBefore(hit, p.nextSibling);
      items.push({ el: p, state });
    }

    let last = 0;
    const manager = getCanvasManager();
    const entryId = manager.register((now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      for (const item of items) {
        const s = item.state;
        if (s.amp > 0.02 || s.speed > 0.02) {
          s.phase += s.speed * dt;
          item.el.setAttribute(
            "d",
            wavePath(s.x1, s.y1, s.x2, s.y2, s.amp, s.phase, s.cycles)
          );
        }
      }
    }, false);

    const io = new IntersectionObserver(
      ([entry]) => manager.setActive(entryId, entry.isIntersecting),
      { root: null, threshold: 0, rootMargin: "80px 0px" }
    );
    if (wrapRef.current) io.observe(wrapRef.current);

    return () => {
      manager.unregister(entryId);
      io.disconnect();
      container.innerHTML = "";
    };
  }, [strokeWidth, hoverAmp, clickAmp, soundEnabled, pulseSmoke, setAudioContext, getSmokeAnalyser]);

  return (
    <div
      ref={wrapRef}
      className={`relative z-2 flex w-full min-w-0 flex-col items-stretch justify-end overflow-x-clip pb-4 ${className}`}
    >
      <div className="flex w-full min-w-0 flex-col justify-end mix-blend-difference">
        <div
          className="w-[101%] max-w-none -ml-[0.5%] min-w-0 [&_svg]:max-h-none"
          ref={svgContainerRef}
        />
      </div>
    </div>
  );
}

function IstClock() {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const update = () => {
      setTime(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Dubai",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
          .format(new Date())
          .replace(/\u202f/g, " ")
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="title text-light-font/50 inline-block ml-auto">
      GST → {time}
    </span>
  );
}

export function Footer() {
  const ready = useTransitionReady();
  const pathname = usePathname();
  if (pathname === "/trionn-story") return null;

  return (
    <FooterAtmosphereProvider>
      {ready && (
        <footer
          id="site-footer"
          className="site-footer relative z-2 flex min-h-dvh flex-col overflow-hidden bg-[#040508] text-light-font"
        >
          <FooterFog />
          <div className="relative z-20 flex w-full min-h-0 flex-1">
            <div className="tr__container flex w-full flex-col pt-25 pb-6 md:pb-20 md:pt-37.5">
              <div className="grid w-full grid-cols-12 gap-10 md:gap-x-12 lg:gap-y-0 lg:mb-20">
                <div className="flex flex-col justify-between gap-6 col-span-12 md:col-span-6 lg:col-span-7 xl:col-span-8">
                  <div>
                    <BlurTextReveal
                      as="span"
                      html="WaltX Limited · UAE Leisure."
                      animationType="words"
                      stagger={0.05}
                      className="title mb-4 text-light-font block"
                    />
                    <h2 className="big max-w-200 text-light-font -ml-1 md:-ml-1.5">
                      Discover UAE <br />
                      leisure platforms.
                    </h2>
                  </div>
                </div>
                <div className="flex flex-col w-full justify-between col-span-12 md:col-span-6 lg:col-span-5 xl:col-span-4">
                  <div className="mb-8 w-full hidden md:flex md:items-end ml-auto text-right">
                    <IstClock />
                  </div>
                  <div className="flex gap-6 flex-wrap">
                    <ContactCTA
                      text="Contact WaltX"
                      customClass="min-w-63"
                      styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                    />
                    <WordShiftButton
                      text="Email Operations"
                      href={bookACallUrl}
                      customClass="min-w-63"
                      styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid w-full grid-cols-12 gap-10 lg:gap-x-12 lg:gap-y-0 my-auto">
                <div className="flex flex-col justify-between gap-6 col-span-12 md:col-span-6 lg:col-span-7 xl:col-span-8 order-2 md:order-1">
                  <span className="title block text-light-font/50">
                    © {new Date().getFullYear()} WaltX Limited · Licence No. MC 14979
                  </span>
                  <BlurTextReveal
                    as="span"
                    html='sound on&nbsp;<img src="/images/footer-sound.svg" alt="blast" class="w-6 h-6 mx-0.5 inline-block middle"/>&nbsp;Hover the lines.'
                    animationType="words"
                    stagger={0.05}
                    className="title footer-sound-icon hidden md:block"
                  />
                </div>

                <div className="flex flex-col w-full justify-between col-span-12 md:col-span-6 lg:col-span-5 xl:col-span-4 order-1 md:order-2">
                  <div className="flex columns-1 sm:columns-2 flex-wrap justify-between gap-10">
                    <div className="flex flex-col">
                      <span className="mb-6 text-light-font/50 title block">
                        Business enquiry
                      </span>
                      {enquiry.map((item, idx) => {
                        const lbl = item.label.trim();
                        return (
                          <p key={idx} className="flex gap-2 mb-2 last:mb-0">
                            <span className="shrink-0 uppercase text-light-font/50">
                              {lbl.endsWith(".") ? lbl : `${lbl}.`}
                            </span>
                            <Link
                              className="relative z-3 block text-light-font"
                              href={item.url}
                            >
                              <HoverBlur>{item.title}</HoverBlur>
                            </Link>
                          </p>
                        );
                      })}
                    </div>

                    <div className="flex flex-col w-full sm:max-w-52">
                      <span className="mb-6 text-light-font/50 title block">
                        Platforms
                      </span>
                      <div className="flex columns-2 flex-wrap justify-between gap-x-4 gap-y-2">
                        {social.map((item, idx) => (
                          <p key={idx} className="w-full max-w-[calc(50%-1rem)]">
                            <Link
                              className="relative z-3 block text-light-font"
                              href={item.url}
                              target="_blank"
                            >
                              <HoverBlur>{item.title}</HoverBlur>
                            </Link>
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <FooterHarp className="w-full" />
        </footer>
      )}
    </FooterAtmosphereProvider>
  );
}

export default Footer;
