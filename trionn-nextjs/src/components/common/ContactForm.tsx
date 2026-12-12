"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import WordShiftButton from "./WordShiftButton";
import { useSiteSound } from "@/context/SiteSoundContext";
import { speakRobotic } from "@/lib/roboticSpeech";
import { budgetOptions, serviceOptions } from "@/data/siteData";

interface FormState {
  name: string;
  email: string;
  company: string;
  service: string;
  message: string;
  budget: string;
}

const INITIAL_FORM: FormState = {
  name: "",
  email: "",
  company: "",
  service: "",
  message: "",
  budget: "",
};

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const THEMES = {
  dark: {
    text: "text-light-font",
    muted: "text-light-font/60",
    border: "border-cream-line/20",
    borderFilled: "border-light-font",
    borderFocus: "focus:border-light-font",
    placeholder: "placeholder:text-light-font/60",
    labelBg: "bg-[#040508]",
    labelText: "text-light-font",
    optionHover: "hover:bg-light-font hover:text-black",
    optionActive: "bg-light-font/20",
    panel: "bg-[#040508] border-light-font/20 text-light-font",
    buttonColor: "#D8D8D8",
    error: "text-[#ff6b50]",
    errorBorder: "border-[#ff4b2f]!",
  },
  light: {
    text: "text-dark-font",
    muted: "text-dark-font/60",
    border: "border-grey-line/15",
    borderFilled: "border-dark-font",
    borderFocus: "focus:border-dark-font",
    placeholder: "placeholder:text-dark-font/60",
    labelBg: "bg-white",
    labelText: "text-dark-font",
    optionHover: "hover:bg-dark-font hover:text-white",
    optionActive: "bg-dark-font/8",
    panel: "bg-white border-dark-font/15 text-dark-font",
    buttonColor: "#272727",
    error: "text-[#d9432b]",
    errorBorder: "border-[#d9432b]!",
  },
};

type Theme = typeof THEMES.dark;

