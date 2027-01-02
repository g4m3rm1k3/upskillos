import { useEffect, useMemo, useRef } from "react";
import { useGlobalTheme } from "../../../context/ThemeContext.jsx";
import { useThemeColors } from "../../../hooks/useThemeColors";

// Colours, and the code editor's theme.
export function useStudioTheme() {
  const themeColors = useThemeColors();

  // the scenes paint their backdrop with surface3, which the shared theme does not define
  // (it fell back to black in both themes); use the page's backdrop colour
  const C = useMemo(() => ({ surface3: themeColors.bg, ...themeColors }), [themeColors]);

  const { themeStyles } = useGlobalTheme();
  const monacoTheme = themeStyles?.monaco || (C.isDark ? "openmat-dark" : "openmat-light");
  const monacoRef = useRef(null);

  useEffect(() => {
    if (!monacoRef.current) return;
    monacoRef.current.editor.setTheme(monacoTheme);
  }, [monacoTheme]);

  return { C, monacoTheme, monacoRef };
}
