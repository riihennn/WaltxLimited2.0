"use client";

import React, { forwardRef, useCallback } from "react";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "@/context/TransitionContext";

export interface TransitionLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">,
    LinkProps {
  transitionLabel?: string;
  children: React.ReactNode;
}

export const TransitionLink = forwardRef<HTMLAnchorElement, TransitionLinkProps>(
  ({ transitionLabel = "", href, children, onClick, target, ...rest }, ref) => {
    const router = useRouter();
    const pathname = usePathname();
    const { phase, setPhase, setTransitionLabel, beltsClosed } =
      useTransition();

    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || target === "_blank") return;

        const targetPath =
          typeof href === "string" ? href : href.pathname ?? "/";
        if (
          targetPath.startsWith("#") ||
          targetPath.startsWith("http") ||
          targetPath.startsWith("mailto:") ||
          targetPath.startsWith("tel:") ||
          targetPath === ""
        ) {
          return;
        }

        if (targetPath === pathname || phase !== "idle") {
          e.preventDefault();
          return;
        }

        e.preventDefault();
        const label =
          transitionLabel ||
          targetPath.replace(/^\//, "").replace(/-/g, " ") ||
          "Home";
        setTransitionLabel(label);
        setPhase("sweep-in");
        beltsClosed().then(() => {
          window.scrollTo(0, 0);
          router.push(targetPath, { scroll: false });
        });
      },
      [
        href,
        pathname,
        phase,
        setPhase,
        setTransitionLabel,
        beltsClosed,
        router,
        transitionLabel,
        onClick,
        target,
      ]
    );

    return (
      <Link ref={ref} href={href} target={target} onClick={handleClick} {...rest}>
        {children}
      </Link>
    );
  }
);

TransitionLink.displayName = "TransitionLink";
export default TransitionLink;
