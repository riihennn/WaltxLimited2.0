"use client";

import React from "react";
import WordShiftButton, { type WordShiftStyleVars } from "./WordShiftButton";
import { useContactPopup } from "@/context/ContactPopupContext";

export function ContactCTA({
  text,
  customClass,
  styleVars,
}: {
  text: string;
  customClass?: string;
  styleVars?: WordShiftStyleVars;
}) {
  const { open } = useContactPopup();
  return (
    <WordShiftButton
      text={text}
      customClass={customClass}
      styleVars={styleVars}
      onClick={open}
      ariaLabel={`${text} — open the inquiry form`}
    />
  );
}

export default ContactCTA;
