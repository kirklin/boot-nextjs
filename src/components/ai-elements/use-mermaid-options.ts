import type { MermaidOptions } from "streamdown";
import { useTheme } from "next-themes";

const light: MermaidOptions = { config: { theme: "default" } };
const dark: MermaidOptions = {
  config: {
    theme: "dark",
    // Mermaid's own values for these two are almost black, so their pie
    // slices, mind map nodes and timeline periods vanish into the page.
    themeVariables: {
      cScale1: "#1f4e79",
      cScale9: "#4b4a7d",
    },
  },
};

/** Mermaid writes its colors into each diagram, so the page's theme has to be passed to it. */
export function useMermaidOptions() {
  const { resolvedTheme } = useTheme();

  return resolvedTheme === "dark" ? dark : light;
}