function FieldWrapper({
  theme,
  label,
  error,
  errorMsg,
  shake,
  children,
  className = "",
}: {
  theme: Theme;
  label: string;
  error?: boolean;
  errorMsg?: string;
  shake?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative selection:bg-black! ${shake ? "shake" : ""} ${className}`}>
      <div className="min-h-0 m-0 block">
        <label
          className={`absolute top-0 left-3.5 z-10 inline-flex items-center h-5.5 px-2 ${theme.labelBg} text-[0.563rem] rounded-xs uppercase leading-none ${theme.labelText} pointer-events-none transition-all duration-250 ease-in-out ${
            label
              ? "opacity-100 visible -translate-y-2.75"
              : "opacity-0 invisible translate-y-2"
          }`}
        >
          {label}
        </label>
        <div
          className={`absolute top-0 right-3.5 z-20 inline-flex items-center h-5.5 px-2 ${theme.labelBg} text-[0.563rem] rounded-xs uppercase leading-none ${theme.error} whitespace-nowrap pointer-events-none transition-all duration-250 ease-in-out ${
            error
              ? "opacity-100 visible -translate-y-2.75"
              : "opacity-0 invisible translate-y-2"
          }`}
        >
          {errorMsg}
        </div>
      </div>
      {children}
    </div>
  );
}

function borderClass(theme: Theme, error?: boolean, filled?: boolean) {
  if (error) return theme.errorBorder;
  return filled ? theme.borderFilled : theme.border;
}

function TextInput({
  theme,
  label,
  placeholder,
  value,
  onChange,
  error,
  errorMsg,
  shake,
  type = "text",
  className,
  fieldClass,
}: {
  theme: Theme;
  label: string;
  placeholder: string;
  value: string;
  onChange: (val: string) => void;
  error?: boolean;
  errorMsg?: string;
  shake?: boolean;
  type?: string;
  className?: string;
  fieldClass: string;
}) {
  return (
    <FieldWrapper
      theme={theme}
      label={value ? label : ""}
      error={error}
      errorMsg={errorMsg}
      shake={shake}
      className={className}
    >
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className={`w-full bg-transparent border rounded-lg small ${theme.text} ${theme.placeholder} ${borderClass(
          theme,
          error,
          value.length > 0
        )} ${theme.borderFocus} outline-none transition-all duration-300 ${fieldClass}`}
      />
    </FieldWrapper>
  );
}

function TextAreaInput({
  theme,
  value,
  onChange,
  error,
  errorMsg,
  shake,
  className,
  fieldClass,
}: {
  theme: Theme;
  value: string;
  onChange: (val: string) => void;
  error?: boolean;
  errorMsg?: string;
  shake?: boolean;
  className?: string;
  fieldClass: string;
}) {
  return (
    <FieldWrapper
      theme={theme}
      label={value ? "Project Brief *" : ""}
      error={error}
      errorMsg={errorMsg}
      shake={shake}
      className={className}
    >
      <textarea
        value={value}
        maxLength={800}
        rows={4}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Share a little about your goals, timeline, and requirements..."
        aria-label="Project brief"
        className={`w-full resize-none bg-transparent border rounded-lg small ${theme.text} ${theme.placeholder} ${borderClass(
          theme,
          error,
          value.length > 0
        )} ${theme.borderFocus} outline-none transition-all duration-300 ${fieldClass}`}
      />
      {value.length > 0 && (
        <div className={`flex justify-end mt-2 text-xs absolute bottom-2 right-2 z-2 ${theme.muted}`}>
          {value.length}/800
        </div>
      )}
    </FieldWrapper>
  );
}

function SelectInput({
  theme,
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
  errorMsg,
  shake,
  className,
  fieldClass,
}: {
  theme: Theme;
  label: string;
  placeholder: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  error?: boolean;
  errorMsg?: string;
  shake?: boolean;
  className?: string;
  fieldClass: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className ?? ""}`}>
      <FieldWrapper
        theme={theme}
        label={value ? label : ""}
        error={error}
        errorMsg={errorMsg}
        shake={shake}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={label}
          className={`w-full bg-transparent border rounded-lg small cursor-pointer flex items-center justify-between gap-4 text-left z-3 ${theme.text} ${borderClass(
            theme,
            error,
            value.length > 0
          )} ${open ? theme.borderFilled : ""} ${fieldClass} outline-none transition-all duration-300`}
        >
          <span className={`truncate ${value ? theme.text : theme.muted}`}>
            {value || placeholder}
          </span>
          <span
            className={`shrink-0 transition-transform duration-300 ${
              open ? "rotate-180" : "rotate-0"
            }`}
          >
            <svg
              width="9"
              height="10"
              viewBox="0 0 9 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-2.5 h-2.5"
            >
              <path
                d="M0 5.47422L2.1 5.47422L4.9 8.33022L3.752 8.33022L6.552 5.47422H8.652L4.816 9.32422L3.836 9.32422L0 5.47422ZM3.542 0.000218391H5.11V8.61022L3.542 8.61022L3.542 0.000218391Z"
                fill="currentColor"
              />
            </svg>
          </span>
        </button>
      </FieldWrapper>
      <div
        role="listbox"
        data-lenis-prevent="true"
        className={`absolute left-0 right-0 top-[calc(100%+0.25rem)] z-30 max-h-60 overflow-y-auto overscroll-contain border rounded-sm py-1 origin-top transition-all duration-300 ease-in-out ${theme.panel} ${
          open
            ? "visible opacity-100 translate-y-0"
            : "invisible opacity-0 -translate-y-2 pointer-events-none"
        }`}
      >
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            role="option"
            aria-selected={value === opt}
            onClick={() => {
              onChange(opt);
              setOpen(false);
            }}
            className={`block w-full text-left px-4 py-3 cursor-pointer transition-colors duration-200 ${theme.optionHover} ${
              value === opt ? theme.optionActive : ""
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function SuccessState({
  theme,
  variant,
  compact,
}: {
  theme: Theme;
  variant: "dark" | "light";
  compact: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".success-circle", { opacity: 0, scale: 0 });
      gsap.set(".success-check", { opacity: 0, scale: 0 });
      gsap.set(".success-particle", { opacity: 0, scale: 0, x: 0, y: 0 });
      gsap.set(".success-text", { opacity: 0, y: 24 });

      const tl = gsap.timeline();
      tl.to(".success-circle", {
        opacity: 1,
        scale: 1,
        duration: 0.75,
        ease: "back.out(1.8)",
      }).to(
        ".success-check",
        { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" },
        "-=0.22"
      );

      const particles = gsap.utils.toArray<HTMLElement>(".success-particle");
      particles.forEach((p, idx) => {
        const angle = ((2 * Math.PI) / particles.length) * idx;
        const dist = 116 + 28 * Math.random();
        tl.to(
          p,
          {
            opacity: 1,
            scale: 1,
            x: Math.cos(angle) * dist,
            y: Math.sin(angle) * dist,
            duration: 0.42,
            ease: "power3.out",
          },
          "-=0.42"
        ).to(
          p,
          { opacity: 0, scale: 0, duration: 0.36, ease: "power2.out" },
          "-=0.15"
        );
      });

      tl.to(
        ".success-text",
        { opacity: 1, y: 0, stagger: 0.2, duration: 0.62, ease: "power3.out" },
        "-=0.22"
      );
    }, ref);
    return () => ctx.revert();
  }, []);

  const isDark = variant === "dark";
  const ringBorder = isDark ? "border-light-font" : "border-[#111214]";

  return (
    <div
      ref={ref}
      className={`flex flex-col items-center text-center ${compact ? "py-10" : "py-20"}`}
    >
      <div
        className={`success-circle relative opacity-0 scale-0 ${
          compact ? "w-20 h-20" : "w-32 h-32"
        } border ${ringBorder} rounded-full flex items-center justify-center ${
          compact ? "mb-6" : "mb-10"
        }`}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`success-particle absolute left-1/2 top-1/2 w-1 h-1 ${
              isDark ? "bg-white" : "bg-[#111214]"
            } rounded-full opacity-0 pointer-events-none`}
          />
        ))}
        <div
          className={`success-check opacity-0 scale-0 ${
            compact
              ? "w-8 h-4 border-l-2 border-b-2"
              : "w-12 h-6 border-l-4 border-b-4"
          } ${ringBorder} -rotate-45! -mt-1`}
        />
      </div>
      <p className={`success-text opacity-0 translate-y-6 mb-3 ${compact ? "h4" : "h3"} ${theme.text}`}>
        The conversation begins.
      </p>
      <p className={`success-text opacity-0 translate-y-6 small ${theme.muted}`}>
        Thank you for reaching out. <br />
        We&apos;ll review your inquiry and connect with you soon.
      </p>
    </div>
  );
}

export function ContactForm({
  variant = "dark",
  layout = "grid",
  onSubmitted,
  className = "",
}: {
  variant?: "dark" | "light";
  layout?: "grid" | "stack";
  onSubmitted?: () => void;
  className?: string;
  showReplyNote?: boolean;
}) {
  const theme = THEMES[variant];
  const isGrid = layout === "grid";
  const { soundEnabled } = useSiteSound();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [shake, setShake] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const updateField = (key: keyof FormState, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: false } : prev));
  };

  useEffect(() => {
    if (!submitted) return;
    const t = setTimeout(() => {
      setForm(INITIAL_FORM);
      setErrors({});
      setSubmitted(false);
    }, 8000);
    return () => clearTimeout(t);
  }, [submitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submitted) return;

    const nextErrors: Partial<Record<keyof FormState, boolean>> = {};
    if (form.name.trim().length < 2) nextErrors.name = true;
    if (!EMAIL_RE.test(form.email.trim())) nextErrors.email = true;
    if (!form.service) nextErrors.service = true;
    if (form.message.trim().length < 20) nextErrors.message = true;
    if (!form.budget) nextErrors.budget = true;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setShake(nextErrors);
      setTimeout(() => setShake({}), 500);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(json?.error || "Failed to send your message. Please try again.");
        return;
      }
      setSubmitted(true);
      speakRobotic("submitted", soundEnabled);
      onSubmitted?.();
    } catch {
      setSubmitError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return <SuccessState theme={theme} variant={variant} compact={!isGrid} />;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={className}>
      <div
        className={
          isGrid
            ? "grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6"
            : "flex flex-col gap-3"
        }
      >
        <TextInput
          theme={theme}
          label="Full Name *"
          placeholder="Full Name"
          value={form.name}
          onChange={(v) => updateField("name", v)}
          error={errors.name}
          errorMsg="Enter your name"
          shake={shake.name}
          fieldClass={isGrid ? "p-4" : "px-4 py-3"}
        />
        <TextInput
          theme={theme}
          type="email"
          label="Email Address *"
          placeholder="Email address"
          value={form.email}
          onChange={(v) => updateField("email", v)}
          error={errors.email}
          errorMsg="Enter a valid email"
          shake={shake.email}
          fieldClass={isGrid ? "p-4" : "px-4 py-3"}
        />
        <TextInput
          theme={theme}
          label="Company / Website"
          placeholder="Company / Website name"
          value={form.company}
          onChange={(v) => updateField("company", v)}
          fieldClass={isGrid ? "p-4" : "px-4 py-3"}
        />
        <SelectInput
          theme={theme}
          label="Area of Interest *"
          placeholder="Select an option"
          options={serviceOptions}
          value={form.service}
          onChange={(v) => updateField("service", v)}
          error={errors.service}
          errorMsg="Select an option"
          shake={shake.service}
          fieldClass={isGrid ? "p-4" : "px-4 py-3"}
        />
        <TextAreaInput
          theme={theme}
          value={form.message}
          onChange={(v) => updateField("message", v)}
          error={errors.message}
          errorMsg="Minimum 20 characters"
          shake={shake.message}
          className={isGrid ? "md:col-span-2 relative" : ""}
          fieldClass={isGrid ? "p-4" : "px-4 py-3"}
        />
        <SelectInput
          theme={theme}
          label="Platform *"
          placeholder="Select platform focus"
          options={budgetOptions}
          value={form.budget}
          onChange={(v) => updateField("budget", v)}
          error={errors.budget}
          errorMsg="Select a platform"
          shake={shake.budget}
          fieldClass={isGrid ? "p-4" : "px-4 py-3"}
        />
        <div
          className={`w-full ${
            isGrid ? "max-w-63 ml-auto mt-4 md:mt-auto" : "mt-2"
          } ${submitting ? "opacity-60 pointer-events-none" : ""}`}
        >
          <WordShiftButton
            text={submitting ? "Sending..." : "Send Inquiry"}
            type="submit"
            customClass="w-full"
            styleVars={{ buttonWrapperColor: theme.buttonColor }}
          />
        </div>
      </div>
      {submitError && (
        <p className={`${theme.error} small mt-4 text-center`}>{submitError}</p>
      )}
    </form>
  );
}

export default ContactForm;
