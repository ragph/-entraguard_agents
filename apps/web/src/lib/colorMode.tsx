import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ColorMode = "light" | "dark";

interface ColorModeContextValue {
  mode: ColorMode;
  toggle: () => void;
  setMode: (m: ColorMode) => void;
}

const ColorModeContext = createContext<ColorModeContextValue | null>(null);
export const COLOR_MODE_KEY = "acp.mode";

function resolveInitial(): ColorMode {
  const saved = localStorage.getItem(COLOR_MODE_KEY) as ColorMode | null;
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function apply(mode: ColorMode) {
  document.documentElement.classList.toggle("dark", mode === "dark");
}

export function ColorModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ColorMode>(resolveInitial);

  useEffect(() => {
    apply(mode);
  }, [mode]);

  const setMode = (m: ColorMode) => {
    setModeState(m);
    localStorage.setItem(COLOR_MODE_KEY, m);
  };

  return (
    <ColorModeContext.Provider
      value={{ mode, toggle: () => setMode(mode === "dark" ? "light" : "dark"), setMode }}
    >
      {children}
    </ColorModeContext.Provider>
  );
}

export function useColorMode() {
  const ctx = useContext(ColorModeContext);
  if (!ctx) throw new Error("useColorMode must be used within ColorModeProvider");
  return ctx;
}
