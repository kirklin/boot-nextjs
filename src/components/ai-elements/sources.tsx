"use client";

import type { ComponentProps } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { ArrowUpRightIcon, GlobeIcon } from "lucide-react";
import { useCallback } from "react";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace";
import { cn } from "~/lib/utils/index";

export type SourcesProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Sources({
  className,
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: SourcesProps) {
  const [isOpen, setIsOpen] = useControllableState({
    prop: open,
    defaultProp: defaultOpen,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setIsOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [setIsOpen, onOpenChange],
  );

  return (
    <Trace className={cn("not-prose", className)}>
      <TraceCollapsible
        open={isOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </Trace>
  );
}

export type SourcesTriggerProps = ComponentProps<
  typeof TraceCollapsibleTrigger
> & {
  count: number;
};

export function SourcesTrigger({
  count,
  children,
  ...props
}: SourcesTriggerProps) {
  return (
    <TraceCollapsibleTrigger {...props}>
      {children ?? (
        <TraceLine>
          <TraceIcon>
            <GlobeIcon />
          </TraceIcon>
          <TraceTitle>
            {`Used ${count} ${count === 1 ? "source" : "sources"}`}
          </TraceTitle>
        </TraceLine>
      )}
    </TraceCollapsibleTrigger>
  );
}

export type SourcesContentProps = ComponentProps<
  typeof TraceCollapsibleContent
>;

export function SourcesContent({ children, ...props }: SourcesContentProps) {
  return (
    <TraceCollapsibleContent {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  );
}

export type SourceProps = ComponentProps<"a">;

export function Source({ href, title, children, ...props }: SourceProps) {
  return (
    <a href={href} rel="noreferrer" target="_blank" {...props}>
      {children ?? (
        <TraceLine>
          <TraceIcon>
            <GlobeIcon />
          </TraceIcon>
          <TraceTitle>
            {title}
            <span className="sr-only"> (opens in a new tab)</span>
          </TraceTitle>
          <TraceIcon>
            <ArrowUpRightIcon />
          </TraceIcon>
        </TraceLine>
      )}
    </a>
  );
}
