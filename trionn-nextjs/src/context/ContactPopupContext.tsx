"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";

interface ContactPopupContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  isSuppressed: boolean;
}

const ContactPopupContext = createContext<ContactPopupContextValue>({
  isOpen: false,
  open: () => {},
  close: () => {},
  toggle: () => {},
  isSuppressed: false,
});

export function ContactPopupProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const isSuppressed = usePathname() === "/contact";

  const open = useCallback(() => {
    if (isSuppressed) {
      window.dispatchEvent(
        new CustomEvent("trionn-scroll-to", {
          detail: { target: "#contact-forms-section" },
        })
      );
    } else {
      setIsOpen(true);
    }
  }, [isSuppressed]);

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => {
    setIsOpen((prev) => !(prev && !isSuppressed) && !isSuppressed);
  }, [isSuppressed]);

  const effectiveOpen = isOpen && !isSuppressed;

  const value = useMemo(
    () => ({ isOpen: effectiveOpen, open, close, toggle, isSuppressed }),
    [effectiveOpen, open, close, toggle, isSuppressed]
  );

  return (
    <ContactPopupContext.Provider value={value}>
      {children}
    </ContactPopupContext.Provider>
  );
}

export function useContactPopup() {
  return useContext(ContactPopupContext);
}
