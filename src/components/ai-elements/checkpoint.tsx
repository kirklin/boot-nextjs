"use client";

import type { ComponentProps } from "react";
import { BookmarkIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "~/components/ui/marker";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

export type CheckpointProps = Omit<
  ComponentProps<typeof Marker>,
  "asChild" | "variant"
>;

export function Checkpoint({ children, ...props }: CheckpointProps) {
  return (
    <Marker variant="separator" {...props}>
      <MarkerContent className="inline-flex items-center gap-2">
        {children}
      </MarkerContent>
    </Marker>
  );
}

export type CheckpointIconProps = ComponentProps<typeof MarkerIcon>;

export function CheckpointIcon({ children, ...props }: CheckpointIconProps) {
  return <MarkerIcon {...props}>{children ?? <BookmarkIcon />}</MarkerIcon>;
}

export type CheckpointTriggerProps = ComponentProps<typeof Button> & {
  tooltip?: string;
};

export function CheckpointTrigger({
  tooltip,
  variant = "outline",
  size = "xs",
  ...props
}: CheckpointTriggerProps) {
  const button = (
    <Button size={size} type="button" variant={variant} {...props} />
  );

  if (!tooltip) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent align="start" side="bottom">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}
