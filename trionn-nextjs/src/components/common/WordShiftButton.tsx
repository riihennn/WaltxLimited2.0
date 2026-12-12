"use client";

import React, { useEffect, useMemo, useRef } from "react";
import TransitionLink from "./TransitionLink";

export interface WordShiftStyleVars {
  buttonWrapperColor?: string;
  step?: string;
  baseDur?: string;
  durStep?: string;
  insetMin?: string;
  arrowGap?: string;
  run?: string;
  outTime?: string;
  inTime?: string;
  reentryFactor?: number | string;
  ulOutTime?: string;
  ulInTime?: string;
  padX?: string;
  arrowSize?: string;
}

export interface WordShiftButtonProps {
  text: string;
  href?: string;
  customClass?: string;
  styleVars?: WordShiftStyleVars;
  label?: string;
  type?: "submit" | "button";
  target?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  ariaLabel?: string;
}

export function WordShiftButton({
  text,
  href = "#",
  customClass = "",
  styleVars,
  label,
  type,
  target,
  onClick,
  ariaLabel,
}: WordShiftButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const timersRef = useRef(
    new WeakMap<HTMLElement, { inTimer?: number; outTimer?: number }>()
  );

  const chars = useMemo(
    () =>
      [...text].map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          className="text inline-block select-none will-change-transform"
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      )),
    [text]
  );

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const trigger = triggerRef.current;
    if (!wrapper || !trigger) return;

    const getVar = (el: HTMLElement, name: string, fallback = "0") =>
      getComputedStyle(el).getPropertyValue(name).trim() || fallback;

    const getMs = (el: HTMLElement, name: string, fallback = 0) => {
      const val = getVar(el, name, "");
      if (!val) return fallback;
      if (val.endsWith("ms")) return parseInt(val, 10);
      if (val.endsWith("s")) return Math.round(1000 * parseFloat(val));
      const num = parseInt(val, 10);
      return Number.isFinite(num) ? num : fallback;
    };

    const cancelAnims = (el: HTMLElement | null) => {
      if (!el) return;
      el.getAnimations().forEach((a) => {
        try {
          a.commitStyles();
        } catch {}
        a.cancel();
      });
    };

    const animArrow = (
      el: HTMLElement | null,
      toX: string,
      toOpacity: number,
      duration: number,
      delay = 0
    ) => {
      if (!el) return;
      el.getAnimations().forEach((a) => a.cancel());
      const tf = getComputedStyle(el).transform;
      const startX = tf && tf !== "none" ? new DOMMatrixReadOnly(tf).m41 : 0;
      const startOp = parseFloat(getComputedStyle(el).opacity) || 0;
      const anim = el.animate(
        [
          { transform: `translateX(${startX}px)`, opacity: startOp },
          { transform: `translateX(${toX})`, opacity: toOpacity },
        ],
        { duration, delay, easing: "ease", fill: "forwards" }
      );
      anim.onfinish = () => {
        el.style.transform = `translateX(${toX})`;
        el.style.opacity = String(toOpacity);
      };
    };

    const animUnderline = (
      el: HTMLElement | null,
      originX: string,
      toScaleX: number,
      duration: number,
      delay = 0
    ) => {
      if (!el) return;
      el.style.transformOrigin = `${originX} center`;
      cancelAnims(el);
      const tf = getComputedStyle(el).transform;
      let startScale = 1;
      if (tf && tf !== "none") {
        const m = new DOMMatrixReadOnly(tf);
        startScale = Math.hypot(m.m11, m.m12);
      }
      const anim = el.animate(
        [
          { transform: `scaleX(${startScale})` },
          { transform: `scaleX(${toScaleX})` },
        ],
        { duration, delay, easing: "ease", fill: "forwards" }
      );
      anim.onfinish = () => {
        el.style.transform = `scaleX(${toScaleX})`;
      };
    };

    const computeMove = (root: HTMLElement, dir: "in" | "out") => {
      const spans = root.querySelectorAll<HTMLElement>(".text");
      const count = spans.length;
      const step = parseInt(getVar(root, "--step", "50"), 10) || 50;
      const baseDur = parseInt(getVar(root, "--base-dur", "600"), 10) || 600;
      const durStep = parseInt(getVar(root, "--dur-step", "50"), 10) || 50;

      const btn = root.querySelector<HTMLElement>(".btn");
      const word = root.querySelector<HTMLElement>(".word");
      let move = 0;
      if (btn && word) {
        const btnRect = btn.getBoundingClientRect();
        const wordRect = word.getBoundingClientRect();
        const padR = parseFloat(getComputedStyle(btn).paddingRight) || 0;
        let targetRight = 0;
        if (dir === "in") {
          targetRight = btnRect.right - padR + 1;
        } else {
          const arrow = root.querySelector<HTMLElement>(".arrow-right");
          const arrowW = arrow ? arrow.getBoundingClientRect().width : 0;
          const gap = parseFloat(getVar(root, "--arrow-gap", "10")) || 10;
          const insetMin = Math.max(
            parseFloat(getVar(root, "--inset-min", "8")) || 8,
            0.5 * padR
          );
          targetRight = btnRect.right - insetMin - arrowW - gap;
        }
        move = Math.max(0, targetRight - wordRect.right);
      }

      spans.forEach((span, idx) => {
        const order = dir === "in" ? count - idx - 1 : idx;
        span.style.setProperty("--group-move", `${move}px`);
        span.style.setProperty("--delay", `${order * step}ms`);
        span.style.setProperty("--dur", `${baseDur + order * durStep}ms`);
      });

      const factor =
        parseFloat(getVar(root, "--reentry-factor", "0.75")) || 0.75;
      return Math.max(
        120,
        Math.round(((count - 1) * step + (baseDur + (count - 1) * durStep)) * factor)
      );
    };

    const clearTimers = (el: HTMLElement) => {
      const entry = timersRef.current.get(el);
      if (entry?.inTimer) clearTimeout(entry.inTimer);
      if (entry?.outTimer) clearTimeout(entry.outTimer);
      timersRef.current.set(el, {});
    };

    const rafId = requestAnimationFrame(() => {
      computeMove(wrapper, "out");
      const ar = wrapper.querySelector<HTMLElement>(".arrow-right .arrow-sprite");
      const al = wrapper.querySelector<HTMLElement>(".arrow-left .arrow-sprite");
      ar?.getAnimations().forEach((a) => a.cancel());
      al?.getAnimations().forEach((a) => a.cancel());
      if (ar) {
        ar.style.opacity = "1";
        ar.style.transform = "translateX(0)";
      }
      if (al) {
        al.style.opacity = "0";
        al.style.transform = "translateX(-120%)";
      }
      clearTimers(wrapper);
      const ur = wrapper.querySelector<HTMLElement>(".u-right");
      const ul = wrapper.querySelector<HTMLElement>(".u-left");
      cancelAnims(ur);
      cancelAnims(ul);
      if (ur) {
        ur.style.transformOrigin = "right center";
        ur.style.transform = "scaleX(1)";
      }
      if (ul) {
        ul.style.transformOrigin = "left center";
        ul.style.transform = "scaleX(0)";
      }
    });

    const onIn = () => {
      const delay = computeMove(wrapper, "in");
      void wrapper.offsetWidth;
      wrapper.classList.add("is-hovered");
      const run = getVar(wrapper, "--run", "28px");
      animArrow(
        wrapper.querySelector(".arrow-right .arrow-sprite"),
        run,
        0,
        getMs(wrapper, "--out-time", 260),
        0
      );
      animArrow(
        wrapper.querySelector(".arrow-left .arrow-sprite"),
        "0px",
        1,
        getMs(wrapper, "--in-time", 420),
        delay
      );
      clearTimers(wrapper);
      const ur = wrapper.querySelector<HTMLElement>(".u-right");
      const ul = wrapper.querySelector<HTMLElement>(".u-left");
      animUnderline(ur, "right", 0, getMs(wrapper, "--ul-out-time", 1900), 0);
      const inTimer = window.setTimeout(() => {
        animUnderline(ul, "left", 1, getMs(wrapper, "--ul-in-time", 900), 0);
      }, delay);
      timersRef.current.set(wrapper, { inTimer });
    };

    const onOut = () => {
      const delay = computeMove(wrapper, "out");
      void wrapper.offsetWidth;
      wrapper.classList.remove("is-hovered");
      const run = getVar(wrapper, "--run", "28px");
      animArrow(
        wrapper.querySelector(".arrow-left .arrow-sprite"),
        `calc(-1 * ${run})`,
        0,
        getMs(wrapper, "--out-time", 260),
        0
      );
      animArrow(
        wrapper.querySelector(".arrow-right .arrow-sprite"),
        "0px",
        1,
        getMs(wrapper, "--in-time", 420),
        delay
      );
      clearTimers(wrapper);
      const ur = wrapper.querySelector<HTMLElement>(".u-right");
      const ul = wrapper.querySelector<HTMLElement>(".u-left");
      animUnderline(ul, "left", 0, getMs(wrapper, "--ul-out-time", 1900), 0);
      const outTimer = window.setTimeout(() => {
        animUnderline(ur, "right", 1, getMs(wrapper, "--ul-in-time", 900), 0);
      }, delay);
      timersRef.current.set(wrapper, { outTimer });
    };

    const debounce = (fn: () => void, ms: number) => {
      let id: number;
      return () => {
        clearTimeout(id);
        id = window.setTimeout(fn, ms);
      };
    };

    const debIn = debounce(onIn, 20);
    const debOut = debounce(onOut, 20);
    trigger.addEventListener("mouseenter", debIn);
    trigger.addEventListener("mouseleave", debOut);

    const onDocLeave = () => {
      if (wrapper.classList.contains("is-hovered")) debOut();
    };
    document.addEventListener("mouseleave", onDocLeave);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimers(wrapper);
      trigger.removeEventListener("mouseenter", debIn);
      trigger.removeEventListener("mouseleave", debOut);
      document.removeEventListener("mouseleave", onDocLeave);
    };
  }, [text]);

  const styleObj = {
    "--button_wrapper-color": styleVars?.buttonWrapperColor ?? "#D8D8D8",
    "--step": styleVars?.step ?? "30ms",
    "--base-dur": styleVars?.baseDur ?? "300ms",
    "--dur-step": styleVars?.durStep ?? "30ms",
    "--inset-min": styleVars?.insetMin ?? "8px",
    "--arrow-gap": styleVars?.arrowGap ?? "10px",
    "--run": styleVars?.run ?? "28px",
    "--out-time": styleVars?.outTime ?? "200ms",
    "--in-time": styleVars?.inTime ?? "320ms",
    "--reentry-factor": String(styleVars?.reentryFactor ?? 0.5),
    "--ul-out-time": styleVars?.ulOutTime ?? "1000ms",
    "--ul-in-time": styleVars?.ulInTime ?? "500ms",
    "--pad-x": styleVars?.padX ?? "0px",
    "--arrow-size": styleVars?.arrowSize ?? "2.5rem",
  } as React.CSSProperties;

  const arrowSvg = (
    <svg
      width="10"
      height="9"
      viewBox="0 0 10 9"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-2.5 h-2.5"
    >
      <path
        d="M5.47372 8.652V6.552L8.32972 3.752V4.9L5.47372 2.1V-3.09944e-06L9.32372 3.836V4.816L5.47372 8.652ZM-0.000281237 5.11V3.542H8.60972V5.11H-0.000281237Z"
        style={{ fill: "var(--button_wrapper-color)" }}
      />
    </svg>
  );

  const innerContent = (
    <>
      <span className="underline pointer-events-none absolute inset-x-0 bottom-0 h-[0.063rem] min-h-px">
        <span
          className="u-right absolute inset-x-0 bottom-0 h-[0.063rem] min-h-px will-change-transform"
          style={{ backgroundColor: "var(--button_wrapper-color)" }}
        />
        <span
          className="u-left absolute inset-x-0 bottom-0 h-[0.063rem] min-h-px will-change-transform origin-left"
          style={{ backgroundColor: "var(--button_wrapper-color)" }}
        />
      </span>
      <span
        className="word relative inline-flex will-change-transform pr-px"
        style={{ color: "var(--button_wrapper-color)" }}
      >
        {chars}
      </span>
      <span
        className="arrow arrow-right pointer-events-none absolute right-[calc(var(--pad-x)*1.2)] top-1/2 -translate-y-1/2 inline-flex items-center justify-center"
        style={{ width: "var(--arrow-size)", height: "var(--arrow-size)" }}
        aria-hidden="true"
      >
        <span className="arrow-sprite h-full w-full opacity-0 will-change-[transform,opacity] flex items-center justify-end">
          {arrowSvg}
        </span>
      </span>
      <span
        className="arrow arrow-left pointer-events-none absolute left-[calc(var(--pad-x)*1.2)] top-1/2 -translate-y-1/2 inline-flex items-center justify-center"
        style={{ width: "var(--arrow-size)", height: "var(--arrow-size)" }}
        aria-hidden="true"
      >
        <span className="arrow-sprite h-full w-full opacity-0 will-change-[transform,opacity] flex items-center">
          {arrowSvg}
        </span>
      </span>
    </>
  );

  const isButton = type === "submit" || type === "button" || Boolean(onClick);

  return (
    <div
      ref={wrapperRef}
      style={styleObj}
      className={`button_wrapper relative w-50 uppercase transition-opacity duration-300 hover:opacity-95 ${customClass}`}
    >
      {isButton ? (
        <button
          ref={triggerRef}
          type={type === "submit" ? "submit" : "button"}
          onClick={onClick}
          aria-label={ariaLabel}
          className="btn button-text relative flex w-full min-h-10 cursor-pointer items-center overflow-hidden no-underline uppercase px-[calc(var(--pad-x)*1.2)]"
          draggable={false}
        >
          {innerContent}
        </button>
      ) : (
        <TransitionLink
          ref={triggerRef}
          href={href}
          target={target}
          transitionLabel={label}
          className="btn button-text relative flex w-full min-h-10 cursor-pointer items-center overflow-hidden no-underline px-[calc(var(--pad-x)*1.2)]"
          draggable={false}
        >
          {innerContent}
        </TransitionLink>
      )}
    </div>
  );
}

export default WordShiftButton;
