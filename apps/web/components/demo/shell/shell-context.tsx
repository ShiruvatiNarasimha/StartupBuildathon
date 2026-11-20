"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type ShellState = {
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
};

const ShellContext = createContext<ShellState | null>(null);

/** UI state of the app frame: the command palette and the mobile navigation sheet. */
export function ShellProvider({ children }: { children: ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const value = useMemo(() => ({ paletteOpen, setPaletteOpen, navOpen, setNavOpen }), [paletteOpen, navOpen]);
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell() {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used inside <ShellProvider>");
  return value;
}
