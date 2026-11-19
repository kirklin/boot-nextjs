import type { CSSProperties, ElementType } from "react";
import { memo } from "react";
import { cn } from "~/lib/utils/index";

export interface TextShimmerProps {
  children: string;
  as?: ElementType;
  className?: string;
  duration?: number;
  spread?: number;
}

function ShimmerComponent({
  children,
  as: Component = "p",
  className,
  duration,
  spread,
}: TextShimmerProps) {
  return (
    <Component
      className={cn("shimmer", className)}
      style={
        {
          "--shimmer-duration": duration === undefined ? undefined : `${duration}s`,
          "--shimmer-spread":
            spread === undefined ? undefined : `calc(var(--spacing) * ${spread})`,
        } as CSSProperties
      }
    >
      {children}
    </Component>
  );
}

export const Shimmer = memo(ShimmerComponent);
