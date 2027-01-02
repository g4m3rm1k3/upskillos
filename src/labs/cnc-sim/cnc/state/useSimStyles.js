import { useMemo } from "react";
import { getCSS } from "../sim/cncSimCss.js";
import { C } from "../sim/palette.js";
import { useCncTheme } from "../theme/useCncTheme.js";

// The theme's colours, in the shared palette, and the style sheet made from them.
export function useSimStyles() {
  const theme = useCncTheme();
  Object.assign(C, theme);
  const CSS = useMemo(() => getCSS(), [theme]);

  return { theme, CSS };
}
