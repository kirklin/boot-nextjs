"use client";

import type { Picture } from "~/components/fluted-glass-scene";
import { useEffect, useRef } from "react";
import { startFlutedGlass } from "~/components/fluted-glass-scene";

/**
 * Moving light behind fluted glass, filling its container. The canvas has the
 * color the picture starts from, so nothing flashes before it is drawn. Without
 * WebGL a plain blue glow shows instead, over anything placed before it.
 */
export function FlutedGlass({ picture = "ribbons" }: { picture?: Picture }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => canvasRef.current ? startFlutedGlass(canvasRef.current, picture) : undefined, [picture]);

  return (
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_70%_at_55%_60%,#2970f2,transparent)]">
      <canvas ref={canvasRef} className="absolute inset-0 size-full bg-[#f2f4f7] dark:bg-[#16307a]" />
    </div>
  );
}
